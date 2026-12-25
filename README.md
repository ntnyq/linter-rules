# @ntnyq/linter-rules

[![CI](https://github.com/ntnyq/linter-rules/workflows/CI/badge.svg)](https://github.com/ntnyq/linter-rules/actions)
[![NPM VERSION](https://img.shields.io/npm/v/@ntnyq/linter-rules.svg)](https://www.npmjs.com/package/@ntnyq/linter-rules)
[![NPM DOWNLOADS](https://img.shields.io/npm/dy/@ntnyq/linter-rules.svg)](https://www.npmjs.com/package/@ntnyq/linter-rules)
[![LICENSE](https://img.shields.io/github/license/ntnyq/linter-rules.svg)](https://github.com/ntnyq/linter-rules/blob/main/LICENSE)

Shared JavaScript and TypeScript rules for [ESLint](https://eslint.org/) and [Oxlint](https://oxc.rs/docs/guide/usage/linter.html).

[Documentation](https://github.com/ntnyq/linter-rules/blob/main/docs/guide/index.md) · [简体中文文档](https://github.com/ntnyq/linter-rules/blob/main/docs/zh/guide/index.md) · [Rules](#rules)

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
