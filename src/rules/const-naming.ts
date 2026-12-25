import type { ESTree, Scope, Variable } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import { getCaseConverter } from 'uncase'
import {
  JS_RESERVED_BINDING_NAMES,
  RE_JS_IDENTIFIER,
} from '../constants/index.ts'
import { getRuleDocsUrl, isTSExpressionWrapper } from '../utils/index.ts'

/**
 * Initializer categories, including the wildcard and the two groups
 * `literal` and `dynamic`.
 */
const VALUE_TYPES = [
  'all',
  'literal',
  'dynamic',
  'string',
  'number',
  'boolean',
  'bigint',
  'null',
  'regexp',
  'array',
  'object',
  'function',
] as const

/**
 * Case conversions supported by the rule schema.
 */
const NAMING_FORMATS = [
  'camelCase',
  'PascalCase',
  'snake_case',
  'CONSTANT_CASE',
] as const

/**
 * Case applied to the base name before adding fixed affixes.
 */
type Format = (typeof NAMING_FORMATS)[number]

/**
 * A selector for the initializer of a constant.
 */
type Value = (typeof VALUE_TYPES)[number]

/**
 * Naming requirements for declarations matching both scope and value.
 * Specify at least one of `format`, `prefix`, `suffix` or `pattern`.
 */
export interface Convention {
  /**
   * Lexical scope where the constant is declared.
   *
   * @default 'top-level'
   */
  scope?: 'top-level' | 'nested' | 'all'
  /**
   * Match any listed initializer category.
   *
   * @default 'all'
   */
  value?: Value | readonly Value[]
  /**
   * Case convention for the base name. Omit to preserve its case.
   */
  format?: Format
  /**
   * Fixed text required at the start of the name.
   *
   * @default ''
   */
  prefix?: string
  /**
   * Fixed text required at the end of the name.
   *
   * @default ''
   */
  suffix?: string
  /**
   * Unicode regular expression tested against the name including affixes.
   * A proposed rename must also match before the rule can apply it.
   */
  pattern?: string
  /**
   * Unicode regular expression that exempts matching names without trying
   * later conventions.
   */
  ignorePattern?: string
}

/**
 * Custom conventions replace the default check for top-level literals.
 * The first matching convention wins. An empty list disables the rule.
 * Set `fix` to `false` to report violations without renaming bindings.
 *
 * @default [{ conventions: DEFAULT_CONVENTIONS, fix: true }]
 */
export type Options = [{ conventions?: Convention[]; fix?: boolean }]

/**
 * Require CONSTANT_CASE for top-level literals when conventions are omitted.
 */
const DEFAULT_CONVENTIONS: Convention[] = [
  { value: 'literal', format: 'CONSTANT_CASE' },
]

/**
 * Classify the initializer without evaluating expressions or inferring types.
 *
 * @param node - Initializer, possibly wrapped in TypeScript syntax
 * @returns The specific category or `dynamic` for unrecognized expressions
 */
function classifyInitializer(node: ESTree.Expression): Value {
  if (isTSExpressionWrapper(node)) {
    return classifyInitializer(node.expression)
  }
  switch (node.type) {
    case 'Literal':
      if ('regex' in node) {
        return 'regexp'
      }
      if ('bigint' in node) {
        return 'bigint'
      }
      if (typeof node.value === 'number') {
        return 'number'
      }
      if (typeof node.value === 'string') {
        return 'string'
      }
      return node.value === null ? 'null' : 'boolean'
    case 'TemplateLiteral':
      return node.expressions.length ? 'dynamic' : 'string'
    case 'UnaryExpression': {
      if (node.operator === '-' || node.operator === '+') {
        // Unary minus accepts BigInt, while unary plus throws for BigInt.
        const value = classifyInitializer(node.argument)
        if (
          value === 'number' ||
          (value === 'bigint' && node.operator === '-')
        ) {
          return value
        }
      }
      return 'dynamic'
    }
    case 'ArrayExpression':
      return 'array'
    case 'ObjectExpression':
      return 'object'
    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
      return 'function'
    default:
      return 'dynamic'
  }
}

