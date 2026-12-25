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
  <a href="https://github.com/ntnyq/linter-rules/blob/main/docs/guide/index.md">Documentation</a> ·
  <a href="https://github.com/ntnyq/linter-rules/blob/main/docs/zh/guide/index.md">简体中文文档</a> ·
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

| Rule                                                                                                                               | Behavior                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [const-naming](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/const-naming.md)                                         | Enforce const naming by scope and initializer.                |
| [indent-unindent](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/indent-unindent.md)                                   | Indent configured tagged templates.                           |
| [no-bigint-syntax](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/no-bigint-syntax.md)                                 | Disallow BigInt literals and `typeof` checks for bigint.      |
| [no-explicit-void-return-type](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/no-explicit-void-return-type.md)         | Check `void` and `Promise<void>` on function implementations. |
| [no-restricted-bindings](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/no-restricted-bindings.md)                     | Restrict binding names in JavaScript and TypeScript scopes.   |
| [object-curly-newline](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/object-curly-newline.md)                         | Control line breaks inside braces.                            |
| [padding-line-between-statements](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/padding-line-between-statements.md)   | Require or disallow blank lines between statements.           |
| [prefer-newline-after-file-header](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/prefer-newline-after-file-header.md) | Separate file headers from the first statement.               |
| [prefer-object-method-syntax](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/prefer-object-method-syntax.md)           | Prefer method syntax for inline functions in object literals. |
| [require-top-level-jsdoc](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/require-top-level-jsdoc.md)                   | Require multiline JSDoc on top-level declarations.            |
| [return-object-multiline](https://github.com/ntnyq/linter-rules/blob/main/docs/rules/return-object-multiline.md)                   | Split directly returned objects across lines.                 |

## License

[MIT](./LICENSE) License © 2026-PRESENT [ntnyq](https://github.com/ntnyq)
