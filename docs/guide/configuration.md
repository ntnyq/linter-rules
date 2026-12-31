---
description: Share rule settings across ESLint and Oxlint, parse TypeScript and combine object layout rules.
---

# Configuration

## Rule entries {#rules}

The default export and the named export `plugin` refer to the same object. ESLint receives it in `plugins`. Oxlint loads the package by its `jsPlugins` specifier. Use the [same registration name](/guide/#configure) in both tools to share the entire `rules` object.

Each rule page shows entries for `rules`. A string sets the severity. An array starts with a severity followed by the options for that rule.

```json
{
  "ntnyq/prefer-newline-after-file-header": "warn",
  "ntnyq/no-restricted-bindings": [
    "error",
    { "restrictions": [{ "names": ["data"], "scope": "top-level" }] }
  ]
}
```

This configuration warns about missing space after a file header and rejects `const data = ...` at module scope. A function parameter named `data` is allowed.

## TypeScript {#typescript}

Oxlint parses `.ts` files directly. For ESLint, install a TypeScript parser if your existing config does not provide one.

```sh
pnpm add -D @typescript-eslint/parser@8 typescript@6
```

```js [eslint.config.mjs]
import plugin from '@ntnyq/linter-rules'
import parser from '@typescript-eslint/parser'

export default [
  {
    files: ['**/*.{ts,mts,cts}'],
    languageOptions: { parser },
    plugins: { ntnyq: plugin },
    rules: { 'ntnyq/no-explicit-void-return-type': 'error' },
  },
]
```

The current rules work without type information. For [no-explicit-void-return-type](/rules/no-explicit-void-return-type), the rule inspects the written annotation and the function's control flow.

## BigInt {#bigint}

To restrict BigInt in both JavaScript and TypeScript, combine [no-bigint-syntax](/rules/no-bigint-syntax#related-rules) with `no-restricted-globals` for runtime APIs and `no-restricted-types` for type annotations. The rule page includes configurations for ESLint and Oxlint.

## Object layout {#objects}

Use [return-object-multiline](/rules/return-object-multiline) when each property of a directly returned object needs its own line. Use [object-curly-newline](/rules/object-curly-newline) to check the two brace boundaries, including in function arguments and variable initializers.

```json
{
  "ntnyq/return-object-multiline": "error",
  "ntnyq/object-curly-newline": [
    "error",
    { "ObjectExpression": { "minProperties": 3, "consistent": true } }
  ]
}
```

This combination allows a short inline argument such as `send({ id, name })`, but expands `return { id, name }`. Three or more properties always require line breaks at the braces. Setting `consistent: true` allows the shorter returned object to stay expanded after a fix.

## Migrating from eslint-plugin-ntnyq {#migration}

Keep the same rule IDs and options for [ported rules](/rules/). When both plugins are in use, assign them distinct names and enable each check once. With `vue-eslint-parser`, ESLint can apply [no-restricted-bindings](/rules/no-restricted-bindings) separately to `<script>` and `<script setup>`. To check Vue scripts in Oxlint, omit `regions` or include both `"vue-script"` and `"vue-script-setup"` in the same restriction.
