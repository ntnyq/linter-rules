import type { ESTree } from '@oxlint/plugins'
import { defineTypedRuleFromSchema, findReference } from 'oxlint-plugin-kit'
import { getRuleDocsUrl, isExported } from '../utils/index.ts'

/**
 * Keyword types checked even when spelled indirectly through local aliases.
 */
const primitiveTypes = new Set([
  'TSStringKeyword',
  'TSNumberKeyword',
  'TSBooleanKeyword',
  'TSBigIntKeyword',
  'TSSymbolKeyword',
  'TSNullKeyword',
  'TSUndefinedKeyword',
  'TSVoidKeyword',
  'TSNeverKeyword',
  'TSUnknownKeyword',
  'TSAnyKeyword',
])

/**
 * Reports non-generic aliases that give a keyword type another name.
 */
export default defineTypedRuleFromSchema({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('no-trivial-type-aliases'),
      recommended: false,
      description: 'disallow type aliases that only rename primitive types',
    },
    schema: [
      {
        type: 'object',
        properties: {
          primitives: {
            type: 'boolean',
            description: 'Check primitive keyword types.',
          },
          resolveAliases: {
            type: 'boolean',
            description: 'Follow local type alias references.',
          },
          ignoreExported: {
            type: 'boolean',
            description: 'Skip exported aliases.',
          },
          allowNames: {
            type: 'array',
            items: { type: 'string' },
            description: 'Skip aliases with these exact names.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        primitives: true,
        resolveAliases: true,
        ignoreExported: true,
        allowNames: [],
      },
    ],
    messages: {
      trivialTypeAlias: 'Type alias `{{name}}` only renames `{{type}}`.',
      trivialAliasChain: 'Type alias `{{name}}` resolves to `{{type}}`.',
    },
  },
  create(context) {
    const options = context.options[0]
    if (!options.primitives) {
      return {}
    }
    const { sourceCode } = context
    const allowed = new Set(options.allowNames)
    const resolved = new Map<
      ESTree.TSTypeAliasDeclaration,
      string | undefined
    >()

    /**
     * Resolves each reference in its own scope, including forward declarations.
     *
     * @param node - Starting alias
     * @returns Terminal keyword, or undefined for cycles and other types
     */
    function resolve(node: ESTree.TSTypeAliasDeclaration) {
      const path: ESTree.TSTypeAliasDeclaration[] = []
      let current = node
      while (!resolved.has(current)) {
        // Mark pending declarations so cycles terminate without recursion.
        resolved.set(current, undefined)
        const type = current.typeAnnotation
        if (primitiveTypes.has(type.type)) {
          resolved.set(current, sourceCode.getText(type))
          break
        }
        if (
          !options.resolveAliases ||
          type.type !== 'TSTypeReference' ||
          type.typeArguments ||
          type.typeName.type !== 'Identifier'
        ) {
          break
        }
        // A value-only binding can share the name of an outer type.
        const variable = findReference(sourceCode, type.typeName)?.resolved
        const next = variable?.defs.find(
          def => def.node.type === 'TSTypeAliasDeclaration',
        )?.node
        if (next?.type !== 'TSTypeAliasDeclaration' || next.typeParameters) {
          break
        }
        path.push(current)
        current = next
      }
      const result = resolved.get(current)
      for (const alias of path) {
        resolved.set(alias, result)
      }
      return result
    }

    return {
      TSTypeAliasDeclaration(node) {
        if (
          node.typeParameters ||
          allowed.has(node.id.name) ||
          (options.ignoreExported && isExported(sourceCode, node))
        ) {
          return
        }
        const type = resolve(node)
        if (type) {
          context.report({
            node: node.id,
            messageId:
              node.typeAnnotation.type === 'TSTypeReference'
                ? 'trivialAliasChain'
                : 'trivialTypeAlias',
            data: { name: node.id.name, type },
          })
        }
      },
    }
  },
})
