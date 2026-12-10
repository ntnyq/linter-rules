import type { ESTree } from '@oxlint/plugins'
import type { FunctionNode, InlineFunction } from '../types/index.ts'

/**
 * Checks for a function defined directly in an expression.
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
 * Checks the node associated with a code path event.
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