/**
 * Compiles the patterns and case converters once per convention per file.
 *
 * @param convention - Selectors and naming requirements for one entry
 * @returns A declaration matcher, a name formatter and optional patterns
 */
function compileNamingConvention({
  scope = 'top-level',
  value = 'all',
  format,
  prefix = '',
  suffix = '',
  pattern,
  ignorePattern,
}: Convention) {
  const types = typeof value === 'string' ? [value] : value
  const requiredPattern =
    pattern === undefined ? undefined : new RegExp(pattern, 'u')
  const ignoredPattern =
    ignorePattern === undefined ? undefined : new RegExp(ignorePattern, 'u')
  const convert = format && getCaseConverter(format)

  // A word after a camelCase prefix starts with an uppercase letter.
  const capitalizeBase = format === 'camelCase' && /[a-z0-9]$/iu.test(prefix)
  const pascal = capitalizeBase && getCaseConverter('PascalCase')

  /**
   * Checks the word boundary after an alphanumeric camelCase prefix.
   *
   * @param name - Original or converted name
   * @returns Whether the prefix can be removed before formatting the base
   */
  function hasRequiredPrefix(name: string) {
    // "issue" starts with the letters "is", but has no separate "is" word.
    return (
      name.startsWith(prefix) &&
      (!capitalizeBase || !/^[a-z]/u.test(name.slice(prefix.length)))
    )
  }

  /**
   * Applies the configured case and affixes without duplicating a prefix
   * introduced by conversion, such as `RE_` in `reLineBreak` → `RE_LINE_BREAK`.
   *
   * @param name - Binding name to format
   * @returns The proposed name before pattern and conflict checks
   */
  function formatConstantName(name: string) {
    // Strip fixed affixes before conversion, then recognize converted affixes too.
    let base = name
    if (hasRequiredPrefix(base)) {
      base = base.slice(prefix.length)
    }
    if (suffix && base.endsWith(suffix)) {
      base = base.slice(0, -suffix.length)
    }
    const converted = convert ? convert(base).output : base
    const body = hasRequiredPrefix(converted)
      ? converted.slice(prefix.length)
      : converted
    const result = prefix + (pascal ? pascal(body).output : body)
    return result.endsWith(suffix) ? result : result + suffix
  }

  return {
    /**
     * Matches both specific categories and their broader groups.
     *
     * @param depth - Lexical scope of the declaration
     * @param type - Initializer category, such as `regexp`
     * @param group - Corresponding `literal` or `dynamic` group
     * @returns Whether this convention applies before name exclusions
     */
    matchesDeclaration(
      depth: 'top-level' | 'nested',
      type: Value,
      group: Value,
    ) {
      return (
        (scope === 'all' || scope === depth) &&
        (types.includes('all') || types.includes(type) || types.includes(group))
      )
    },
    formatConstantName,
    requiredPattern,
    ignoredPattern,
  }
}

/**
 * TypeScript removes assertions before evaluating a direct call to eval.
 *
 * @param identifier - Reference recorded by the scope manager
 * @returns Whether the reference could call `eval` directly in local scope
 */
function isDirectEvalCallee(identifier: ESTree.Node) {
  if (identifier.type !== 'Identifier' || identifier.name !== 'eval') {
    return false
  }
  let node: ESTree.Node = identifier
  while (node.parent && isTSExpressionWrapper(node.parent)) {
    node = node.parent
  }
  return (
    node.parent?.type === 'CallExpression' &&
    node.parent.callee === node &&
    !node.parent.optional
  )
}

/**
 * A direct eval can access bindings in every enclosing lexical scope.
 *
 * @param scopes - All scopes in the file
 * @returns Scopes where a rename could break references in evaluated code
 */
function collectScopesExposedToEval(scopes: Scope[]) {
  const affected = new Set<Scope>()
  for (const scope of scopes) {
    if (scope.references.some(ref => isDirectEvalCallee(ref.identifier))) {
      let current: Scope | null = scope
      while (current && !affected.has(current)) {
        affected.add(current)
        current = current.upper
      }
    }
  }
  return affected
}

