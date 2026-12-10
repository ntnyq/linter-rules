import type { Comment } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import {
  createDirectiveGuard,
  getLineBreaksBetween,
  getLineEnding,
  getRuleDocsUrl,
} from '../utils/index.ts'

/**
 * JSDoc tags that identify a file header when no custom list is supplied.
 */
// @keep-sorted
const FILE_HEADER_TAGS = [
  '@author',
  '@category',
  '@copyright',
  '@date',
  '@file',
  '@fileoverview',
  '@license',
  '@module',
  '@overview',
]

/**
 * Controls which leading block comments require a blank line.
 */
export type Options = [
  {
    /**
     * Literal tags to match after a comment asterisk. The list replaces all
     * default tags. An empty list disables header matching.
     *
     * @default ['@author', '@category', '@copyright', '@date', '@file',
     *   '@fileoverview', '@license', '@module', '@overview']
     */
    tags?: string[]
  },
]

/**
 * Default header tags passed to the linter through `meta.defaultOptions`.
 */
const defaultOptions: Options[0] = {
  tags: FILE_HEADER_TAGS,
}

/**
 * Matches tags literally, including any regular expression metacharacters.
 *
 * @param comment - The block comment at the start of the file
 * @param tags - Configured tag strings, including any leading `@`
 * @returns Whether a tag follows an asterisk and optional whitespace
 */
function isFileHeaderComment(comment: Comment, tags: readonly string[]) {
  if (!tags.length) {
    return false
  }

  const escapedTags = tags.map(tag =>
    tag.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'),
  )
  const reFileHeaderTag = new RegExp(`\\*\\s*(${escapedTags.join('|')})`, 'u')

  return reFileHeaderTag.test(comment.value.trim())
}

/**
 * Requires a blank line after a tagged block comment at the first character
 * of a file containing at least one statement.
 */
export default defineTypedRule<Options>()({
  meta: {
    type: 'layout',
    docs: {
      url: getRuleDocsUrl('prefer-newline-after-file-header'),
      recommended: true,
      description: 'require a newline after file header',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          tags: {
            type: 'array',
            description: 'file header jsdoc tags',
            items: {
              type: 'string',
            },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [defaultOptions],
    messages: {
      missingBlankLineAfterHeader:
        'Require a blank line after the file header.',
    },
  },
  /**
   * Checks the gap between the file header and the next comment or token.
   *
   * @param context - Source file and header tags supplied by the linter
   * @returns A program visitor that reports the first token or comment
   *   after a header with insufficient spacing
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['prefer-newline-after-file-header']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // Program reports an import directly below an `@file` header.
   * ```
   */
  create(context) {
    const [{ tags: jsdocTags = FILE_HEADER_TAGS }] = context.options
    const { sourceCode } = context
    const newline = getLineEnding(sourceCode.text)

    return {
      Program(node) {
        const firstBlockComment = sourceCode.getAllComments()[0]

        if (
          !node.body.length ||
          firstBlockComment?.type !== 'Block' ||
          firstBlockComment.loc.start.line !== 1 ||
          firstBlockComment.range[0] !== 0 ||
          !isFileHeaderComment(firstBlockComment, jsdocTags)
        ) {
          return
        }

        const next = sourceCode.getTokenAfter(firstBlockComment, {
          includeComments: true,
        })
        if (!next) {
          return
        }

        const linesBetween = getLineBreaksBetween(firstBlockComment, next)

        // Count existing line breaks toward the two needed for a blank line.
        if (linesBetween > 1) {
          return
        }

        const isProtected = createDirectiveGuard(sourceCode)
        context.report({
          loc: next.loc,
          messageId: 'missingBlankLineAfterHeader',
          fix(fixer) {
            // Only a same-line insertion can split a protected line.
            if (linesBetween === 0 && isProtected(next.loc.start.line)) {
              return null
            }

            return fixer.insertTextAfter(
              firstBlockComment,
              newline.repeat(2 - linesBetween),
            )
          },
        })
      },
    }
  },
})
