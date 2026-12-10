/**
 * Matches empty strings and strings containing only whitespace.
 */
export const RE_FULL_WHITESPACE = /^\s*$/u

/**
 * Matches CRLF, LF or CR in template and arrow expression text.
 */
export const RE_LINE_BREAK = /\r\n|[\n\r]/u

/**
 * Matches a JavaScript line terminator, including Unicode line and paragraph
 * separators. A CRLF pair counts as one break.
 */
export const RE_LINE_TERMINATOR = /\r\n|[\n\r\u2028\u2029]/u

/**
 * Global variant for collecting all line terminators with String.matchAll.
 */
export const RE_LINE_TERMINATOR_GLOBAL = new RegExp(RE_LINE_TERMINATOR, 'gu')
