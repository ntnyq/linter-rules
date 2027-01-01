import type { Comment, ESTree, SourceCode } from '@oxlint/plugins'
import { RE_LINE_TERMINATOR } from '../constants/index.ts'
import type { TokenOrComment } from '../types/index.ts'

/**
 * Counts line breaks between two tokens or comments in source order. Adjacent
 * lines have one break. A blank line requires at least two.
 *
 * @param left - Last token or comment before the gap
 * @param right - First token or comment after the gap
 * @returns Number of line breaks, excluding those inside either boundary
 */
export function getLineBreaksBetween(
  left: TokenOrComment,
  right: TokenOrComment,
) {
  return right.loc.start.line - left.loc.end.line
}

/**
 * Chooses the line ending for whitespace inserted by a fixer.
 *
 * @example
 *   A mixed file uses its first line ending. A single line defaults to LF.
 *
 *   ```typescript
 *   import { getLineEnding } from './source-lines.ts'
 *
 *   getLineEnding('a\r\nb\n') // => '\r\n'
 *   getLineEnding('a') // => '\n'
 *   ```
 *
 * @param text - Source text of the file being fixed
 * @returns The first line terminator, or LF if the file has none
 */
export function getLineEnding(text: string) {
  return RE_LINE_TERMINATOR.exec(text)?.[0] ?? '\n'
}

/**
 * Checks for a TypeScript directive that suppresses errors on a later line.
 *
 * @param comment - A line or block comment from the parser
 * @returns Whether the comment contains a leading `@ts-ignore` or
 *   `@ts-expect-error` on its last line
 */
function isDirective(comment: Comment) {
  if (comment.type === 'Line') {
    // For triple-slash comments the parser leaves the third slash in value.
    return /^\/?\s*@ts-(?:expect-error|ignore)/u.test(comment.value)
  }
  // TypeScript only reads the last line of a block comment.
  const lastLine = comment.value.split(RE_LINE_TERMINATOR).at(-1)!
  return /^[/*]*\s*@ts-(?:expect-error|ignore)/u.test(lastLine.trimStart())
}

/**
 * Tracks suppression directives and their target lines so fixes can avoid
 * splitting or joining either line. TypeScript skips blank lines and line
 * comments when finding the target.
 *
 * @example
 *   The rule context contains `// @ts-ignore\n\nmissing()`.
 *
 *   ```typescript
 *   import { createDirectiveGuard } from './source-lines.ts'
 *
 *   const isProtected = createDirectiveGuard(context.sourceCode)
 *   isProtected(1) // => true
 *   isProtected(2) // => false
 *   isProtected(2, 3) // => true
 *   ```
 *
 * @param sourceCode - Parsed file containing the proposed edits
 * @returns A predicate for an inclusive range of one-based line numbers.
 *   Passing only the start line checks that line alone.
 */
export function createDirectiveGuard(sourceCode: SourceCode) {
  const protectedLines = new Set<number>()

  if (sourceCode.text.includes('@ts-')) {
    const lines = sourceCode.getLines()
    let targetLine = 0
    for (const comment of sourceCode.getAllComments()) {
      if (!isDirective(comment)) {
        continue
      }

      const line = comment.loc.end.line
      protectedLines.add(line)
      // Consecutive directives can share a target already found by the scan.
      if (line < targetLine) {
        continue
      }
      targetLine = line + 1
      // Source locations start at 1, while getLines() indexes from 0.
      while (
        targetLine <= lines.length &&
        /^\s*(?:\/\/|$)/u.test(lines[targetLine - 1]!)
      ) {
        targetLine++
      }
      protectedLines.add(targetLine)
    }
  }

  return (startLine: number, endLine = startLine) => {
    if (protectedLines.size === 0) {
      return false
    }
    for (let line = startLine; line <= endLine; line++) {
      if (protectedLines.has(line)) {
        return true
      }
    }
    return false
  }
}

/**
 * Checks whether removing a trailing type could join two statements.
 *
 * @param sourceCode - Source file containing the initializer
 * @param node - Expression whose type suffix would be removed
 * @returns Whether the next statement can continue the exposed expression
 */
export function mayJoinStatements(
  sourceCode: SourceCode,
  node: ESTree.TSAsExpression | ESTree.TSSatisfiesExpression,
) {
  const next = sourceCode.getTokenAfter(node)
  return (
    next != null &&
    next.loc.start.line > node.loc.end.line &&
    ['(', '[', '`', '/', '+', '-', '<'].includes(
      sourceCode.text[next.range[0]]!,
    )
  )
}
