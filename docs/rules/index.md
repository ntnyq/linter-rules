---
pageClass: rule-index
description: Browse the shared ESLint and Oxlint rules by purpose, default behavior and automatic fix support.
---

# Rules

[Register the plugin](/guide/#configure) and copy entries from each rule page into `rules`. Both linters use the same options. The **Fix** column describes what `--fix` can do. Each page covers exceptions and any suggestions that need review.

## Objects and methods {#objects}

| Rule                                                         | Behavior                                                                                   | Fix                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------- |
| [object-curly-newline](./object-curly-newline)               | Keep line breaks on both sides of braces consistent, or choose conditions per syntax node. | Line breaks             |
| [return-object-multiline](./return-object-multiline)         | Put each property of a directly returned object on its own line.                           | Line breaks             |
| [prefer-object-method-syntax](./prefer-object-method-syntax) | Prefer methods over inline functions in object literals.                                   | Opt in with `fix: true` |

See [Object layout](/guide/configuration#objects) for compatible settings.

## Names and types {#bindings}

| Rule                                                           | Behavior                                                                             | Fix                            |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------ |
| [const-naming](./const-naming)                                 | Enforce naming conventions for top-level literal constants by default.               | Rename bindings and references |
| [no-restricted-bindings](./no-restricted-bindings)             | Disallow selected names in matching scopes. Supply `restrictions` to start checking. | Manual rename                  |
| [no-trivial-type-aliases](./no-trivial-type-aliases)           | Report aliases that resolve to primitive types.                                      | Report only                    |
| [no-unnecessary-as-const](./no-unnecessary-as-const)           | Check nested and primitive `as const` assertions.                                    | Suggestions only               |
| [no-explicit-void-return-type](./no-explicit-void-return-type) | Check explicit `void` and `Promise<void>` on TypeScript implementations.             | Remove eligible annotations    |
| [no-non-ascii-logic](./no-non-ascii-logic)                     | Disallow non-ASCII strings in logic and property names.                              | Manual                         |
| [no-readonly](./no-readonly)                                   | Disallow `readonly` on selected members and types.                                   | Suggestions only               |
| [prefer-type-annotation](./prefer-type-annotation)             | Prefer type annotations over `satisfies` on variables.                               | Suggestions only               |
| [no-bigint-syntax](./no-bigint-syntax)                         | Disallow BigInt literals and `typeof` checks for bigint.                             | Manual                         |
| [separate-type-exports](./separate-type-exports)               | Require separate `export type` declarations.                                         | Split named exports            |
| [merge-exports](./merge-exports)                               | Merge named exports and remove duplicate star exports.                               | Merge and deduplicate          |

## Comments and layout {#spacing}

| Rule                                                                   | Behavior                                                                               | Fix                       |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------- |
| [require-top-level-jsdoc](./require-top-level-jsdoc)                   | Require multiline JSDoc for exported and non-exported top-level declarations.          | Expand single-line JSDoc  |
| [prefer-newline-after-file-header](./prefer-newline-after-file-header) | Separate a tagged header from the first statement.                                     | Insert a blank line       |
| [padding-line-between-statements](./padding-line-between-statements)   | Set a blank-line policy for selected pairs of statements. Supply at least one pattern. | Add or remove blank lines |
| [indent-unindent](./indent-unindent)                                   | Indent tagged templates without interpolations.                                        | Normalize whitespace      |
