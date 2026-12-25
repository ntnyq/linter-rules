/**
 * Reserved words and restricted binding names, including `arguments` and
 * `eval`. Exclude these names from automatic renames even when the current
 * script permits them as bindings outside strict mode.
 */
export const JS_RESERVED_BINDING_NAMES: ReadonlySet<string> = new Set([
  'arguments',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'enum',
  'eval',
  'export',
  'extends',
  'false',
  'finally',
  'for',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'instanceof',
  'interface',
  'let',
  'new',
  'null',
  'package',
  'private',
  'protected',
  'public',
  'return',
  'static',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'yield',
])

/**
 * Matches JavaScript identifier names, including reserved words. Test the
 * decoded name from the AST. The zero-width non-joiner (U+200C) and joiner
 * (U+200D) are allowed only after the first character.
 */
export const RE_JS_IDENTIFIER =
  /^[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u
