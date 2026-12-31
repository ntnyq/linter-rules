import type { Definition, ESTree } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import type { NodeOfType } from 'oxlint-plugin-kit'
import { getRuleDocsUrl } from '../utils/index.ts'

/**
 * Script regions distinguished by the host parser.
 */
export type Region = 'script' | 'vue-script' | 'vue-script-setup'

/**
 * Document fields provided by vue-eslint-parser for locating script blocks.
 */
type VueDocument = {
  children: (
    | { type: 'VText' | 'VExpressionContainer' }
    | {
        type: 'VElement'
        name: string
        range: [number, number]
        startTag: {
          attributes: { directive: boolean; key: { name: unknown } }[]
        }
      }
  )[]
}

/**
 * Selects bindings declared in a program scope, a nested scope, or both.
 */
export type BindingScope = 'top-level' | 'nested' | 'all'

/**
 * A group of prohibited binding names with the same scope and exceptions.
 */
export type Restriction = {
  /**
   * Nonempty list of unique, case-sensitive names to match exactly.
   */
  names: string[]
  /**
   * Regions where the restriction applies. Omit to check all available regions.
   */
  regions?: Region[]
  /**
   * Lexical scope where the name is declared, regardless of where it is used.
   *
   * @default 'top-level'
   */
  scope?: BindingScope
  /**
   * Binding categories to exempt. `catch-parameter` includes names introduced
   * by destructuring the caught value.
   */
  except?: 'catch-parameter'[]
  /**
   * Explanation appended to the diagnostic for a matching declaration.
   */
  message?: string
}

/**
 * The first matching entry in `restrictions` supplies the diagnostic.
 * An empty list allows all binding names.
 *
 * @default [{ restrictions: [] }]
 */
export type Options = [{ restrictions: Restriction[] }]

/**
 * Leaves all names unrestricted until the user supplies a list.
 */
const defaultOptions: Options[0] = {
  restrictions: [],
}

/**
 * Filters out type-only declarations, signature parameters and enum members.
 *
 * @param definition - One declaration recorded by the host's scope manager
 * @returns Whether the declaration introduces a name in the value namespace
 */
function isValueDefinition(definition: Definition) {
  // ESLint's own scope manager does not expose isVariableDefinition.
  if (
    'isVariableDefinition' in definition &&
    !definition.isVariableDefinition
  ) {
    return false
  }

  if (definition.type === 'ImportBinding') {
    // Type-only imports can mark the whole declaration or one specifier.
    return (
      (!definition.parent ||
        !('importKind' in definition.parent) ||
        definition.parent.importKind !== 'type') &&
      (!('importKind' in definition.node) ||
        definition.node.importKind !== 'type')
    )
  }

  if (definition.type === 'Parameter') {
    return (
      (definition.name.type !== 'Identifier' ||
        definition.name.name !== 'this') &&
      ![
        'TSFunctionType',
        'TSConstructorType',
        'TSCallSignatureDeclaration',
        'TSConstructSignatureDeclaration',
        'TSMethodSignature',
        'TSDeclareFunction',
        'TSEmptyBodyFunctionExpression',
      ].includes(definition.node.type)
    )
  }

  // Enum members are property names, not local declarations.
  return definition.node.type !== 'TSEnumMember'
}

/**
 * Reports restricted names at their declarations, including imports,
 * destructured bindings and dotted TypeScript namespaces.
 */
