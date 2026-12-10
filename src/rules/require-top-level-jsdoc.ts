import {
  defineTypedRule,
  getDeclarationJsdoc,
  unwrapExpression,
} from 'oxlint-plugin-kit'
import {
  createDirectiveGuard,
  getLineEnding,
  getRuleDocsUrl,
} from '../utils/index.ts'

/**
 * Top-level declarations need documentation regardless of their visibility.
 */
const DECLARATION_TYPES = new Set([
  'VariableDeclaration',
  'FunctionDeclaration',
  'ClassDeclaration',
  'TSInterfaceDeclaration',
  'TSTypeAliasDeclaration',
  'TSEnumDeclaration',
  'TSDeclareFunction',
  'TSModuleDeclaration',
])

/**
 * Inline default exports also define values without a separate declaration.
 */
const DEFAULT_EXPORT_TYPES = new Set([
  'ArrowFunctionExpression',
  'FunctionExpression',
  'ClassExpression',
  'ObjectExpression',
])

/**
 * Requires multiline JSDoc on top-level declarations and inline default exports.
 */
export default defineTypedRule({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('require-top-level-jsdoc'),
      recommended: false,
      description:
        'Require multiline JSDoc comments on top-level declarations.',
    },
    fixable: 'whitespace',
    schema: [],
    messages: {
      missingJsdoc: 'Top-level declarations must have a JSDoc comment.',
      singleLineJsdoc:
        'JSDoc comments on top-level declarations must use multiline format.',
    },
  },
  /**
   * Visits only direct children of the program so nested declarations and
   * members remain outside the rule's scope.
   *
   * @param context - Source file and diagnostic reporter from the linter
   * @returns A visitor that checks each top-level declaration once
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['require-top-level-jsdoc']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // Program reports missingJsdoc for `export const timeout = 5000`.
   * ```
   */
  create(context) {
    const { sourceCode } = context
    const newline = getLineEnding(sourceCode.text)
    const isProtected = createDirectiveGuard(sourceCode)

    return {
      Program(program) {
        for (const statement of program.body) {
          const isDefaultExport = statement.type === 'ExportDefaultDeclaration'
          const original =
            statement.type === 'ExportNamedDeclaration' || isDefaultExport
              ? statement.declaration
              : statement
          if (!original) {
            continue
          }

          const declaration = unwrapExpression(original)
          if (
            !DECLARATION_TYPES.has(declaration.type) &&
            !(isDefaultExport && DEFAULT_EXPORT_TYPES.has(declaration.type))
          ) {
            continue
          }

          const jsdoc = getDeclarationJsdoc(sourceCode, statement)
          if (!jsdoc) {
            context.report({ node: declaration, messageId: 'missingJsdoc' })
            continue
          }
          if (jsdoc.loc.start.line !== jsdoc.loc.end.line) {
            continue
          }

          context.report({
            loc: jsdoc.loc,
            messageId: 'singleLineJsdoc',
            fix(fixer) {
              // An export keyword can separate a directive from the JSDoc.
              if (isProtected(jsdoc.loc.start.line)) {
                return null
              }

              // Leave adjacent TypeScript directives in their original block.
              const comments = [
                ...sourceCode.getCommentsBefore(jsdoc),
                jsdoc,
                ...sourceCode.getCommentsAfter(jsdoc),
              ]
              if (
                comments.some(comment =>
                  /@ts-(?:expect-error|ignore|check|nocheck)\b/u.test(
                    comment.value,
                  ),
                )
              ) {
                return null
              }

              const [start, end] = jsdoc.range
              const indentation =
                sourceCode.text
                  .slice(start - jsdoc.loc.start.column, start)
                  .match(/^[\t ]*/u)?.[0] ?? ''
              const content = jsdoc.value.slice(1).trim()
              const lines = [
                '/**',
                indentation + ' *' + (content ? ' ' + content : ''),
                indentation + ' */',
              ]

              // Move any code after the comment to the next line.
              const gap = sourceCode.text
                .slice(end)
                .match(/^[\t ]*(?=\S)/u)?.[0]
              if (gap !== undefined) {
                lines.push(indentation)
              }

              return fixer.replaceTextRange(
                [start, end + (gap?.length ?? 0)],
                lines.join(newline),
              )
            },
          })
        }
      },
    }
  },
})
