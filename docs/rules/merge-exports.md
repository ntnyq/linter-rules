---
description: Merge named exports and remove duplicate specifiers and star exports in ESLint and Oxlint.
---

# ntnyq/merge-exports

Combine named exports from the same module, keeping `export` and `export type` separate. The rule also removes repeated names within a single declaration.

## Why {#why}

Oxlint 1.100.0 can report both problems. [`import/group-exports`](https://oxc.rs/docs/guide/usage/linter/rules/import/group-exports.html) and [`no-duplicate-imports`](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-duplicate-imports.html) with `includeExports: true` flag multiple declarations from the same module. [`import/export`](https://oxc.rs/docs/guide/usage/linter/rules/import/export.html) detects repeated export names, including type names.

In all three cases, running `oxlint --fix` leaves the declarations unchanged. This rule automates both edits when the bindings are unambiguous.

## Configuration {#configuration}

```json
{
  "ntnyq/merge-exports": "error"
}
```

The rule has no options. It compares module specifier values without resolving paths. Local export lists form their own groups within each file or TypeScript module block.

## Automatic fix {#fix}

```diff
-export { foo } from './mod'
-export { foo, bar } from './mod'
-export type { A } from './mod'
-export type { A, B } from './mod'
+export { foo, bar } from './mod'
+export type { A, B } from './mod'
```

The first declaration stays in place. Names retain their first occurrence order. Different aliases remain separate.

```diff
-export { foo, foo, foo as alias } from './mod'
+export { foo, foo as alias } from './mod'
```

Within each scope, the rule checks `export *` and `export type *` separately. When a star export from the same module appears more than once, the rule flags every occurrence and keeps only the first.

```diff
-export * from './foo'
-export * from './foo'
+export * from './foo'
```

For namespace exports (`export * as ns` and `export type * as ns`), the exported name must also match. The rule keeps different aliases and bare star exports separate.

```diff
 export * from './foo'
 export * as ns from './foo'
-export * as ns from './foo'
 export * as other from './foo'
```

- If the same public name refers to different bindings of the same kind, the rule reports a conflict and leaves the affected groups unchanged.
- Import attribute clauses must match in spelling. Empty exports and declarations such as `export const` are skipped.
- The rule skips the fix if it could detach a comment or affect a TypeScript suppression directive.

## Disable directives {#disable-directives}

The rule checks whether a disable directive for this rule covers the `export` keyword. It excludes covered named exports from merging and deduplication, even when ESLint ignores inline configuration (`noInlineConfig: true` or `allowInlineConfig: false`). Each remaining group gets at most one merge diagnostic. All bindings still participate in conflict checks.

```diff
 // eslint-disable-next-line ntnyq/merge-exports
 export { a } from 'm'
-export { b } from 'm'
-export { c } from 'm'
+export { b, c } from 'm'
```

ESLint can flag the directive above as unused because the rule skips the covered declaration. A plain `eslint --fix` can remove the directive and merge the newly uncovered declaration on a later pass. To keep the directive and the warning, exclude `directive` fixes from the command.

```sh
eslint --fix --fix-type problem,suggestion,layout .
```

This applies fixes for problems, suggestions (including `merge-exports`) and layout. It skips all directive fixes for this run. With the Node.js API, pass `fix: true` and `fixTypes: ['problem', 'suggestion', 'layout']` to `new ESLint()`.

Alternatively, set `linterOptions.reportUnusedDisableDirectives` to `'off'` for the affected files. ESLint then skips both reporting and removing unused disable directives in those files.

The rule still checks every star export for duplicates. It keeps covered declarations and can remove other unprotected duplicates.

When groups overlap, the rule reports each group separately and normally applies their edits together. In files with ESLint or Oxlint disable directives, the rule fixes groups independently and attaches each star export removal to its own diagnostic. Overlapping edits may then require another run of `oxlint --fix`. Oxlint may still print diagnostics for exports it just fixed. Run `oxlint` again to check the updated file.

## Inline types {#inline-types}

The rule preserves inline `type` markers. It groups declarations containing only inline types separately to avoid moving a runtime dependency earlier in the file.

Enable [`separate-type-exports`](./separate-type-exports) alongside this rule to move inline types into `export type` declarations. In Oxlint 1.100.0, a split can create new declarations or overlap a merge. Run `oxlint --fix` again to merge the resulting declarations.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/merge-exports.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/merge-exports.test.ts)
