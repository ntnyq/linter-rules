---
description: 安装 @ntnyq/linter-rules，将插件注册到 ESLint 或 Oxlint，并用 JavaScript 文件验证自动修复。
---

# 快速开始 {#getting-started}

`@ntnyq/linter-rules` 为 ESLint 和 Oxlint 提供同一组规则。请根据项目使用的检查工具选择配置，并逐条启用规则。

## 安装 {#install}

需要 Node.js `^22.19.0 || >=24`。项目可选用 ESLint `^10.0.0` 或 Oxlint `^1.94.0`，只需安装其中一种。

在项目中将插件安装为开发依赖。

```sh
pnpm add -D @ntnyq/linter-rules
```

如果项目尚未安装检查工具，可以选择仓库测试使用的版本。

::: code-group

```sh [ESLint]
pnpm add -D eslint@10
```

```sh [Oxlint]
pnpm add -D oxlint@1.100.0
```

:::

## 注册插件 {#configure}

将以下配置合并到项目根目录中的对应文件。两个示例都启用了 [return-object-multiline](/zh/rules/return-object-multiline)。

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

## 验证自动修复 {#verify}

将以下代码保存为 `example.js`。

```js
export const user = (id, name) => ({ id, name })
```

先运行检查，查看报告的位置，再加上 `--fix` 应用修复。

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

规则在两个属性和右花括号前插入换行符。缩进交给格式化工具处理。

```diff
-export const user = (id, name) => ({ id, name })
+export const user = (id, name) => ({
+id,
+name
+})
```

接下来可以[配置 TypeScript](/zh/guide/configuration#typescript)，或[选择其他规则](/zh/rules/)。
