---
description: Install @ntnyq/linter-rules, register it with ESLint or Oxlint and verify a fix on a JavaScript file.
---

# Getting started

`@ntnyq/linter-rules` exports one plugin for ESLint and Oxlint. Each rule is opt-in. Choose the linter your project already uses.

## Installation {#install}

Use Node.js `^22.19.0 || >=24` with either ESLint `^10.0.0` or Oxlint `^1.94.0`. Only one linter is required.

Install the plugin as a development dependency in your project.

```sh
pnpm add -D @ntnyq/linter-rules
```

If you need a linter, install one of the versions used by the test suite.

::: code-group

```sh [ESLint]
pnpm add -D eslint@10
```

```sh [Oxlint]
pnpm add -D oxlint@1.100.0
```

:::

## Register the plugin {#configure}

Add the following settings to the corresponding file in your project root. Both configurations enable [return-object-multiline](/rules/return-object-multiline).

::: code-group

```js [eslint.config.mjs]
import plugin from '@ntnyq/linter-rules'

export default [
  {
    plugins: { ntnyq: plugin },
    rules: { 'ntnyq/return-object-multiline': 'error' },
  },
]
```

```json [.oxlintrc.json]
{
  "jsPlugins": [{ "name": "ntnyq", "specifier": "@ntnyq/linter-rules" }],
  "rules": { "ntnyq/return-object-multiline": "error" }
}
```

:::

## Verify a fix {#verify}

Save this example as `example.js`.

```js
export const user = (id, name) => ({ id, name })
```

Run the check to see the diagnostic, then apply the fix.

::: code-group

```sh [ESLint]
pnpm exec eslint example.js
pnpm exec eslint example.js --fix
```

```sh [Oxlint]
pnpm exec oxlint example.js
pnpm exec oxlint example.js --fix
```

:::

The rule inserts line breaks before both properties and the closing brace. It leaves indentation to your formatter.

```diff
-export const user = (id, name) => ({ id, name })
+export const user = (id, name) => ({
+id,
+name
+})
```

Next, [configure TypeScript](/guide/configuration#typescript) or [choose more rules](/rules/).
