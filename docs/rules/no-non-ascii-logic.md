---
description: Disallow non-ASCII strings in comparisons, method arguments and property names while allowing localized display text.
---

# ntnyq/no-non-ascii-logic

Use a stable identifier for logic and keep the translated label for display. Changing a label then leaves comparisons and property lookups intact.

## Configuration {#configuration}

```json
{
  "ntnyq/no-non-ascii-logic": "error"
}
```

## Manual fix {#fix}

Check API contracts and stored data before renaming keys or changing values. The rule has no automatic fix.

```diff
-const option = { label: '已完成', value: '已完成' }
-const done = option.value === '已完成'
-const visible = { 二维码: true }
-const showCode = visible?.二维码
+const option = { label: '已完成', value: 'completed' }
+const done = option.value === 'completed'
+const visible = { qrCode: true }
+const showCode = visible?.qrCode
```

## Options {#options}

| Option              | Default | Checks                                                                                          |
| ------------------- | ------- | ----------------------------------------------------------------------------------------------- |
| `comparisons`       | `true`  | Both operands of `==`, `!=`, `===`, `!==`, `<`, `<=`, `>`, `>=` and each `case` expression      |
| `stringMethods`     | `true`  | First argument of `includes`, `startsWith` and `endsWith`                                       |
| `propertyKeys`      | `true`  | Object literal keys and destructured property names                                             |
| `propertyAccess`    | `true`  | Dot and bracket access, including optional chains                                               |
| `propertyChecks`    | `true`  | Left operand of `in` and the key in `Object.hasOwn`, `hasOwnProperty` and `hasOwnProperty.call` |
| `typeProperties`    | `true`  | Property and method names in TypeScript interfaces and object types                             |
| `collectionMethods` | `false` | First argument of `get`, `set`, `has`, `delete` and `add`                                       |
| `allow`             | `[]`    | Exact, case-sensitive strings to skip across all checks                                         |

The rule matches method names without checking receiver types. For example, `includes` also matches arrays. Collection checks default to off because unrelated APIs often have methods such as `get`.

To check collection keys and allow the exact external key `模板`, use the following configuration. The rule still reports `模板名称`. For translation dictionaries, disable this rule in an Oxlint `overrides` entry matching the dictionary files.

```json
{
  "ntnyq/no-non-ascii-logic": [
    "error",
    { "collectionMethods": true, "allow": ["模板"] }
  ]
}
```

## Scope {#scope}

The rule skips `Object.hasOwn` when a local binding shadows the global `Object`. For `Object.hasOwn` and `hasOwnProperty.call`, a spread in the first argument makes the position of the key uncertain, so the rule skips that check.

A single character outside ASCII triggers a report, including in `'status_完成'`, `'café'` and `'🚀'`. The rule reads decoded string literals and templates without interpolation, so `'\u4e2d'` and `'中'` match the same value. It also reads unquoted property names.

The rule skips comments, regular expressions and interpolated templates. It does not follow variable references. These examples are valid with the default settings.

```ts
const SHARE_PREFIX = '耳畔样式集'
const shared = code.startsWith(SHARE_PREFIX)
const title = labels[key]
throw new Error('模板不存在')
```

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-non-ascii-logic.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-non-ascii-logic.test.ts)
