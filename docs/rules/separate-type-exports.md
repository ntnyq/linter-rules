---
description: Move inline TypeScript type exports to separate export type declarations.
---

# ntnyq/separate-type-exports

Use `export type` for types in local named exports and re-exports. The rule reports the first inline `type` in each declaration and moves all inline types together.

## Why {#why}

Oxlint's [`typescript/consistent-type-exports`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/consistent-type-exports.html) uses type information to find missing type markers. For example, if `Options` is an interface, Oxlint can split `export { run, Options } from './api'` when it adds the missing marker.

The default setting `fixMixedExportsWithInlineTypeSpecifier: false` controls how Oxlint fixes that diagnostic. Oxlint 1.100.0 already accepts `export { run, type Options } from './api'`, so `--fix` leaves it unchanged. Enable both rules to catch missing markers and enforce separate declarations for existing markers.

## Configuration {#configuration}

```json
{
  "ntnyq/separate-type-exports": "error"
}
```

This rule has no options and requires no type information. It only checks explicit inline `type` markers.

## Automatic fix {#fix}

```diff
-export {
-  bindMiniGame,
-  createTouchHandlers,
-  type MiniGameTarget,
-} from '@mp-touch/miniprogram'
+export { bindMiniGame, createTouchHandlers } from '@mp-touch/miniprogram'
+export type { MiniGameTarget } from '@mp-touch/miniprogram'
```

The fix keeps aliases and the order within each group. For local exports and re-exports with only inline types, it moves `type` to the declaration and preserves comments and line breaks.

```diff
-export { type Options, type Result as Response } from './api'
+export type { Options, Result as Response } from './api'
```

Import attributes stay on the value declaration when splitting mixed exports. The following cases require manual edits.

- A mixed export contains comments that need to be assigned to the correct declaration.
- An all-type re-export has import attributes such as `with { type: 'json' }` that may be invalid on `export type`.
- A declaration is covered by `@ts-ignore` or `@ts-expect-error`.

::: warning Module side effects
With `verbatimModuleSyntax`, TypeScript emits `export {} from './api'` for `export { type Options } from './api'`. Switching to `export type { Options } from './api'` removes the runtime dependency. Add `import './api'` if the module must still run for its side effects.
:::

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/separate-type-exports.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/separate-type-exports.test.ts)
