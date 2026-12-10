import type { ESTree, SourceCode, Visitor } from '@oxlint/plugins'
import {
  defineTypedRule,
  getStaticPropertyName,
  unwrapExpression,
} from 'oxlint-plugin-kit'
import type { NodeOfType } from 'oxlint-plugin-kit'
import { RE_FULL_WHITESPACE, RE_LINE_BREAK } from '../constants/index.ts'
import {
  createDirectiveGuard,
  getRuleDocsUrl,
  isInlineFunction,
} from '../utils/index.ts'

/**
 * Exceptions and automatic fix settings for inline object literal functions.
 */
export type Options = [
  {
    /**
     * Which arrow functions are allowed as object property values. Use
     * `singleLineOnly` to allow only single-line arrow functions.
     *
     * @default false
     */
    allowArrowFunctions?: boolean | 'singleLineOnly'
    /**
     * Static property names excluded from this rule.
     *
     * @default []
     */
    allowedPropertyNames?: string[]
    /**
     * Ignore string literal property keys, matching `object-shorthand`'s
     * `avoidQuotes` option.
     *
     * @default false
     */
    avoidQuotes?: boolean
    /**
     * Whether safe automatic fixes are enabled.
     *
     * @default false
     */
    fix?: boolean
  },
]

/**
 * Check arrows and function expressions with automatic fixes disabled.
 */
const defaultOptions: Options[0] = {
  allowArrowFunctions: false,
  allowedPropertyNames: [],
  avoidQuotes: false,
  fix: false,
}

/**
 * Tracks arrow functions that inherit bindings changed by method conversion.
 *
 * @param sourceCode - Scope information for resolving `arguments` references
 * @returns Traversal listeners and a predicate to consult at property exit
 */
function createLexicalBindingTracker(sourceCode: SourceCode) {
  const lexicalScopeStack: Set<ESTree.ArrowFunctionExpression>[] = []
  const arrowsWithLexicalBindings =
    new WeakSet<ESTree.ArrowFunctionExpression>()

  /**
   * Opens a lexical scope for a program or non-arrow function.
   */
  function enterFunction() {
    lexicalScopeStack.push(new Set())
  }

  /**
   * Closes the current program or non-arrow function lexical scope.
   */
  function exitFunction() {
    lexicalScopeStack.pop()
  }

  /**
   * Stops tracking an arrow after its body has been traversed.
   *
   * @param node - The arrow function being exited
   */
  function exitArrowFunction(node: ESTree.ArrowFunctionExpression) {
    lexicalScopeStack.at(-1)?.delete(node)
  }

  /**
   * Marks every active arrow in the current lexical scope as unsafe to
   * convert to a method.
   */
  function markLexicalBinding() {
    lexicalScopeStack.at(-1)?.forEach(arrowFunction => {
      arrowsWithLexicalBindings.add(arrowFunction)
    })
  }

  return {
    /**
     * Checks bindings found while traversing an arrow and its nested scopes.
     *
     * @param node - Arrow function used as a property value
     * @returns Whether conversion could change how a binding resolves
     */
    hasLexicalBindings(node: ESTree.ArrowFunctionExpression): boolean {
      return arrowsWithLexicalBindings.has(node)
    },
    listeners: {
      Program: enterFunction,
      FunctionDeclaration: enterFunction,
      FunctionExpression: enterFunction,
      'Program:exit': exitFunction,
      'FunctionDeclaration:exit': exitFunction,
      'FunctionExpression:exit': exitFunction,

      /**
       * Tracks an arrow while traversing its lexical scope.
       *
       * @param node - The arrow function being entered
       */
      ArrowFunctionExpression(node) {
        if (node.parent.type !== 'Property') {
          return
        }
        lexicalScopeStack.at(-1)?.add(node)

        const scope = sourceCode.getScope(node)
        const definitions = scope.set.get('arguments')?.defs
        // In a method a var-only binding starts with the arguments object.
        // Parameters and lexical declarations shadow that object.
        const hasVarArguments =
          definitions?.length &&
          definitions.every(
            ({ parent }) =>
              parent?.type === 'VariableDeclaration' && parent.kind === 'var',
          )

        // Through references also include inherited block/catch bindings,
        // JSX tag names and unresolved globals named `arguments`.
        if (
          hasVarArguments ||
          scope.through.some(
            reference => reference.identifier.name === 'arguments',
          )
        ) {
          arrowsWithLexicalBindings.add(node)
        }
      },

      'ArrowFunctionExpression:exit': exitArrowFunction,
      ThisExpression: markLexicalBinding,
      Super: markLexicalBinding,

      // Only the root of a JSX tag can refer to the lexical `this`.
      JSXIdentifier(node) {
        if (
          node.name === 'this' &&
          (node.parent.type === 'JSXOpeningElement' ||
            (node.parent.type === 'JSXMemberExpression' &&
              node.parent.object === node))
        ) {
          markLexicalBinding()
        }
      },

      /**
       * Detects lexical `new.target` usage inside active arrows.
       *
       * @param node - The meta property being inspected
       */
      MetaProperty(node) {
        if (node.meta.name === 'new' && node.property.name === 'target') {
          markLexicalBinding()
        }
      },

      /**
       * Detects direct eval calls that may access lexical bindings dynamically.
       *
       * @param node - The call expression being inspected
       */
      CallExpression(node) {
        // Optional eval calls are indirect and cannot access the local scope.
        const callee = unwrapExpression(node.callee)

        if (
          !node.optional &&
          callee.type === 'Identifier' &&
          callee.name === 'eval'
        ) {
          markLexicalBinding()
        }
      },
    } satisfies Visitor,
  }
}

