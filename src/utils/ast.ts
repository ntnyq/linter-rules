import type { ESTree } from '@oxlint/plugins'
import type {
  FunctionNode,
  InlineFunction,
  TSExpressionWrapper,
} from '../types/index.ts'

/**
 * Checks for a function defined directly in an expression. An identifier
 * referring to a function does not match.
 *
 * @param node - The expression or other syntax node to inspect
 * @returns Whether the node is a function expression or arrow
 */
export function isInlineFunction(node: ESTree.Node): node is InlineFunction {
  return (
    node.type === 'ArrowFunctionExpression' ||
    node.type === 'FunctionExpression'
  )
}

/**
 * Checks the node associated with a code path event. A class field initializer
 * can share this node with a function, so callers also check the path origin.
 *
 * @param node - The path's root node, when supplied by the linter
 * @returns Whether the node is a function declaration, expression or arrow
 */
export function isFunction(
  node: ESTree.Node | undefined,
): node is FunctionNode {
  return (
    node != null &&
    (node.type === 'FunctionDeclaration' || isInlineFunction(node))
  )
}

/**
 * Checks whether TypeScript erases the wrapper and preserves its expression.
 * Tests one layer so callers can follow either `expression` or `parent`.
 *
 * @param node - The syntax node to inspect
 * @returns Whether the node wraps an expression with type-only syntax
 */
export function isTSExpressionWrapper(
  node: ESTree.Node,
): node is TSExpressionWrapper {
  return (
    node.type === 'TSAsExpression' ||
    node.type === 'TSSatisfiesExpression' ||
    node.type === 'TSNonNullExpression' ||
    node.type === 'TSTypeAssertion' ||
    node.type === 'TSInstantiationExpression'
  )
}
