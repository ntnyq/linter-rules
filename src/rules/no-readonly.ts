import type { ESTree } from '@oxlint/plugins'
import { defineTypedRuleFromSchema } from 'oxlint-plugin-kit'
import { createDirectiveGuard, getRuleDocsUrl } from '../utils/index.ts'

/**
 * Checks the enclosing parameter annotation, including nested object types.
 *
 * @param node - Declaration or type with a readonly modifier
 * @returns Whether a function or signature accepts this type as input
 */
function inParameter(node: ESTree.Node) {
  let child = node
  while (child.parent) {
    const parent = child.parent
    // Generic type arguments also use a params array.
    if (
      'params' in parent &&
      parent.type !== 'TSTypeParameterInstantiation' &&
      parent.type !== 'TSTypeParameterDeclaration'
    ) {
      return parent.params.some(param => param === child)
    }
    if (
      parent.type === 'BlockStatement' ||
      (parent.type === 'AssignmentPattern' && parent.right === child)
    ) {
      return false
    }
    child = parent
  }
  return false
}

/**
 * Reports readonly modifiers in the configured TypeScript syntax positions.
 */
export default defineTypedRuleFromSchema({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('no-readonly'),
      recommended: false,
      description:
        'disallow readonly modifiers in selected TypeScript declarations and types',
    },
    hasSuggestions: true,
    schema: [
      {
        type: 'object',
        properties: {
          properties: {
            type: 'boolean',
            description: 'Check interface and object type properties.',
          },
          indexSignatures: {
            type: 'boolean',
            description: 'Check index signatures.',
          },
          classProperties: {
            type: 'boolean',
            description: 'Check class fields.',
          },
          arrays: { type: 'boolean', description: 'Check readonly arrays.' },
          tuples: { type: 'boolean', description: 'Check readonly tuples.' },
          ignoreParameters: {
            type: 'boolean',
            description: 'Skip parameter annotations.',
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      {
        properties: true,
        indexSignatures: true,
        classProperties: false,
        arrays: false,
        tuples: false,
        ignoreParameters: true,
      },
    ],
    messages: {
      unexpectedReadonly: 'Unexpected `readonly` modifier.',
      removeReadonly: 'Remove the `readonly` modifier.',
    },
  },
  create(context) {
    const { sourceCode } = context
    const options = context.options[0]
    const hasDirective = createDirectiveGuard(sourceCode)

    /**
     * Targets only the modifier, leaving decorators and comments in place.
     *
     * @param node - A member or type known to carry a readonly modifier
     */
    function report(
      node:
        | ESTree.PropertyDefinition
        | ESTree.TSIndexSignature
        | ESTree.TSPropertySignature
        | ESTree.TSTypeOperator,
    ) {
      if (options.ignoreParameters && inParameter(node)) {
        return
      }
      const token =
        'decorators' in node && node.decorators.length
          ? sourceCode.getTokenAfter(
              node.decorators.at(-1)!,
              item => item.value === 'readonly',
            )
          : sourceCode.getFirstToken(node, item => item.value === 'readonly')
      if (!token) {
        return
      }
      // Keep comments and line breaks following the modifier.
      let end = token.range[1]
      while (sourceCode.text[end] === ' ' || sourceCode.text[end] === '\t') {
        end++
      }
      // An unguarded [key] can become an index on the preceding field.
      const previous = sourceCode.getTokenBefore(token)
      const mayJoinField =
        node.parent.type === 'ClassBody' &&
        token.range[0] === node.range[0] &&
        sourceCode.getTokenAfter(token)?.value === '[' &&
        previous != null &&
        !['{', ';'].includes(previous.value)
      context.report({
        loc: token.loc,
        messageId: 'unexpectedReadonly',
        suggest:
          mayJoinField || hasDirective(token.loc.start.line, token.loc.end.line)
            ? undefined
            : [
                {
                  messageId: 'removeReadonly',
                  fix: fixer => fixer.removeRange([token.range[0], end]),
                },
              ],
      })
    }

    /**
     * Checks both concrete and abstract fields.
     *
     * @param node - Class field declaration
     */
    function checkField(node: ESTree.PropertyDefinition) {
      if (options.classProperties && node.readonly) {
        report(node)
      }
    }

    return {
      PropertyDefinition: checkField,
      TSAbstractPropertyDefinition: checkField,
      TSPropertySignature(node) {
        if (options.properties && node.readonly) {
          report(node)
        }
      },
      TSIndexSignature(node) {
        if (options.indexSignatures && node.readonly) {
          report(node)
        }
      },
      TSTypeOperator(node) {
        if (
          node.operator === 'readonly' &&
          ((options.arrays && node.typeAnnotation.type === 'TSArrayType') ||
            (options.tuples && node.typeAnnotation.type === 'TSTupleType'))
        ) {
          report(node)
        }
      },
    }
  },
})