/**
 * Builds method syntax for an automatic fix or an editor suggestion.
 *
 * @param sourceCode - Source text and token access for the current file
 * @param node - The object property to convert
 * @returns Replacement source, or `undefined` for a report without an edit
 */
function getMethodReplacement(
  sourceCode: SourceCode,
  node: NodeOfType<'Property'>,
): string | undefined {
  const value = node.value

  if (!isInlineFunction(value)) {
    return
  }

  // Method syntax cannot preserve a named function's inner binding.
  if (value.type === 'FunctionExpression' && value.id) {
    return
  }

  // Single-line expression arrows stay unchanged. Multi-line expressions
  // can be converted by introducing an explicit return statement.
  if (
    value.type === 'ArrowFunctionExpression' &&
    value.body.type !== 'BlockStatement' &&
    value.loc.start.line === value.loc.end.line
  ) {
    return
  }

  const firstKeyToken = sourceCode.getFirstToken(node)
  const colonToken = sourceCode.getTokenBefore(value)

  if (!firstKeyToken || !colonToken || colonToken.value !== ':') {
    return
  }

  const lastKeyToken = sourceCode.getTokenBefore(colonToken)

  // Replacing the whole property must not discard key/value comments.
  if (!lastKeyToken || sourceCode.commentsExistBetween(lastKeyToken, value)) {
    return
  }

  const keyText = sourceCode.text.slice(
    firstKeyToken.range[0],
    lastKeyToken.range[1],
  )
  const methodPrefix = `${value.async ? 'async ' : ''}${
    value.generator ? '*' : ''
  }${keyText}`

  if (value.type !== 'ArrowFunctionExpression') {
    const firstValueToken = sourceCode.getFirstToken(value)
    const lastModifier = sourceCode.getFirstToken(value, {
      skip: Number(value.async) + Number(value.generator),
    })

    // Preserve comments among `async`, `function` and the generator star.
    if (
      !firstValueToken ||
      !lastModifier ||
      (firstValueToken !== lastModifier &&
        sourceCode.commentsExistBetween(firstValueToken, lastModifier))
    ) {
      return
    }

    return (
      methodPrefix +
      sourceCode.text.slice(lastModifier.range[1], value.range[1]).trimStart()
    )
  }

  return getArrowReplacement(sourceCode, value, firstKeyToken, methodPrefix)
}

/**
 * Preserve parameters and introduce a return only for expression bodies.
 *
 * @param sourceCode - Source text, tokens and comments for the current file
 * @param value - Arrow function assigned to the property
 * @param firstKeyToken - Start of the key used to align the closing brace
 * @param methodPrefix - Property key with any leading `async` modifier
 * @returns Method text, or `undefined` if tokens are missing or a comment
 *   would be lost or moved
 */
