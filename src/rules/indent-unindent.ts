/**
 * @copyright {@link https://github.com/antfu/eslint-plugin-antfu}
 */
import { defineTypedRule } from 'oxlint-plugin-kit'
import { RE_FULL_WHITESPACE, RE_LINE_BREAK } from '../constants/index.ts'
import { createDirectiveGuard, getRuleDocsUrl } from '../utils/index.ts'

/**
 * Spaces added to the containing line's indentation by default.
 */
const DEFAULT_INDENT = 2

/**
 * Maximum amount by which total indentation may exceed the original template
 * length, measured in UTF-16 code units.
 */
const MAX_EXTRA_PADDING = 1024 * 1024

/**
 * Tag identifiers assumed to strip common indentation by default.
 */
const DEFAULT_TAGS = ['$', 'unindent', 'unIndent']

/**
 * Indentation and tag selection for templates without interpolations.
 */
export type Options = [
  {
    /**
     * Extra spaces before each nonblank line, relative to the tag's line.
     * Fractional values are rounded down.
     *
     * @default 2
     */
    indent?: number
    /**
     * Identifiers of tags that strip common indentation. Replaces the
     * default list and excludes member expressions such as `String.raw`.
     *
     * @default ['$', 'unindent', 'unIndent']
     */
    tags?: string[]
  },
]

/**
 * Settings supplied to the linter when the rule has no explicit options.
 */
const defaultOptions: Options[0] = {
  indent: DEFAULT_INDENT,
  tags: DEFAULT_TAGS,
}

/**
 * Removes the common indentation and leading or trailing blank lines from a
 * template's raw value.
 *
 * @param value - Source text between the backticks, with escapes intact
 * @returns Lines retaining their relative indentation, or an empty array
 *   for whitespace-only input
 */
function unindent(value: string) {
  const lines = value.split(RE_LINE_BREAK)
  const whitespaceLines = lines.map(line => RE_FULL_WHITESPACE.test(line))
  const commonIndent = lines.reduce((minimum, line, index) => {
    if (whitespaceLines[index]) {
      return minimum
    }

    const indent = /^\s*/u.exec(line)?.[0].length

    return indent === undefined ? minimum : Math.min(minimum, indent)
  }, Number.POSITIVE_INFINITY)

  let emptyLinesHead = 0

  while (emptyLinesHead < lines.length && whitespaceLines[emptyLinesHead]) {
    emptyLinesHead += 1
  }

  let emptyLinesTail = 0

  while (
    emptyLinesTail < lines.length &&
    whitespaceLines[lines.length - emptyLinesTail - 1]
  ) {
    emptyLinesTail += 1
  }

  return lines
    .slice(emptyLinesHead, lines.length - emptyLinesTail)
    .map(line => line.slice(commonIndent))
}

/**
 * Bound the edit before expanding a large indent across many lines.
 *
 * @param value - Raw template contents without the backticks
 * @param baseIndent - Leading whitespace on the line containing the tag
 * @param indent - Whole number of extra spaces for each nonblank line
 * @param newline - Line ending to use throughout the replacement
 * @returns Text between the backticks, or `undefined` if the total padding
 *   exceeds the limit
 */
function reindent(
  value: string,
  baseIndent: string,
  indent: number,
  newline: string,
) {
  const lines = unindent(value)
  // Count the closing backtick's indentation once, even for an empty template.
  let paddingLength = baseIndent.length
  let targetIndent: string | undefined

  for (const [index, line] of lines.entries()) {
    if (RE_FULL_WHITESPACE.test(line)) {
      lines[index] = ''
      continue
    }

    paddingLength += baseIndent.length + indent
    if (paddingLength > value.length + MAX_EXTRA_PADDING) {
      return
    }
    targetIndent ??= baseIndent + ' '.repeat(indent)
    lines[index] = targetIndent + line
  }

  return `${newline}${lines.join(newline)}${newline}${baseIndent}`
}

/**
 * Reindents tagged templates while preserving relative indentation and
 * leaving whitespace-sensitive escapes untouched.
 */
export default defineTypedRule<Options>()({
  meta: {
    type: 'layout',
    docs: {
      url: getRuleDocsUrl('indent-unindent'),
      recommended: false,
      description:
        'enforce consistent indentation in unindent tagged templates',
    },
    fixable: 'whitespace',
    schema: [
      {
        type: 'object',
        properties: {
          indent: {
            type: 'number',
            description:
              'number of spaces added relative to the containing line',
            minimum: 0,
          },
          tags: {
            type: 'array',
            description: 'tag identifiers whose templates should be checked',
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
      indentUnindent:
        'Enforce consistent indentation in the {{tag}} tagged template.',
    },
  },
  /**
   * Checks literal templates with a configured identifier as their tag.
   *
   * @param context - Source file and indentation settings from the linter
   * @returns A tagged template visitor, or no visitors for an invalid indent
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['indent-unindent']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // With defaults, the visitor expands unindent`hello` onto three lines.
   * ```
   */
  create(context) {
    const [{ indent = DEFAULT_INDENT, tags = DEFAULT_TAGS }] = context.options
    // Some hosts run plugins without validating the option schema.
    if (!Number.isFinite(indent) || indent < 0) {
      return {}
    }

    const newline = context.sourceCode.text.includes('\r\n') ? '\r\n' : '\n'
    const hasDirective = createDirectiveGuard(context.sourceCode)

    return {
      TaggedTemplateExpression(node) {
        if (
          node.tag.type !== 'Identifier' ||
          !tags.includes(node.tag.name) ||
          node.quasi.quasis.length !== 1
        ) {
          return
        }

        const quasi = node.quasi.quasis[0]

        if (!quasi) {
          return
        }

        // Espree normalizes line endings in value.raw. Read the source so a
        // correctly formatted CRLF template does not trigger identical fixes.
        const value = context.sourceCode.getText(quasi).slice(1, -1)
        const lineStartIndex = context.sourceCode.getIndexFromLoc({
          line: node.loc.start.line,
          column: 0,
        })
        const baseIndent =
          /^\s*/u.exec(context.sourceCode.text.slice(lineStartIndex))?.[0] ?? ''
        const fixedValue = reindent(
          value,
          baseIndent,
          Math.trunc(indent),
          newline,
        )

        if (fixedValue === value) {
          return
        }

        context.report({
          node: quasi,
          messageId: 'indentUnindent',
          data: {
            tag: node.tag.name,
          },
          // Leave the closing backtick outside the edit so a padding fix
          // can insert a newline immediately after the template.
          fix(fixer) {
            // Escapes can join or split lines, or change the leading whitespace
            // seen by the tag. Paired backslashes encode a literal backslash.
            if (
              fixedValue === undefined ||
              quasi.value.cooked == null ||
              // cSpell: disable-next-line
              /\\(?:[\sfnrtuvx1-9]|0\d)/u.test(value.replaceAll('\\\\', '')) ||
              hasDirective(quasi.loc.start.line, quasi.loc.end.line)
            ) {
              return null
            }
            return fixer.replaceTextRange(
              [quasi.range[0] + 1, quasi.range[1] - 1],
              fixedValue,
            )
          },
        })
      },
    }
  },
})
