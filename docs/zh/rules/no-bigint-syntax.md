---
description: 禁止在 JavaScript 和 TypeScript 中使用 BigInt 字面量和针对 bigint 的 typeof 判断。
---

# ntnyq/no-bigint-syntax

这条规则检查表达式中的 BigInt 字面量（如 `const count = 1n`），也检查 TypeScript 字面量类型（如 `type Zero = 0n`）。

## 配置 {#configuration}

```json
{
  "ntnyq/no-bigint-syntax": "error"
}
```

`checkTypeof` 默认为 `true`，此时规则还会检查以下两种写法。

- 使用 `==`、`===`、`!=` 或 `!==` 比较 `typeof` 表达式和字符串 `'bigint'`。表达式可以位于任意一侧，例如 `typeof value === 'bigint'` 和 `'bigint' != typeof value`。
- 在 `switch (typeof value)` 中使用 `case 'bigint'`。

规则会跳过普通字符串、`typeof value + 'bigint'` 这样的字符串拼接和 `kind === 'bigint'` 这样的普通比较。

如果需要识别并拒绝 BigInt 输入，可以将 `checkTypeof` 设为 `false`，允许上述两种判断。规则仍会检查 BigInt 字面量。

```json
{
  "ntnyq/no-bigint-syntax": ["error", { "checkTypeof": false }]
}
```

## 手动修改 {#fix}

直接删除后缀 `n` 可能导致精度丢失，因此规则不提供自动修复。对于只需存储或传输的标识符，可以用十进制字符串保留所有数字。

```diff
-const accountId = 9007199254740993n
+const accountId = '9007199254740993'
```

## 规则组合 {#related-rules}

如果项目还需要限制 BigInt 相关的运行时 API 和类型注解，建议同时启用以下规则。

- [`no-restricted-globals`](https://eslint.org/docs/latest/rules/no-restricted-globals) 检查 `BigInt(1)` 和 `new BigInt64Array(1)` 等全局调用。将 `checkGlobalObject` 设为 `true` 后，还会检查 `globalThis.BigInt(1)`。
- ESLint 使用 [`@typescript-eslint/no-restricted-types`](https://typescript-eslint.io/rules/no-restricted-types/)，Oxlint 使用 [`typescript/no-restricted-types`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/no-restricted-types)，限制 `bigint`、`BigUint64Array` 等类型。

将本插件[注册为 `ntnyq`](/zh/guide/#configure) 后，把对应的配置放入 `rules`。使用 ESLint 时，需要配置 TypeScript 解析器，并将 `@typescript-eslint/eslint-plugin` 注册为 `@typescript-eslint`。使用 Oxlint 时，需要启用内置的 `typescript` 插件。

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

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-bigint-syntax.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-bigint-syntax.test.ts)