/**
 * Checks for conflicting declarations, including catch parameters and
 * hoisted variables recorded outside the block.
 *
 * @param scope - Scope containing the constant
 * @param target - Proposed binding name
 * @returns `true` for a conflict, `false` or `undefined` otherwise
 */
function hasDeclarationConflict(scope: Scope, target: string) {
  if (
    scope.set.has(target) ||
    (scope.upper?.type === 'catch' && scope.upper.set.has(target))
  ) {
    return true
  }
  // A var declared inside this block is recorded in its enclosing function.
  const [start, end] = scope.block.range
  return scope.variableScope.set
    .get(target)
    ?.defs.some(
      ({ name, parent }) =>
        parent?.type === 'VariableDeclaration' &&
        parent.kind === 'var' &&
        start <= name.range[0] &&
        name.range[1] <= end,
    )
}

/**
 * Reserve the binding and every intervening scope before issuing a fix.
 * Two non-overlapping edits in the same pass can otherwise capture a reference.
 *
 * @param variable - Binding whose declaration and references would change
 * @param target - Proposed binding name
 * @param reservedNamesByScope - Names reserved by fixes in this pass
 * @returns Whether the reservation succeeded. Failure leaves the map intact.
 */
function tryReserveRename(
  variable: Variable,
  target: string,
  reservedNamesByScope: Map<Scope, Set<string>>,
) {
  const { scope } = variable
  if (
    variable.defs.length !== 1 ||
    JS_RESERVED_BINDING_NAMES.has(target) ||
    !RE_JS_IDENTIFIER.test(target) ||
    hasDeclarationConflict(scope, target) ||
    reservedNamesByScope.get(scope)?.has(target) ||
    // The new binding would capture references to an outer or global name.
    scope.through.some(ref => ref.identifier.name === target)
  ) {
    return false
  }
  const affected = new Set([scope])
  for (const reference of variable.references) {
    const { from, identifier } = reference
    if (
      (reference.isWrite() && !reference.init) ||
      identifier.type !== 'Identifier' ||
      identifier.parent.type === 'ExportSpecifier'
    ) {
      return false
    }
    // A shadowing declaration or a dynamic lookup inside `with` could
    // redirect a renamed reference before it reaches the original binding.
    let current: Scope | null = from
    while (current && !affected.has(current)) {
      if (
        current.type === 'with' ||
        current.set.has(target) ||
        reservedNamesByScope.get(current)?.has(target)
      ) {
        return false
      }
      affected.add(current)
      current = current.upper
    }
    if (!current) {
      return false
    }
  }
  // Commit reservations only after every reference passes the checks.
  for (const item of affected) {
    const targets = reservedNamesByScope.get(item) ?? new Set<string>()
    targets.add(target)
    reservedNamesByScope.set(item, targets)
  }
  return true
}

/**
 * Enforces naming conventions for simple `const` bindings with initializers.
 */
