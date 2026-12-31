---
description: 在 ESLint 和 Oxlint 中共用规则配置，解析 TypeScript，并组合对象换行规则。
---

# 配置与规则组合 {#configuration}

## 规则配置 {#rules}

默认导出和具名导出 `plugin` 指向同一个对象。ESLint 通过 `plugins` 接收插件对象，Oxlint 通过 `jsPlugins` 的 `specifier` 加载包。两边使用[相同的注册名](/zh/guide/#configure)后，可以共用整个 `rules` 对象。

各规则页给出的 JSON 片段都放在 `rules` 中。字符串表示错误级别。数组的第一项表示错误级别，后续各项为规则选项。

```json
{
  "ntnyq/prefer-newline-after-file-header": "warn",
  "ntnyq/no-restricted-bindings": [
    "error",
    { "restrictions": [{ "names": ["data"], "scope": "top-level" }] }
  ]
}
```

这份配置会在文件头后缺少空行时发出警告，并禁止在模块顶层声明 `const data = ...`。函数参数仍可使用 `data`。

## TypeScript {#typescript}

Oxlint 可以直接解析 `.ts` 文件。如果现有 ESLint 配置尚未提供 TypeScript 解析器，请先安装依赖。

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

现有规则无需类型信息。例如，[no-explicit-void-return-type](/zh/rules/no-explicit-void-return-type) 通过函数签名中的类型注解和函数体的控制流判断能否自动修复。

## BigInt {#bigint}

要在 JavaScript 和 TypeScript 中限制 BigInt，建议将 [no-bigint-syntax](/zh/rules/no-bigint-syntax#related-rules) 与另外两条规则配合使用。`no-restricted-globals` 限制运行时 API，`no-restricted-types` 限制类型注解。规则页提供了 ESLint 和 Oxlint 的组合配置。

## 对象换行 {#objects}

需要让直接返回的对象逐个属性换行时，使用 [return-object-multiline](/zh/rules/return-object-multiline)。需要检查花括号内侧的换行时，使用 [object-curly-newline](/zh/rules/object-curly-newline)，它也可以检查函数实参和变量初始值。

```json
{
  "ntnyq/return-object-multiline": "error",
  "ntnyq/object-curly-newline": [
    "error",
    { "ObjectExpression": { "minProperties": 3, "consistent": true } }
  ]
}
```

这组配置允许将 `send({ id, name })` 写在一行，但会展开 `return { id, name }`。属性达到三个时，花括号内侧必须换行。设置 `consistent: true` 后，属性较少的返回对象也可以保留多行格式。

## 从 eslint-plugin-ntnyq 迁移 {#migration}

[已迁移的规则](/zh/rules/)沿用原规则 ID 和选项。两个插件并用时，请分别注册不同的名称，每项检查只启用一次。ESLint 使用 `vue-eslint-parser` 时，[no-restricted-bindings](/zh/rules/no-restricted-bindings) 可区分 `<script>` 和 `<script setup>`。在 Oxlint 中检查 Vue 脚本时，请省略 `regions`，或在同一条限制中同时指定 `"vue-script"` 和 `"vue-script-setup"`。
