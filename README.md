<p align="center">
  <img src="https://raw.githubusercontent.com/ntnyq/linter-rules/main/docs/public/logo.svg" width="112" height="112" alt="Linter Rules">
</p>

<h1 align="center">@ntnyq/linter-rules</h1>

<p align="center">
  Shared JavaScript and TypeScript rules for <a href="https://eslint.org/">ESLint</a> and <a href="https://oxc.rs/docs/guide/usage/linter.html">Oxlint</a>.
</p>

<p align="center">
  <a href="https://github.com/ntnyq/linter-rules/actions"><img src="https://github.com/ntnyq/linter-rules/workflows/CI/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/@ntnyq/linter-rules"><img src="https://img.shields.io/npm/v/@ntnyq/linter-rules.svg" alt="NPM VERSION"></a>
  <a href="https://www.npmjs.com/package/@ntnyq/linter-rules"><img src="https://img.shields.io/npm/dy/@ntnyq/linter-rules.svg" alt="NPM DOWNLOADS"></a>
  <a href="https://github.com/ntnyq/linter-rules/blob/main/LICENSE"><img src="https://img.shields.io/github/license/ntnyq/linter-rules.svg" alt="LICENSE"></a>
</p>

<p align="center">
  English | <a href="./README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://linter-rules.ntnyq.dev/guide/">Documentation</a> (<a href="https://github.com/ntnyq/linter-rules/blob/main/docs/guide/index.md">GitHub</a>) ·
  <a href="https://linter-rules.ntnyq.dev/zh/guide/">简体中文文档</a> (<a href="https://github.com/ntnyq/linter-rules/blob/main/docs/zh/guide/index.md">GitHub</a>) ·
  <a href="#rules">Rules</a>
</p>

## Installation

Use Node.js `^22.19.0 || >=24` with either ESLint `^10.0.0` or Oxlint `^1.94.0`. Only one linter is required.

Install the plugin as a development dependency in your ESLint or Oxlint project.

```shell
pnpm add -D @ntnyq/linter-rules
```

## Configuration

Both examples register the plugin as `ntnyq`. Enable a rule under `rules` using the same `ntnyq/<rule-name>` key in either configuration.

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

## Rules

| Rule                                                                                                      | Behavior                                                      |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [const-naming](https://linter-rules.ntnyq.dev/rules/const-naming)                                         | Enforce const naming by scope and initializer.                |
| [indent-unindent](https://linter-rules.ntnyq.dev/rules/indent-unindent)                                   | Indent configured tagged templates.                           |
| [merge-exports](https://linter-rules.ntnyq.dev/rules/merge-exports)                                       | Merge named exports and deduplicate star exports.             |
| [no-bigint-syntax](https://linter-rules.ntnyq.dev/rules/no-bigint-syntax)                                 | Disallow BigInt literals and `typeof` checks for bigint.      |
| [no-explicit-void-return-type](https://linter-rules.ntnyq.dev/rules/no-explicit-void-return-type)         | Check `void` and `Promise<void>` on function implementations. |
| [no-non-ascii-logic](https://linter-rules.ntnyq.dev/rules/no-non-ascii-logic)                             | Disallow non-ASCII strings in logic and property names.       |
| [no-readonly](https://linter-rules.ntnyq.dev/rules/no-readonly)                                           | Disallow `readonly` on selected members and types.            |
| [no-restricted-bindings](https://linter-rules.ntnyq.dev/rules/no-restricted-bindings)                     | Restrict binding names in JavaScript and TypeScript scopes.   |
| [no-trivial-type-aliases](https://linter-rules.ntnyq.dev/rules/no-trivial-type-aliases)                   | Report aliases that resolve to primitive types.               |
| [no-unnecessary-as-const](https://linter-rules.ntnyq.dev/rules/no-unnecessary-as-const)                   | Check nested and primitive `as const` assertions.             |
| [object-curly-newline](https://linter-rules.ntnyq.dev/rules/object-curly-newline)                         | Control line breaks inside braces.                            |
| [padding-line-between-statements](https://linter-rules.ntnyq.dev/rules/padding-line-between-statements)   | Require or disallow blank lines between statements.           |
| [prefer-newline-after-file-header](https://linter-rules.ntnyq.dev/rules/prefer-newline-after-file-header) | Separate file headers from the first statement.               |
| [prefer-object-method-syntax](https://linter-rules.ntnyq.dev/rules/prefer-object-method-syntax)           | Prefer method syntax for inline functions in object literals. |
| [prefer-type-annotation](https://linter-rules.ntnyq.dev/rules/prefer-type-annotation)                     | Prefer type annotations over `satisfies` on variables.        |
| [require-top-level-jsdoc](https://linter-rules.ntnyq.dev/rules/require-top-level-jsdoc)                   | Require multiline JSDoc on top-level declarations.            |
| [return-object-multiline](https://linter-rules.ntnyq.dev/rules/return-object-multiline)                   | Split directly returned objects across lines.                 |
| [separate-type-exports](https://linter-rules.ntnyq.dev/rules/separate-type-exports)                       | Require separate `export type` declarations.                  |

## License

[MIT](./LICENSE) License © 2026-PRESENT [ntnyq](https://github.com/ntnyq)
