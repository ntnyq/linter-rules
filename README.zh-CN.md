<p align="center">
  <img src="https://raw.githubusercontent.com/ntnyq/linter-rules/main/docs/public/logo.svg" width="112" height="112" alt="Linter Rules">
</p>

<h1 align="center">@ntnyq/linter-rules</h1>

<p align="center">
  <a href="https://eslint.org/">ESLint</a> 和 <a href="https://oxc.rs/docs/guide/usage/linter.html">Oxlint</a> 共用的 JavaScript 和 TypeScript 规则。
</p>

<p align="center">
  <a href="https://github.com/ntnyq/linter-rules/actions"><img src="https://github.com/ntnyq/linter-rules/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/@ntnyq/linter-rules"><img src="https://img.shields.io/npm/v/@ntnyq/linter-rules.svg" alt="npm 版本"></a>
  <a href="https://www.npmjs.com/package/@ntnyq/linter-rules"><img src="https://img.shields.io/npm/dy/@ntnyq/linter-rules.svg" alt="npm 下载量"></a>
  <a href="https://github.com/ntnyq/linter-rules/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/linter-rules.svg" alt="许可证"></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | 简体中文
</p>

<p align="center">
  <a href="https://linter-rules.ntnyq.dev/guide/">英文文档</a> (<a href="https://github.com/ntnyq/linter-rules/blob/main/docs/guide/index.md">GitHub</a>) ·
  <a href="https://linter-rules.ntnyq.dev/zh/guide/">简体中文文档</a> (<a href="https://github.com/ntnyq/linter-rules/blob/main/docs/zh/guide/index.md">GitHub</a>) ·
  <a href="#规则">规则</a>
</p>

## 安装

使用 Node.js `^22.19.0 || >=24`。检查工具任选其一，支持 ESLint `^10.0.0` 或 Oxlint `^1.94.0`。

在项目中将插件安装为开发依赖。

```shell
pnpm add -D @ntnyq/linter-rules
```

## 配置

以下示例均将插件注册为 `ntnyq`。在两种配置的 `rules` 字段中，都可以使用 `ntnyq/<rule-name>` 启用对应规则。

### ESLint

`eslint.config.mjs`

```js
import plugin from '@ntnyq/linter-rules'

export default [
  {
    plugins: { ntnyq: plugin },
    rules: {
      'ntnyq/return-object-multiline': 'error',
    },
  },
]
```

### Oxlint

`.oxlintrc.json`

```json
{
  "jsPlugins": [
    {
      "name": "ntnyq",
      "specifier": "@ntnyq/linter-rules"
    }
  ],
  "rules": {
    "ntnyq/return-object-multiline": "error"
  }
}
```

## 规则

| 规则                                                                                                         | 行为                                                             |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| [const-naming](https://linter-rules.ntnyq.dev/zh/rules/const-naming)                                         | 默认检查以字面量初始化的顶层常量的命名。                         |
| [indent-unindent](https://linter-rules.ntnyq.dev/zh/rules/indent-unindent)                                   | 统一无插值表达式的标签模板的缩进。                               |
| [no-bigint-syntax](https://linter-rules.ntnyq.dev/zh/rules/no-bigint-syntax)                                 | 禁止使用 BigInt 字面量和针对 `bigint` 的 `typeof` 判断。         |
| [no-explicit-void-return-type](https://linter-rules.ntnyq.dev/zh/rules/no-explicit-void-return-type)         | 检查 TypeScript 函数实现中显式标注的 `void` 和 `Promise<void>`。 |
| [no-non-ascii-logic](https://linter-rules.ntnyq.dev/zh/rules/no-non-ascii-logic)                             | 禁止在逻辑判断和属性名中使用非 ASCII 字符。                      |
| [no-readonly](https://linter-rules.ntnyq.dev/zh/rules/no-readonly)                                           | 限制指定成员和类型中的 `readonly`。                              |
| [no-restricted-bindings](https://linter-rules.ntnyq.dev/zh/rules/no-restricted-bindings)                     | 限制指定作用域中的绑定名称。需要配置 `restrictions`。            |
| [no-trivial-type-aliases](https://linter-rules.ntnyq.dev/zh/rules/no-trivial-type-aliases)                   | 检查最终指向基础类型的类型别名。                                 |
| [no-unnecessary-as-const](https://linter-rules.ntnyq.dev/zh/rules/no-unnecessary-as-const)                   | 检查嵌套的常量断言和基础类型常量上的 `as const`。                |
| [object-curly-newline](https://linter-rules.ntnyq.dev/zh/rules/object-curly-newline)                         | 要求花括号两侧的换行保持一致，也可按语法节点指定条件。           |
| [padding-line-between-statements](https://linter-rules.ntnyq.dev/zh/rules/padding-line-between-statements)   | 按相邻语句的类型控制空行。需要配置至少一组匹配条件。             |
| [prefer-newline-after-file-header](https://linter-rules.ntnyq.dev/zh/rules/prefer-newline-after-file-header) | 在含指定标签的文件头和首条语句之间保留空行。                     |
| [prefer-object-method-syntax](https://linter-rules.ntnyq.dev/zh/rules/prefer-object-method-syntax)           | 要求在对象字面量中使用方法简写。                                 |
| [prefer-type-annotation](https://linter-rules.ntnyq.dev/zh/rules/prefer-type-annotation)                     | 变量声明优先使用类型注解替代 `satisfies`。                       |
| [require-top-level-jsdoc](https://linter-rules.ntnyq.dev/zh/rules/require-top-level-jsdoc)                   | 要求导出和未导出的顶层声明使用多行 JSDoc。                       |
| [return-object-multiline](https://linter-rules.ntnyq.dev/zh/rules/return-object-multiline)                   | 要求直接返回的对象中每个属性独占一行。                           |

## 许可证

[MIT](./LICENSE) 许可证 © 2026 至今 [ntnyq](https://github.com/ntnyq)
