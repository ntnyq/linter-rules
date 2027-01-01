import type { ESTree } from '@oxlint/plugins'
import { defineTypedRuleFromSchema } from 'oxlint-plugin-kit'
import { createDirectiveGuard, getRuleDocsUrl } from '../utils/index.ts'

/**
 * Resolves the written name independently of whitespace and type arguments.
 *
 * @param node - Name of the type on the right of `satisfies`
 * @returns The full dotted name
 */
function typeName(node: ESTree.TSTypeName): string {
  if (node.type === 'TSQualifiedName') {
    return `${typeName(node.left)}.${node.right.name}`
  }
  return node.type === 'ThisExpression' ? 'this' : node.name
}

/**
 * Prefers annotations on object and array declarations.
 */
export default defineTypedRuleFromSchema({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('prefer-type-annotation'),
      recommended: false,
      description:
        'prefer type annotations over satisfies on variable declarations',
    },
    hasSuggestions: true,
    schema: [
      {
        type: 'object',
        properties: {
          allowAsConst: {
            type: 'boolean',
            description: 'Allow const assertions before satisfies.',
          },
          allowExported: {
            type: 'boolean',
            description: 'Allow exported bindings.',
          },
          allowTypeQuery: {
            type: 'boolean',
            description: 'Allow bindings referenced by typeof type queries.',
          },
          allowTypes: {
            type: 'array',
            items: { type: 'string' },
            description: 'Allow these qualified type names.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        allowAsConst: true,
        allowExported: true,
        allowTypeQuery: true,
        allowTypes: [],
      },
    ],
    messages: {
      preferTypeAnnotation: 'Prefer a type annotation over `satisfies`.',
      useTypeAnnotation: 'Replace `satisfies` with a type annotation.',
    },
  },
  create(context) {
    const { sourceCode } = context
    const options = context.options[0]
    const hasDirective = createDirectiveGuard(sourceCode)

    return {
      VariableDeclarator(node) {
        const { id, init, parent } = node
        if (
          parent.type !== 'VariableDeclaration' ||
          (parent.kind !== 'const' && parent.kind !== 'let') ||
          id.type !== 'Identifier' ||
          id.typeAnnotation ||
          init?.type !== 'TSSatisfiesExpression' ||
          (options.allowExported &&
            parent.parent.type === 'ExportNamedDeclaration')
        ) {
          return
        }

        let value = init.expression
        if (
          value.type === 'TSAsExpression' &&
          value.typeAnnotation.type === 'TSTypeReference' &&
          value.typeAnnotation.typeName.type === 'Identifier' &&
          value.typeAnnotation.typeName.name === 'const'
        ) {
          if (options.allowAsConst) {
            return
          }
          value = value.expression
        }
        const type = init.typeAnnotation
        if (
          (value.type !== 'ObjectExpression' &&
            value.type !== 'ArrayExpression') ||
          (type.type === 'TSTypeReference' &&
            options.allowTypes?.includes(typeName(type.typeName)))
        ) {
          return
        }

        // Follow resolved references so shadowed names cannot exempt this binding.
        const [variable] = sourceCode.getDeclaredVariables(node)
        if (
          variable?.references.some(({ identifier }) => {
            let owner = identifier.parent
            while (owner.type === 'TSQualifiedName') {
              owner = owner.parent
            }
            return (
              (options.allowTypeQuery && owner.type === 'TSTypeQuery') ||
              (options.allowExported &&
                (owner.type === 'ExportSpecifier' ||
                  owner.type === 'ExportDefaultDeclaration'))
            )
          })
        ) {
          return
        }

        const keyword = sourceCode.getTokenBefore(
          type,
          token => token.value === 'satisfies',
        )
        if (!keyword) {
          return
        }
        // Preserve closing parentheses around the value and the full type text.
        const previous = sourceCode.getTokenBefore(keyword)!
        const canSuggest =
          !hasDirective(id.loc.start.line, init.loc.end.line) &&
          !sourceCode
            .getCommentsInside(init)
            .some(comment => comment.range[0] >= previous.range[1])
        context.report({
          loc: keyword.loc,
          messageId: 'preferTypeAnnotation',
          suggest: canSuggest
            ? [
                {
                  messageId: 'useTypeAnnotation',
                  fix(fixer) {
                    const annotation = sourceCode.text
                      .slice(keyword.range[1], init.range[1])
                      .trim()
                    return [
                      fixer.insertTextAfter(id, `: ${annotation}`),
                      fixer.removeRange([previous.range[1], init.range[1]]),
                    ]
                  },
                },
              ]
            : undefined,
        })
      },
    }
  },
})