function getArrowReplacement(
  sourceCode: SourceCode,
  value: ESTree.ArrowFunctionExpression,
  firstKeyToken: ESTree.Token,
  methodPrefix: string,
) {
  const arrowToken = sourceCode.getTokenBefore(
    value.body,
    token => token.value === '=>',
  )
  const firstArrowToken = sourceCode.getFirstToken(value)
  const firstParameterToken = sourceCode.getFirstToken(value, {
    skip: value.async ? 1 : 0,
  })
  const tokenBeforeArrow = arrowToken
    ? sourceCode.getTokenBefore(arrowToken)
    : null

  // A comment immediately before `=>` would be lost by replacement.
  if (
    !arrowToken ||
    !firstArrowToken ||
    !firstParameterToken ||
    !tokenBeforeArrow ||
    sourceCode.commentsExistBetween(tokenBeforeArrow, arrowToken)
  ) {
    return
  }

  // Preserve comments between `async` and the parameter list.
  if (
    value.async &&
    sourceCode.commentsExistBetween(firstArrowToken, firstParameterToken)
  ) {
    return
  }

  const parameterText = sourceCode.text.slice(
    firstParameterToken.range[0],
    tokenBeforeArrow.range[1],
  )

  // A concise arrow parameter needs parentheses in method syntax.
  const needsParentheses =
    value.params.length === 1 &&
    value.params[0]?.range[0] === firstParameterToken.range[0]
  const normalizedParameterText = needsParentheses
    ? `(${parameterText})`
    : parameterText
  const bodyText = sourceCode.text.slice(arrowToken.range[1], value.range[1])

  if (value.body.type === 'BlockStatement') {
    return methodPrefix + normalizedParameterText + bodyText
  }

  const firstTokenAfterValue = sourceCode.getTokenAfter(value, {
    includeComments: true,
  })
  const firstCodeTokenAfterValue = sourceCode.getTokenAfter(value)

  // Adding the method's closing brace would relocate a trailing comment.
  if (firstTokenAfterValue !== firstCodeTokenAfterValue) {
    return
  }

  // Expression node ranges omit wrapping parentheses. Keep those with the
  // expression so `return` precedes the opening parenthesis.
  const firstExpressionToken = sourceCode.getTokenAfter(arrowToken)

  if (!firstExpressionToken) {
    return
  }

  const textBeforeExpression = sourceCode.text.slice(
    arrowToken.range[1],
    firstExpressionToken.range[0],
  )
  const expressionText = sourceCode.text.slice(
    firstExpressionToken.range[0],
    value.range[1],
  )
  const linebreak = RE_LINE_BREAK.exec(textBeforeExpression)?.[0]

  if (!linebreak) {
    return `${methodPrefix}${normalizedParameterText} {${
      textBeforeExpression || ' '
    }return ${expressionText} }`
  }

  const propertyLineStart =
    firstKeyToken.range[0] - firstKeyToken.loc.start.column
  const propertyLinePrefix = sourceCode.text.slice(
    propertyLineStart,
    firstKeyToken.range[0],
  )
  const propertyIndent = RE_FULL_WHITESPACE.test(propertyLinePrefix)
    ? propertyLinePrefix
    : ' '.repeat(firstKeyToken.loc.start.column)

  return `${methodPrefix}${normalizedParameterText} {${textBeforeExpression}return ${expressionText}${linebreak}${propertyIndent}}`
}

/**
 * Prefers method syntax for functions assigned directly to object properties.
 */