export default defineTypedRule<Options>()({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('no-restricted-bindings'),
      recommended: false,
      description:
        'disallow specified binding names in selected regions and scopes',
    },
    schema: [
      {
        type: 'object',
        properties: {
          restrictions: {
            description:
              'Binding name restrictions, matched in configuration order',
            type: 'array',
            items: {
              type: 'object',
              properties: {
                names: {
                  description:
                    'Exact, case-sensitive binding names to disallow',
                  type: 'array',
                  items: { type: 'string', minLength: 1 },
                  minItems: 1,
                  uniqueItems: true,
                },
                regions: {
                  description: 'Script regions in which to check declarations',
                  type: 'array',
                  items: {
                    type: 'string',
                    enum: ['script', 'vue-script', 'vue-script-setup'],
                  },
                  minItems: 1,
                  uniqueItems: true,
                },
                scope: {
                  description: 'Lexical binding scope depth to check',
                  type: 'string',
                  enum: ['top-level', 'nested', 'all'],
                },
                except: {
                  description:
                    'Binding categories exempted from this restriction',
                  type: 'array',
                  items: { type: 'string', enum: ['catch-parameter'] },
                  uniqueItems: true,
                },
                message: {
                  description:
                    'Explanation appended to the standard diagnostic',
                  type: 'string',
                },
              },
              required: ['names'],
              additionalProperties: false,
            },
          },
        },
        required: ['restrictions'],
        additionalProperties: false,
      },
    ],
    defaultOptions: [defaultOptions],
    messages: {
      restrictedBinding:
        "Binding '{{name}}' is not allowed in the {{scope}} scope of {{region}}.{{message}}",
    },
  },
  create(context) {
    const { restrictions } = context.options[0]
    if (!restrictions.length) {
      return {}
    }

    const { sourceCode } = context
    const getDocumentFragment = sourceCode.parserServices['getDocumentFragment']
    const document: VueDocument | null =
      typeof getDocumentFragment === 'function' ? getDocumentFragment() : null

    // Oxlint provides only the script body, so either Vue region is possible.
    const fileRegion = /\.vue$/iu.test(context.filename) ? 'vue' : 'script'

    const scripts = document?.children.flatMap(element => {
      if (element.type !== 'VElement' || element.name !== 'script') {
        return []
      }

      const setup = element.startTag.attributes.some(
        attribute => !attribute.directive && attribute.key.name === 'setup',
      )
      const region: Region = setup ? 'vue-script-setup' : 'vue-script'
      return [{ region, range: element.range }]
    })

    const reportedPositions = new Set<number>()

    /**
     * Reports each matching identifier once, even if it occurs in several
     * scope records.
     *
     * @param identifier - The declared name to check
     * @param scope - The scope that owns this binding
     * @param catchParameter - Whether the binding comes from a catch parameter
     */
    function checkBinding(
      identifier: NodeOfType<'Identifier'>,
      scope: 'top-level' | 'nested',
      catchParameter = false,
    ) {
      if (reportedPositions.has(identifier.range[0])) {
        return
      }

      const region = scripts
        ? scripts.find(
            ({ range }) =>
              range[0] <= identifier.range[0] &&
              identifier.range[1] <= range[1],
          )?.region
        : fileRegion
      if (!region) {
        return
      }

      const restriction = restrictions.find(
        item =>
          item.names.includes(identifier.name) &&
          (!item.regions ||
            (region === 'vue'
              ? item.regions.includes('vue-script') &&
                item.regions.includes('vue-script-setup')
              : item.regions.includes(region))) &&
          (item.scope === 'all' || (item.scope ?? 'top-level') === scope) &&
          (!catchParameter || !item.except?.includes('catch-parameter')),
      )

      if (!restriction) {
        return
      }

      reportedPositions.add(identifier.range[0])
      context.report({
        // Typed identifiers can include the annotation in their range.
        node: sourceCode.getFirstToken(identifier) ?? identifier,
        messageId: 'restrictedBinding',
        data: {
          name: identifier.name,
          scope,
          region,
          message: restriction.message ? ` ${restriction.message}` : '',
        },
      })
    }

    return {
      TSModuleDeclaration(node) {
        // The scope manager omits dotted declarations. Only their first
        // segment belongs to the enclosing scope.
        if (node.id.type !== 'TSQualifiedName') {
          return
        }
        const parent =
          node.parent.type === 'ExportNamedDeclaration'
            ? node.parent.parent
            : node.parent
        let name: ESTree.TSTypeName = node.id
        while (name.type === 'TSQualifiedName') {
          checkBinding(name.right, 'nested')
          name = name.left
        }
        if (name.type === 'Identifier') {
          checkBinding(name, parent.type === 'Program' ? 'top-level' : 'nested')
        }
      },
      'Program:exit': function () {
        for (const scope of sourceCode.scopeManager?.scopes ?? []) {
          // CommonJS wrapper scopes also use Program as their root block.
          const bindingScope =
            scope.block.type === 'Program' ? 'top-level' : 'nested'

          for (const variable of scope.variables) {
            for (const definition of variable.defs) {
              const identifier = definition.name

              if (
                identifier.type !== 'Identifier' ||
                !isValueDefinition(definition) ||
                // A class declaration's inner self-binding is the same source
                // declaration, not an additional nested declaration.
                (scope.type === 'class' &&
                  definition.node.type === 'ClassDeclaration')
              ) {
                continue
              }

              checkBinding(
                identifier,
                bindingScope,
                definition.type === 'CatchClause',
              )
            }
          }
        }
      },
    }
  },
})
