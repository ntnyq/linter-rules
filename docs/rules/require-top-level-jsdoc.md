---
description: Require multiline JSDoc on top-level declarations, including declarations that are never exported.
---

# ntnyq/require-top-level-jsdoc

Require a multiline JSDoc comment for each top-level variable, function, class, interface, type alias, enum, namespace or ambient declaration. The rule checks both exported and non-exported declarations. A variable declaration with multiple bindings needs one comment.

## Configuration {#configuration}

```json
{ "ntnyq/require-top-level-jsdoc": "error" }
```

The rule takes no options. Select files in your ESLint or Oxlint configuration.

## Automatic fix {#fix}

```diff
-/** Request timeout in milliseconds. */ export const timeout = 5000
+/**
+ * Request timeout in milliseconds.
+ */
+export const timeout = 5000
```

`--fix` expands a single-line JSDoc comment and moves any code that follows it on the same line to the next line. It preserves indentation and line endings. If the comment is missing, supply the description yourself. The rule also skips fixes next to TypeScript directives such as `@ts-expect-error` and `@ts-ignore`.

## Declaration scope {#scope}

An inline default export of an object literal, function, arrow function or class needs documentation, even inside a type assertion or a `satisfies` expression. A default export that references an existing binding needs no additional comment.

```ts
/**
 * Default request settings.
 */
const settings = { timeout: 5000 }

export default settings
```

The rule skips imports, re-exports, nested declarations and members. It looks for the closest JSDoc attached to the declaration, including comments before decorators and export keywords. A trailing comment on the previous statement, a file header such as `@file`, or a standalone license notice does not document the declaration.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/require-top-level-jsdoc.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/require-top-level-jsdoc.test.ts)
