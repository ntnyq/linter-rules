---
description: Disallow BigInt literals and direct typeof checks for bigint in JavaScript and TypeScript.
---

# ntnyq/no-bigint-syntax

This rule reports BigInt literals in expressions such as `const count = 1n` and in TypeScript literal types such as `type Zero = 0n`.

## Configuration {#configuration}

```json
{
  "ntnyq/no-bigint-syntax": "error"
}
```

With `checkTypeof` set to `true` (the default), the rule also reports two forms of type check.

- Comparisons between a `typeof` expression and the string `'bigint'` in either order, such as `typeof value === 'bigint'` and `'bigint' != typeof value`. Only `==`, `===`, `!=` and `!==` are checked.
- `case 'bigint'` in a `switch (typeof value)` statement.

The rule ignores ordinary strings, concatenation such as `typeof value + 'bigint'` and comparisons such as `kind === 'bigint'`.

If your code needs to detect and reject BigInt inputs, set `checkTypeof` to `false` to allow both forms of type check. The rule still reports BigInt literals.

```json
{
  "ntnyq/no-bigint-syntax": ["error", { "checkTypeof": false }]
}
```

## Manual fix {#fix}

Removing the `n` suffix can lose precision, so the rule provides no automatic fix. For an identifier that only needs to be stored or transmitted, a decimal string preserves every digit.

```diff
-const accountId = 9007199254740993n
+const accountId = '9007199254740993'
```

## Related rules {#related-rules}

To restrict BigInt APIs and type annotations as well, enable these two rules alongside `no-bigint-syntax`.

- [`no-restricted-globals`](https://eslint.org/docs/latest/rules/no-restricted-globals) for calls such as `BigInt(1)` and `new BigInt64Array(1)`. Set `checkGlobalObject` to `true` to cover `globalThis.BigInt(1)`.
- [`@typescript-eslint/no-restricted-types`](https://typescript-eslint.io/rules/no-restricted-types/) in ESLint or [`typescript/no-restricted-types`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-restricted-types) in Oxlint for types such as `bigint` and `BigUint64Array`.

[Register the plugin](/guide/#configure) as `ntnyq` and add the matching entries to `rules`. In ESLint, configure the TypeScript parser and register `@typescript-eslint/eslint-plugin` as `@typescript-eslint`. In Oxlint, enable the built-in `typescript` plugin.

::: code-group

```json [ESLint]
{
  "ntnyq/no-bigint-syntax": "error",
  "no-restricted-globals": [
    "error",
    {
      "globals": ["BigInt", "BigInt64Array", "BigUint64Array"],
      "checkGlobalObject": true
    }
  ],
  "@typescript-eslint/no-restricted-types": [
    "error",
    {
      "types": {
        "bigint": "Use number instead.",
        "BigInt": "Use number instead.",
        "BigInt64Array": true,
        "BigUint64Array": true
      }
    }
  ]
}
```

```json [Oxlint]
{
  "ntnyq/no-bigint-syntax": "error",
  "no-restricted-globals": [
    "error",
    {
      "globals": ["BigInt", "BigInt64Array", "BigUint64Array"],
      "checkGlobalObject": true
    }
  ],
  "typescript/no-restricted-types": [
    "error",
    {
      "types": {
        "bigint": "Use number instead.",
        "BigInt": "Use number instead.",
        "BigInt64Array": true,
        "BigUint64Array": true
      }
    }
  ]
}
```

:::

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-bigint-syntax.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-bigint-syntax.test.ts)