export default defineTypedRule<Options>()({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('const-naming'),
      recommended: false,
      description: 'enforce const naming conventions by scope and initializer',
    },
    fixable: 'code',
    schema: [
      {
        type: 'object',
        properties: {
          fix: { type: 'boolean' },
          conventions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                scope: { enum: ['top-level', 'nested', 'all'] },
                value: {
                  anyOf: [
                    { enum: [...VALUE_TYPES] },
                    {
                      type: 'array',
                      items: { enum: [...VALUE_TYPES] },
                      minItems: 1,
                      uniqueItems: true,
                    },
                  ],
                },
                format: { enum: [...NAMING_FORMATS] },
                prefix: { type: 'string', minLength: 1 },
                suffix: { type: 'string', minLength: 1 },
                pattern: { type: 'string' },
                ignorePattern: { type: 'string' },
              },
              anyOf: [
                { required: ['format'] },
                { required: ['prefix'] },
                { required: ['suffix'] },
                { required: ['pattern'] },
              ],
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      unexpectedName:
        "Expected constant '{{name}}' to be named '{{expected}}'.",
      patternMismatch: "Constant '{{name}}' must match /{{pattern}}/u.",
    },
  },
  create(context) {
    const { sourceCode } = context
    const { conventions = DEFAULT_CONVENTIONS, fix = true } =
      context.options[0] ?? {}
    // Ambient constants may have literal initializers but no runtime binding.
    if (!conventions.length || /\.d\.[cm]?ts$/iu.test(context.filename)) {
      return {}
    }
    const rules = conventions.map(compileNamingConvention)
    // Nested declarations inherit the ambient context of a declared module.
    let ambientDepth = 0
    const reservedNamesByScope = new Map<Scope, Set<string>>()
    let evalScopes: Set<Scope> | undefined
    // Vue template references can be absent from the script scope manager.
    const canFix =
      fix &&
      !/\.vue$/iu.test(context.filename) &&
      !sourceCode.parserServices['getDocumentFragment']

    return {
      TSModuleDeclaration(node) {
        if (node.declare) {
          ambientDepth++
        }
      },
      'TSModuleDeclaration:exit'(node) {
        if (node.declare) {
          ambientDepth--
        }
      },
      VariableDeclarator(node) {
        if (
          node.parent.type !== 'VariableDeclaration' ||
          node.parent.kind !== 'const' ||
          node.parent.declare ||
          ambientDepth > 0 ||
          node.id.type !== 'Identifier' ||
          !node.init
        ) {
          return
        }
        const { name } = node.id
        const scope = sourceCode.getScope(node)
        const depth = scope.block.type === 'Program' ? 'top-level' : 'nested'
        const type = classifyInitializer(node.init)
        const group = ['array', 'object', 'function', 'dynamic'].includes(type)
          ? 'dynamic'
          : 'literal'
        const rule = rules.find(item =>
          item.matchesDeclaration(depth, type, group),
        )
        if (!rule || rule.ignoredPattern?.test(name)) {
          return
        }
        const expected = rule.formatConstantName(name)
        // The identifier range can include a TypeScript type annotation.
        // Replacing only the first token preserves that annotation.
        const token = sourceCode.getFirstToken(node.id)
        // Report a pattern violation when formatting cannot resolve it.
        if (
          rule.requiredPattern &&
          !rule.requiredPattern.test(name) &&
          !rule.requiredPattern.test(expected)
        ) {
          context.report({
            node: token ?? node.id,
            messageId: 'patternMismatch',
            data: { name, pattern: rule.requiredPattern.source },
          })
          return
        }
        if (name === expected) {
          return
        }
        context.report({
          node: token ?? node.id,
          messageId: 'unexpectedName',
          data: { name, expected },
          fix(fixer) {
            if (
              !canFix ||
              (rule.requiredPattern && !rule.requiredPattern.test(expected)) ||
              !token ||
              node.parent.parent?.type === 'ExportNamedDeclaration' ||
              // A second pass must leave the proposed name unchanged.
              rule.formatConstantName(expected) !== expected ||
              !sourceCode.scopeManager
            ) {
              return null
            }
            // Scan the file once, only when a rename is otherwise possible.
            evalScopes ??= collectScopesExposedToEval(
              sourceCode.scopeManager.scopes,
            )
            const variable = scope.set.get(name)
            if (
              !variable ||
              evalScopes.has(scope) ||
              !tryReserveRename(variable, expected, reservedNamesByScope)
            ) {
              return null
            }
            const edits = [fixer.replaceText(token, expected)]
            for (const { identifier } of variable.references) {
              // The initialization write shares the declaration's token.
              if (identifier.range[0] === token.range[0]) {
                continue
              }
              const { parent } = identifier
              // Expand shorthand so the public property key stays unchanged.
              const shorthand = parent.type === 'Property' && parent.shorthand
              // A colon after a bare __proto__ sets the object's prototype.
              const key = name === '__proto__' ? "['__proto__']" : name
              edits.push(
                fixer.replaceText(
                  identifier,
                  shorthand ? key + ': ' + expected : expected,
                ),
              )
            }
            return edits
          },
        })
      },
    }
  },
})
