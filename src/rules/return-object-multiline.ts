import type { ESTree, Range } from '@oxlint/plugins'
import { defineTypedRule, unwrapExpression } from 'oxlint-plugin-kit'
import {
  createDirectiveGuard,
  getLineEnding,
  getRuleDocsUrl,
} from '../utils/index.ts'

/**
 * Requires a line break before each property and the closing brace of a
 * directly returned object. Empty objects without comments are exempt.
 */
export default defineTypedRule({
  meta: {
    type: 'layout',
    docs: {
      url: getRuleDocsUrl('return-object-multiline'),
      recommended: false,
      description: 'require multiline formatting for directly returned objects',
    },
    fixable: 'whitespace',
    schema: [],
    messages: {
      multiline:
        'Returned objects must use multiline formatting with each property on a separate line.',
    },
  },
  /**
   * Checks explicit returns and concise arrow bodies, including objects
   * wrapped in TypeScript assertions or `satisfies` expressions.
   *
   * @param context - Source file and diagnostic reporter from the linter
   * @returns Visitors that check return statements and arrow functions
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['return-object-multiline']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // ArrowFunctionExpression reports the object in `() => ({ id })`.
   * ```
   */
  create(context) {
    const sourceCode = context.sourceCode
    const isProtected = createDirectiveGuard(sourceCode)
    const newline = getLineEnding(sourceCode.text)

    /**
     * Reports all missing breaks on the outer object together. A protected
     * line prevents the entire fix so the edit cannot split a directive target.
     *
     * @param argument - The returned expression, arrow body or `null` for a
     *   bare return
     */
    function checkReturnedObject(argument: ESTree.Node | null) {
      const node = argument && unwrapExpression(argument)

      if (
        node?.type !== 'ObjectExpression' ||
        (!node.properties.length && !sourceCode.getCommentsInside(node).length)
      ) {
        return
      }

      const parts = [...node.properties, sourceCode.getLastToken(node)!]
      const ranges: Range[] = []
      let previousEndLine = node.loc.start.line
      let canFix = true

      for (const part of parts) {
        if (previousEndLine === part.loc.start.line) {
          if (isProtected(previousEndLine)) {
            canFix = false
          }
          // Only replace whitespace after the preceding token or comment.
          // Keep commas, comments, and the return expression intact.
          const previousToken = sourceCode.getTokenBefore(part, {
            includeComments: true,
          })!

          ranges.push([previousToken.range[1], part.range[0]])
        }

        previousEndLine = part.loc.end.line
      }

      if (ranges.length) {
        context.report({
          node,
          messageId: 'multiline',
          fix(fixer) {
            if (!canFix) {
              return null
            }
            // Reserve both braces in this pass. Otherwise a consistency
            // rule can remove one break while this rule inserts the other.
            return [
              fixer.insertTextBefore(node, ''),
              ...ranges.map(range => fixer.replaceTextRange(range, newline)),
              fixer.insertTextAfter(node, ''),
            ]
          },
        })
      }
    }

    return {
      ReturnStatement(node) {
        checkReturnedObject(node.argument)
      },
      ArrowFunctionExpression(node) {
        checkReturnedObject(node.body)
      },
    }
  },
})
