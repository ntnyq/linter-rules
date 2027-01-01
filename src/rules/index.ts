import constNaming from './const-naming.ts'
import indentUnindent from './indent-unindent.ts'
import mergeExports from './merge-exports.ts'
import noBigintSyntax from './no-bigint-syntax.ts'
import noExplicitVoidReturnType from './no-explicit-void-return-type.ts'
import noNonAsciiLogic from './no-non-ascii-logic.ts'
import noReadonly from './no-readonly.ts'
import noRestrictedBindings from './no-restricted-bindings.ts'
import noTrivialTypeAliases from './no-trivial-type-aliases.ts'
import noUnnecessaryAsConst from './no-unnecessary-as-const.ts'
import objectCurlyNewline from './object-curly-newline.ts'
import paddingLineBetweenStatements from './padding-line-between-statements.ts'
import preferNewlineAfterFileHeader from './prefer-newline-after-file-header.ts'
import preferObjectMethodSyntax from './prefer-object-method-syntax.ts'
import preferTypeAnnotation from './prefer-type-annotation.ts'
import requireTopLevelJsdoc from './require-top-level-jsdoc.ts'
import returnObjectMultiline from './return-object-multiline.ts'
import separateTypeExports from './separate-type-exports.ts'

/**
 * Public rules shared by both linters.
 */
export const rules = {
  /**
   * Enforces naming conventions for const declarations.
   */
  'const-naming': constNaming,
  /**
   * Aligns tagged templates whose tags strip common indentation.
   */
  'indent-unindent': indentUnindent,
  /**
   * Combines named exports and removes duplicate specifiers.
   */
  'merge-exports': mergeExports,
  /**
   * Disallows BigInt literals and typeof checks for bigint.
   */
  'no-bigint-syntax': noBigintSyntax,
  /**
   * Reports explicit `void` and `Promise<void>` on function implementations.
   */
  'no-explicit-void-return-type': noExplicitVoidReturnType,
  /**
   * Disallows non-ASCII strings in logic and property names.
   */
  'no-non-ascii-logic': noNonAsciiLogic,
  /**
   * Disallows readonly modifiers in selected TypeScript types and members.
   */
  'no-readonly': noReadonly,
  /**
   * Restricts the names of value bindings by lexical scope.
   */
  'no-restricted-bindings': noRestrictedBindings,
  /**
   * Reports type aliases that resolve to primitive types.
   */
  'no-trivial-type-aliases': noTrivialTypeAliases,
  /**
   * Reports nested and primitive const assertions.
   */
  'no-unnecessary-as-const': noUnnecessaryAsConst,
  /**
   * Controls line breaks inside braces, including named imports and exports.
   */
  'object-curly-newline': objectCurlyNewline,
  /**
   * Requires or disallows blank lines between matching pairs of statements.
   */
  'padding-line-between-statements': paddingLineBetweenStatements,
  /**
   * Separates a tagged file header from the next comment or statement.
   */
  'prefer-newline-after-file-header': preferNewlineAfterFileHeader,
  /**
   * Prefers method syntax for inline functions in object literals.
   */
  'prefer-object-method-syntax': preferObjectMethodSyntax,
  /**
   * Prefers type annotations on object and array declarations.
   */
  'prefer-type-annotation': preferTypeAnnotation,
  /**
   * Requires multiline JSDoc on top-level declarations.
   */
  'require-top-level-jsdoc': requireTopLevelJsdoc,
  /**
   * Splits directly returned objects across lines, one property per line.
   */
  'return-object-multiline': returnObjectMultiline,
  /**
   * Moves inline type exports into separate declarations.
   */
  'separate-type-exports': separateTypeExports,
}
