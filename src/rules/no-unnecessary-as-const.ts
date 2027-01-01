import type { ESTree } from '@oxlint/plugins'
import { defineTypedRuleFromSchema } from 'oxlint-plugin-kit'
import {
  createDirectiveGuard,
  getRuleDocsUrl,
  isExported,
  mayJoinStatements,
} from '../utils/index.ts'

/**
 * Matches the special type reference in an `as const` expression.
 *
 * @param node - Assertion to inspect
 * @returns Whether this assertion introduces a const context
 */
function isConstAssertion(node: ESTree.TSAsExpression) {
  const type = node.typeAnnotation
  return (
    type.type === 'TSTypeReference' &&
    !type.typeArguments &&
    type.typeName.type === 'Identifier' &&
    type.typeName.name === 'const'
  )
}

/**
 * Recognizes literal constants including signed numbers and negative bigints.
 *
 * @param node - Operand of a const assertion
 * @returns Whether the operand is a primitive literal
 */
function isPrimitive(node: ESTree.Node) {
  if (node.type === 'UnaryExpression' && node.argument.type === 'Literal') {
    return (
      (node.operator === '-' || node.operator === '+') &&
      (typeof node.argument.value === 'number' ||
        (node.operator === '-' && typeof node.argument.value === 'bigint'))
    )
  }
  return (
    (node.type === 'Literal' && node.value !== null && !('regex' in node)) ||
    (node.type === 'TemplateLiteral' && !node.expressions.length)
  )
}

/**
 * Follows only object values and array elements that inherit a const context.
 *
 * @param node - Inner assertion
 * @returns Nearest enclosing assertion that covers the literal
 */
function outerAssertion(node: ESTree.TSAsExpression) {
  let child: ESTree.Node = node
  while (child.parent) {
    const parent: ESTree.Node = child.parent
    if (
      parent.type === 'Property' &&
      parent.value === child &&
      parent.parent.type === 'ObjectExpression'
    ) {
      child = parent.parent
    } else if (
      parent.type === 'ArrayExpression' ||
      parent.type === 'ParenthesizedExpression'
    ) {
      child = parent
    } else {
      return parent.type === 'TSAsExpression' &&
        child !== node &&
        isConstAssertion(parent)
        ? parent
        : undefined
    }
  }
  return undefined
}

/**
 * Reports selected const assertions and offers individual removal suggestions.
 */
export default defineTypedRuleFromSchema({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('no-unnecessary-as-const'),
      recommended: false,
      description: 'disallow selected const assertions on literals',
    },
    hasSuggestions: true,
    schema: [
      {
        type: 'object',
        properties: {
          primitiveConstants: {
            type: 'boolean',
            description: 'Check primitive const initializers.',
          },
          nestedAssertions: {
            type: 'boolean',
            description: 'Check literals inside an outer const assertion.',
          },
          ignoreExported: {
            type: 'boolean',
            description: 'Skip exported constants.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        primitiveConstants: false,
        nestedAssertions: true,
        ignoreExported: true,
      },
    ],
    messages: {
      unnecessaryConstAssertion:
        'Unnecessary `as const` assertion on a primitive constant.',
      nestedConstAssertion:
        'The outer `as const` already preserves this literal type.',
      removeConstAssertion: 'Remove the `as const` assertion.',
    },
  },
  create(context) {
    const { sourceCode } = context
    const options = context.options[0]
    const hasDirective = createDirectiveGuard(sourceCode)
    return {
      TSAsExpression(node) {
        if (!isConstAssertion(node)) {
          return
        }
        const outer = options.nestedAssertions && outerAssertion(node)
        const primitive =
          options.primitiveConstants &&
          node.parent.type === 'VariableDeclarator' &&
          node.parent.id.type === 'Identifier' &&
          node.parent.parent.type === 'VariableDeclaration' &&
          node.parent.parent.kind === 'const' &&
          isPrimitive(node.expression)
        if (!outer && !primitive) {
          return
        }
        if (options.ignoreExported) {
          // Follow literal initializers through wrappers, stopping at calls and functions.
          let root: ESTree.Node = outer || node
          while (
            root.parent?.type === 'TSSatisfiesExpression' ||
            root.parent?.type === 'ParenthesizedExpression' ||
            root.parent?.type === 'ArrayExpression' ||
            root.parent?.type === 'ObjectExpression' ||
            root.parent?.type === 'Property' ||
            root.parent?.type === 'TSAsExpression'
          ) {
            root = root.parent
          }
          if (
            root.parent?.type === 'ExportDefaultDeclaration' ||
            root.parent?.type === 'TSExportAssignment' ||
            (root.parent?.type === 'VariableDeclarator' &&
              isExported(sourceCode, root.parent))
          ) {
            return
          }
        }
        const keyword = sourceCode.getTokenBefore(node.typeAnnotation)
        if (keyword?.value !== 'as') {
          return
        }
        let start = keyword.range[0]
        while (
          sourceCode.text[start - 1] === ' ' ||
          sourceCode.text[start - 1] === '\t'
        ) {
          start--
        }
        // Preserve comments between the two keywords and protected lines.
        const protectedRange =
          (primitive && mayJoinStatements(sourceCode, node)) ||
          hasDirective(keyword.loc.start.line, node.loc.end.line) ||
          sourceCode.getCommentsBefore(node.typeAnnotation).length > 0
        context.report({
          loc: { start: keyword.loc.start, end: node.loc.end },
          messageId: outer
            ? 'nestedConstAssertion'
            : 'unnecessaryConstAssertion',
          suggest: protectedRange
            ? undefined
            : [
                {
                  messageId: 'removeConstAssertion',
                  fix: fixer => fixer.removeRange([start, node.range[1]]),
                },
              ],
        })
      },
    }
  },
})
