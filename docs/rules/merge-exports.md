---
description: Merge named exports from the same module and remove duplicate specifiers in ESLint and Oxlint.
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

- If the same public name refers to different bindings of the same kind, the rule reports a conflict and leaves the affected groups unchanged.
- Import attribute clauses must match in spelling. Empty exports, star exports and declarations such as `export const` are skipped.
- The rule skips the fix if it could detach a comment or affect a TypeScript suppression directive.

## Inline types {#inline-types}

The rule preserves inline `type` markers. It groups declarations containing only inline types separately to avoid moving a runtime dependency earlier in the file.

Enable [`separate-type-exports`](./separate-type-exports) alongside this rule to move inline types into `export type` declarations. In Oxlint 1.100.0, a split can create new declarations or overlap a merge. Run `oxlint --fix` again to merge the resulting declarations.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/merge-exports.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/merge-exports.test.ts)
