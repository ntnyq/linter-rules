import type { ESTree, Range } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import { RE_FULL_WHITESPACE } from '../constants/index.ts'
import type { FunctionNode } from '../types/index.ts'
import {
  createDirectiveGuard,
  getRuleDocsUrl,
  isFunction,
  isInlineFunction,
} from '../utils/index.ts'

/**
 * Code path data used to check whether a function can complete normally.
 * Oxlint emits code path events but its visitor types cover AST nodes only.
 */
interface CodePath {
  /**
   * Kind of construct that started the path, such as a function or class field.
   */
  origin: string
  /**
   * Normal exits, including explicit returns and fallthrough at the end of
   * the body. A reachable exit is required for an automatic fix.
   */
  returnedSegments: { reachable: boolean }[]
}

/**
 * A function used as a class field initializer starts two paths for the
 * same AST node. Only the function path describes its body.
 *
 * @param path - First argument supplied to the code path listener
 * @returns Whether the path belongs to a function body
 */
function isFunctionPath(path: CodePath | ESTree.Node): path is CodePath {
  return 'origin' in path && path.origin === 'function'
}

/**
 * Distinguishes an explicit `Promise<void>` from a plain `void` annotation.
 */
type ReturnTypeKind = 'promiseVoid' | 'void'

/**
 * Return and control flow information for one function, excluding nested
 * functions.
 */
interface FunctionState {
  /**
   * Whether the function contains a `return` without an expression.
   */
  hasBareReturn: boolean
  /**
   * Whether a throw, loop or call could prevent normal completion.
   */
  hasPotentialExit: boolean
  /**
   * Whether a `return` has an expression, including explicit `undefined`.
   */
  hasValueReturn: boolean
  /**
   * Function whose annotation is checked when its code path ends.
   */
  node: FunctionNode
}

/**
 * Checks how the function's syntax and context affect return type inference.
 *
 * @param state - Control flow information for the completed function
 * @returns Whether the context supports inferring `void` or `Promise<void>`
 */
function canInferVoid(state: FunctionState) {
  const { node } = state
  if (node.type === 'FunctionDeclaration') {
    return true
  }

  // A getter can inherit the type of its corresponding setter.
  let parent = node.parent
  if (parent.type === 'MethodDefinition') {
    return parent.kind === 'method'
  }
  if (parent.type === 'Property' && parent.kind !== 'init') {
    return false
  }

  // Expressions and object methods can infer never without a normal exit.
  // An explicit bare return rules out that inference.
  if (state.hasPotentialExit && !state.hasBareReturn) {
    return false
  }

  // Contextual signatures can infer undefined instead of void. Follow
  // enclosing literals to ensure no expected type flows into the function.
  while (
    parent.type === 'Property' ||
    parent.type === 'ObjectExpression' ||
    parent.type === 'ArrayExpression' ||
    parent.type === 'ParenthesizedExpression'
  ) {
    parent = parent.parent
  }
  return (
    parent.type === 'ExportDefaultDeclaration' ||
    parent.type === 'ExpressionStatement' ||
    (parent.type === 'VariableDeclarator' &&
      parent.id.type === 'Identifier' &&
      !parent.id.typeAnnotation) ||
    (parent.type === 'PropertyDefinition' &&
      !parent.static &&
      !parent.typeAnnotation)
  )
}

/**
 * Identifies the exact return annotations handled by this rule.
 *
 * @param node - The function implementation to inspect
 * @returns The matched annotation kind, or `undefined` for other types
 */
function getReturnTypeKind(node: FunctionNode): ReturnTypeKind | undefined {
  const returnType = node.returnType?.typeAnnotation

  if (returnType?.type === 'TSVoidKeyword') {
    return 'void'
  }

  if (
    returnType?.type === 'TSTypeReference' &&
    returnType.typeName.type === 'Identifier' &&
    returnType.typeName.name === 'Promise' &&
    returnType.typeArguments?.params.length === 1 &&
    returnType.typeArguments.params[0]?.type === 'TSVoidKeyword'
  ) {
    return 'promiseVoid'
  }

  return undefined
}

/**
 * Reports explicit `void` and `Promise<void>` return types on implementations.
 */
