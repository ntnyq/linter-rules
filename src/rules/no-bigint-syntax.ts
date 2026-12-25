import type { ESTree } from '@oxlint/plugins'
import { defineTypedRuleFromSchema } from 'oxlint-plugin-kit'
import { getRuleDocsUrl } from '../utils/index.ts'

/**
 * Matches the runtime `typeof` operator.
 *
 * @param node - Comparison operand or switch discriminant
 * @returns Whether the node applies `typeof` directly
 */
function isTypeofExpression(node: ESTree.Node) {
  return node.type === 'UnaryExpression' && node.operator === 'typeof'
}

/**
 * Checks whether the string literal is compared directly with a typeof result.
 *
 * @param node - The string literal `'bigint'`
 * @returns Whether an equality check or switch case tests a `typeof` result
 */
function isTypeofCheck(node: ESTree.StringLiteral) {
  const { parent } = node
  if (parent.type === 'BinaryExpression') {
    return (
      // Either operand can be the string, so inspect the opposite side.
      ['==', '===', '!=', '!=='].includes(parent.operator) &&
      isTypeofExpression(parent.left === node ? parent.right : parent.left)
    )
  }

  return (
    parent.type === 'SwitchCase' &&
    parent.parent.type === 'SwitchStatement' &&
    isTypeofExpression(parent.parent.discriminant)
  )
}

/**
 * Reports BigInt literals and direct typeof checks for bigint.
 */
export default defineTypedRuleFromSchema({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('no-bigint-syntax'),
      recommended: false,
      description: 'disallow BigInt literals and typeof checks for bigint',
    },
    schema: [
      {
        type: 'object',
        properties: {
          /**
           * Also report comparisons and switch cases that test for bigint.
           *
           * @default true
           */
          checkTypeof: {
            type: 'boolean',
            description:
              'Report typeof comparisons and switch cases for bigint.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ checkTypeof: true }],
    messages: {
      unexpectedLiteral: 'Use number instead of bigint.',
      unexpectedTypeCheck: 'Unexpected bigint type check.',
    },
  },
  create(context) {
    const { checkTypeof } = context.options[0]

    return {
      Literal(node) {
        if (typeof node.value === 'bigint') {
          context.report({ node, messageId: 'unexpectedLiteral' })
        } else if (
          checkTypeof &&
          node.value === 'bigint' &&
          isTypeofCheck(node)
        ) {
          context.report({ node, messageId: 'unexpectedTypeCheck' })
        }
      },
    }
  },
})