export default defineTypedRule<Options>()({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('prefer-object-method-syntax'),
      recommended: false,
      description:
        'require method syntax for inline functions in object literals',
    },
    fixable: 'code',
    hasSuggestions: true,
    schema: [
      {
        type: 'object',
        properties: {
          allowArrowFunctions: {
            anyOf: [
              {
                type: 'boolean',
              },
              {
                type: 'string',
                enum: ['singleLineOnly'],
              },
            ],
            description:
              'Whether all or only single-line arrow functions are allowed as object property values',
          },
          allowedPropertyNames: {
            type: 'array',
            items: {
              type: 'string',
            },
            uniqueItems: true,
            description: 'Static property names excluded from this rule',
          },
          avoidQuotes: {
            type: 'boolean',
            description: 'Whether string literal property keys are ignored',
          },
          fix: {
            type: 'boolean',
            description: 'Whether safe automatic fixes are enabled',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [defaultOptions],
    messages: {
      convertToMethod: "Convert '{{propertyName}}' to object method syntax.",
      convertToMethodUnconstructible:
        "Convert '{{propertyName}}' to object method syntax; the result will not be constructible.",
      preferMethodSyntax: "Prefer object method syntax for '{{propertyName}}'.",
      preserveLexicalBindings:
        "Avoid an inline arrow function for '{{propertyName}}'; move it outside the object to preserve lexical bindings.",
    },
  },
  /**
   * Checks each property after traversing its value so the rule can account
   * for any lexical bindings used by an arrow function.
   *
   * @param context - Linter context with the current file and rule options
   * @returns Listeners that track lexical bindings and report inline functions
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['prefer-object-method-syntax']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // By default, Property:exit suggests `close() {}` for `close: () => {}`.
   * ```
   */
  create(context) {
    const [
      {
        allowArrowFunctions = false,
        allowedPropertyNames = [],
        avoidQuotes = false,
        fix = false,
      },
    ] = context.options
    const sourceCode = context.sourceCode
    const lexicalBindings = createLexicalBindingTracker(sourceCode)
    const hasDirective = createDirectiveGuard(sourceCode)

    /**
     * Formats a key whose static property name could not be resolved.
     *
     * @param node - The object property being reported
     * @returns Key source text with brackets restored for computed properties
     */
    function getDynamicKeyText(node: NodeOfType<'Property'>) {
      const keyText = sourceCode.getText(node.key)

      return node.computed ? `[${keyText}]` : keyText
    }

    /**
     * Reports a disallowed inline function and attaches only safe fixes or
     * explicitly risky suggestions.
     *
     * @param node - The object property to inspect
     */
    function reportProperty(node: NodeOfType<'Property'>) {
      // Only plain object properties are candidates; accessors use their own
      // syntax.
      if (
        node.parent.type !== 'ObjectExpression' ||
        node.kind !== 'init' ||
        node.method
      ) {
        return
      }

      const value = node.value

      if (!isInlineFunction(value)) {
        return
      }

      if (
        value.type === 'ArrowFunctionExpression' &&
        (allowArrowFunctions === true ||
          (allowArrowFunctions === 'singleLineOnly' &&
            value.loc.start.line === value.loc.end.line))
      ) {
        return
      }

      // Match `object-shorthand` so its `avoidQuotes` fixer cannot undo ours.
      if (
        avoidQuotes &&
        node.key.type === 'Literal' &&
        typeof node.key.value === 'string'
      ) {
        return
      }

      const staticPropertyName = getStaticPropertyName(node)

      if (
        staticPropertyName != null &&
        allowedPropertyNames.includes(staticPropertyName)
      ) {
        return
      }

      // Non-computed `__proto__` sets the prototype instead of defining a
      // method.
      if (staticPropertyName === '__proto__' && !node.computed) {
        return
      }

      const propertyName = staticPropertyName ?? getDynamicKeyText(node)
      const hasLexicalBindings =
        value.type === 'ArrowFunctionExpression' &&
        lexicalBindings.hasLexicalBindings(value)

      // Converting this arrow would rebind its lexical runtime values.
      if (hasLexicalBindings) {
        context.report({
          node: value,
          messageId: 'preserveLexicalBindings',
          data: {
            propertyName,
          },
        })

        return
      }

      const replacement = hasDirective(node.loc.start.line, node.loc.end.line)
        ? undefined
        : getMethodReplacement(sourceCode, node)

      // Ordinary functions are constructible; object methods are not.
      const isConstructibleFunction =
        value.type === 'FunctionExpression' &&
        !value.async &&
        !value.generator &&
        !value.id
      const canAutoFix = replacement != null && !isConstructibleFunction

      context.report({
        node: value,
        messageId: 'preferMethodSyntax',
        data: {
          propertyName,
        },
        fix: fixer =>
          fix && canAutoFix ? fixer.replaceText(node, replacement) : null,
        suggest:
          replacement != null && (!fix || !canAutoFix)
            ? [
                {
                  messageId: isConstructibleFunction
                    ? 'convertToMethodUnconstructible'
                    : 'convertToMethod',
                  data: {
                    propertyName,
                  },
                  fix: fixer => fixer.replaceText(node, replacement),
                },
              ]
            : undefined,
      })
    }

    return {
      ...lexicalBindings.listeners,
      'Property:exit': reportProperty,
    }
  },
})
