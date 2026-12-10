import type { Definition, ESTree } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import type { NodeOfType } from 'oxlint-plugin-kit'
import { getRuleDocsUrl } from '../utils/index.ts'

/**
 * Script regions accepted for compatibility with the Vue-aware rule.
 * This shared rule checks only `script` in JavaScript and TypeScript files.
 */
export type Region = 'script' | 'vue-script' | 'vue-script-setup'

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
   * Regions where the restriction applies. Omit this field or include
   * `script` to check ordinary JavaScript and TypeScript files.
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
  /**
   * Checks only restrictions applicable to the current script.
   *
   * @param context - File, parser services and restrictions from the linter
   * @returns Visitors for namespaces and program scopes, or no visitors for
   *   Vue documents and files without applicable restrictions
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['no-restricted-bindings']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // With restrictions: [{ names: ['error'] }], Program:exit reports
   * // the top-level declaration in `const error = 1`.
   * ```
   */
  create(context) {
    // Oxlint exposes each Vue script as an isolated program without its tag.
    // Leave region-specific Vue checks to the Vue-aware ESLint rule.
    const restrictions = context.options[0].restrictions.filter(
      item => !item.regions || item.regions.includes('script'),
    )

    const { sourceCode } = context
    const getDocumentFragment = sourceCode.parserServices['getDocumentFragment']
    if (
      !restrictions.length ||
      /\.vue$/iu.test(context.filename) ||
      (typeof getDocumentFragment === 'function' && getDocumentFragment())
    ) {
      return {}
    }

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

      const restriction = restrictions.find(
        item =>
          item.names.includes(identifier.name) &&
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
          region: 'script',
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