export default defineTypedRule({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('no-explicit-void-return-type'),
      recommended: false,
      description:
        'disallow explicit void return types on function implementations',
    },
    fixable: 'code',
    hasSuggestions: true,
    schema: [],
    messages: {
      noExplicitVoidReturnType:
        'Avoid the explicit `{{returnType}}` return type on function implementations.',
      removeReturnType:
        'Remove the explicit `{{returnType}}` return type; TypeScript may infer a different type.',
    },
  },
  /**
   * Collects return statements separately for each function before deciding
   * whether to offer an automatic fix or a suggestion.
   *
   * @param context - Linter context for the current TypeScript source file
   * @returns Code path and AST listeners that report annotations at path exit
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['no-explicit-void-return-type']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // onCodePathEnd reports `: void` in `function dispose(): void {}`.
   * ```
   */
  create(context) {
    const sourceCode = context.sourceCode
    const hasDirective = createDirectiveGuard(sourceCode)
    const functionStack: FunctionState[] = []
    // An inferred signature may be part of the public API even when the
    // implementation is exported indirectly.
    const program = sourceCode.parserServices['program']
    const isolatedDeclarations =
      typeof program === 'object' &&
      program !== null &&
      'getCompilerOptions' in program &&
      typeof program.getCompilerOptions === 'function' &&
      program.getCompilerOptions().isolatedDeclarations === true

    /**
     * Includes any line break that would otherwise separate `)` from `=>`.
     *
     * @param node - Function that owns the return annotation
     * @param annotation - Return type including its leading colon
     * @returns The range to remove, or `undefined` when no edit is safe
     */
    function getRemovalRange(
      node: FunctionNode,
      annotation: ESTree.TSTypeAnnotation,
    ): Range | undefined {
      if (sourceCode.getCommentsInside(annotation).length) {
        return
      }

      let start = annotation.range[0]
      let startLine = annotation.loc.start.line
      if (node.type === 'ArrowFunctionExpression') {
        const close = sourceCode.getTokenBefore(annotation)
        if (close?.value !== ')') {
          return
        }

        // Removing only the type can leave a forbidden newline before =>.
        if (close.loc.end.line !== startLine) {
          if (
            !RE_FULL_WHITESPACE.test(
              sourceCode.text.slice(close.range[1], start),
            )
          ) {
            return
          }
          start = close.range[1]
          startLine = close.loc.end.line
        }
      }

      if (hasDirective(startLine, annotation.loc.end.line)) {
        return
      }

      return [start, annotation.range[1]]
    }

    /**
     * Reports an explicit void return annotation and attaches a fix only when
     * removing it preserves the return type inferred from the implementation.
     *
     * @param codePath - The completed ESLint code path for the function
     * @param state - Traversal state collected for the function
     */
    function reportFunction(codePath: CodePath, state: FunctionState) {
      const { node } = state
      const returnType = node.returnType
      const returnTypeKind = getReturnTypeKind(node)

      if (!returnType || !returnTypeKind) {
        return
      }

      const returnTypeText =
        returnTypeKind === 'promiseVoid' ? 'Promise<void>' : 'void'
      const range = getRemovalRange(node, returnType)
      const hasReachableReturn = codePath.returnedSegments.some(
        segment => segment.reachable,
      )
      const hasMatchingFunctionKind =
        returnTypeKind === 'promiseVoid' ? node.async : !node.async
      const canAutoFix =
        !isolatedDeclarations &&
        node.body?.type === 'BlockStatement' &&
        !node.generator &&
        !state.hasValueReturn &&
        canInferVoid(state) &&
        hasReachableReturn &&
        hasMatchingFunctionKind

      context.report({
        node: returnType,
        messageId: 'noExplicitVoidReturnType',
        data: {
          returnType: returnTypeText,
        },
        fix: fixer => (canAutoFix && range ? fixer.removeRange(range) : null),
        suggest:
          !canAutoFix && range
            ? [
                {
                  messageId: 'removeReturnType',
                  data: {
                    returnType: returnTypeText,
                  },
                  fix: fixer => fixer.removeRange(range),
                },
              ]
            : undefined,
      })
    }

    /**
     * Starts a separate record so nested returns stay with their own function.
     *
     * @param codePath - The new path, which may belong to a class field
     * @param node - The path's root node, when supplied by the linter
     */
    function onCodePathStart(
      codePath: CodePath | ESTree.Node,
      node?: ESTree.Node,
    ) {
      if (!isFunction(node) || !isFunctionPath(codePath)) {
        return
      }

      functionStack.push({
        hasBareReturn: false,
        hasPotentialExit: false,
        hasValueReturn: false,
        node,
      })
    }

    /**
     * Checks a completed function once all return segments are available.
     *
     * @param codePath - The completed path with its reachable exits
     * @param node - The root node used to match the path to its function
     */
    function onCodePathEnd(
      codePath: CodePath | ESTree.Node,
      node?: ESTree.Node,
    ) {
      if (!isFunction(node) || !isFunctionPath(codePath)) {
        return
      }

      const state = functionStack.pop()

      if (!state || state.node !== node) {
        return
      }

      reportFunction(codePath, state)
    }

    /**
     * Records a possible abrupt exit or infinite loop in the current function.
     */
    function markPotentialExit() {
      const state = functionStack.at(-1)
      if (state) {
        state.hasPotentialExit = true
      }
    }

    return {
      onCodePathEnd,
      onCodePathStart,
      ThrowStatement: markPotentialExit,
      WhileStatement: markPotentialExit,
      DoWhileStatement: markPotentialExit,
      ForStatement: markPotentialExit,
      CallExpression(node) {
        // TypeScript tracks calls used for effects, plus immediately invoked
        // functions whose control flow is part of the caller's.
        if (
          node.parent.type === 'ExpressionStatement' ||
          node.parent.type === 'SequenceExpression' ||
          node.parent.type === 'ChainExpression' ||
          isInlineFunction(node.callee)
        ) {
          markPotentialExit()
        }
      },
      ReturnStatement(node: ESTree.ReturnStatement) {
        const state = functionStack.at(-1)
        if (!state) {
          return
        }

        if (node.argument) {
          state.hasValueReturn = true
        } else {
          state.hasBareReturn = true
        }
      },
    }
  },
})
