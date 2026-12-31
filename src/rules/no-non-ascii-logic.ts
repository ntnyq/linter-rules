import type { ESTree } from '@oxlint/plugins'
import {
  defineTypedRuleFromSchema,
  findReference,
  unwrapExpression,
} from 'oxlint-plugin-kit'
import { getRuleDocsUrl } from '../utils/index.ts'

/**
 * Reads a literal value or an uncomputed property name without resolving bindings.
 * @param node - Operand, argument or property name
 * @param computed - Whether an identifier represents a variable reference
 * @returns The decoded string, or undefined for dynamic expressions
 */
function readString(node: ESTree.Node, computed = true) {
  const value = unwrapExpression(node)
  if (!computed && value.type === 'Identifier') {
    return value.name
  }
  if (value.type === 'Literal' && typeof value.value === 'string') {
    return value.value
  }
  if (value.type === 'TemplateLiteral' && value.expressions.length === 0) {
    return value.quasis[0]?.value.cooked ?? undefined
  }
  return undefined
}

/**
 * Diagnostics shared by runtime and TypeScript syntax.
 */
const messages = {
  nonAsciiComparison: 'Unexpected non-ASCII string in comparison.',
  nonAsciiStringMethod: 'Unexpected non-ASCII string in method argument.',
  nonAsciiPropertyKey: 'Unexpected non-ASCII property key.',
  nonAsciiPropertyAccess: 'Unexpected non-ASCII property access.',
  nonAsciiPropertyCheck:
    'Unexpected non-ASCII property name in existence check.',
}

/**
 * Restricts literal strings in logic while allowing localized display text.
 */
export default defineTypedRuleFromSchema({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('no-non-ascii-logic'),
      recommended: false,
      description: 'disallow non-ASCII strings in logic and property names',
    },
    schema: [
      {
        type: 'object',
        properties: {
          /**
           * Check comparison operands and switch cases.
           * @default true
           */
          comparisons: {
            type: 'boolean',
            description: 'Check comparison operands and switch cases.',
          },
          /**
           * Check string matching arguments.
           * @default true
           */
          stringMethods: {
            type: 'boolean',
            description: 'Check string matching arguments.',
          },
          /**
           * Check object and destructuring keys.
           * @default true
           */
          propertyKeys: {
            type: 'boolean',
            description: 'Check object and destructuring keys.',
          },
          /**
           * Check member access.
           * @default true
           */
          propertyAccess: {
            type: 'boolean',
            description: 'Check member access.',
          },
          /**
           * Check property existence tests.
           * @default true
           */
          propertyChecks: {
            type: 'boolean',
            description: 'Check property existence tests.',
          },
          /**
           * Check TypeScript property and method signatures.
           * @default true
           */
          typeProperties: {
            type: 'boolean',
            description: 'Check TypeScript property and method signatures.',
          },
          /**
           * Check Map and Set method arguments by method name.
           * @default false
           */
          collectionMethods: {
            type: 'boolean',
            description: 'Check Map and Set method arguments by method name.',
          },
          /**
           * Allow exact, decoded strings in all checks.
           * @default []
           */
          allow: {
            type: 'array',
            items: { type: 'string' },
            description: 'Allow exact, decoded strings in all checks.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        comparisons: true,
        stringMethods: true,
        propertyKeys: true,
        propertyAccess: true,
        propertyChecks: true,
        typeProperties: true,
        collectionMethods: false,
        allow: [],
      },
    ],
    messages,
  },
  create(context) {
    const options = context.options[0]
    const allowed = new Set(options.allow)

    function check(
      node: ESTree.Node | undefined,
      messageId: keyof typeof messages,
      computed = true,
    ) {
      if (!node) {
        return
      }
      const value = readString(node, computed)
      if (value && /\P{ASCII}/u.test(value) && !allowed.has(value)) {
        context.report({ node, messageId })
      }
    }

    function checkTypeKey(
      node: ESTree.TSPropertySignature | ESTree.TSMethodSignature,
    ) {
      if (options.typeProperties) {
        check(node.key, 'nonAsciiPropertyKey', node.computed)
      }
    }

    return {
      BinaryExpression(node) {
        if (options.propertyChecks && node.operator === 'in') {
          check(node.left, 'nonAsciiPropertyCheck')
        } else if (
          options.comparisons &&
          ['==', '===', '!=', '!==', '<', '<=', '>', '>='].includes(
            node.operator,
          )
        ) {
          check(node.left, 'nonAsciiComparison')
          check(node.right, 'nonAsciiComparison')
        }
      },
      SwitchCase(node) {
        if (options.comparisons && node.test) {
          check(node.test, 'nonAsciiComparison')
        }
      },
      Property(node) {
        if (options.propertyKeys) {
          check(node.key, 'nonAsciiPropertyKey', node.computed)
        }
      },
      TSPropertySignature: checkTypeKey,
      TSMethodSignature: checkTypeKey,
      MemberExpression(node) {
        if (options.propertyAccess) {
          check(node.property, 'nonAsciiPropertyAccess', node.computed)
        }
      },
      CallExpression(node) {
        const callee = unwrapExpression(node.callee, { unwrapChain: true })
        if (callee.type !== 'MemberExpression') {
          return
        }
        const method = readString(callee.property, callee.computed)
        if (!method) {
          return
        }
        const [first, second] = node.arguments
        if (
          (options.stringMethods &&
            ['includes', 'startsWith', 'endsWith'].includes(method)) ||
          (options.collectionMethods &&
            ['get', 'set', 'has', 'delete', 'add'].includes(method))
        ) {
          check(first, 'nonAsciiStringMethod')
          return
        }
        if (!options.propertyChecks) {
          return
        }
        if (method === 'hasOwnProperty') {
          check(first, 'nonAsciiPropertyCheck')
          return
        }

        // A leading spread makes the runtime position of the key uncertain.
        if (!second || first?.type === 'SpreadElement') {
          return
        }
        const receiver = unwrapExpression(callee.object, { unwrapChain: true })
        if (
          method === 'hasOwn' &&
          receiver.type === 'Identifier' &&
          receiver.name === 'Object' &&
          // Only a value binding visible at this use can shadow the global.
          !findReference(context.sourceCode, receiver)?.resolved?.defs.length
        ) {
          check(second, 'nonAsciiPropertyCheck')
        } else if (
          method === 'call' &&
          receiver.type === 'MemberExpression' &&
          readString(receiver.property, receiver.computed) === 'hasOwnProperty'
        ) {
          // hasOwnProperty.call takes the receiver before the property name.
          check(second, 'nonAsciiPropertyCheck')
        }
      },
    }
  },
})
