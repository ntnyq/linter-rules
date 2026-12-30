---
description: 将 TypeScript 具名导出中的内联类型移到独立的 export type 声明中。
---

# ntnyq/separate-type-exports

在本地具名导出和再导出中，使用独立的 `export type` 声明导出类型。规则在每条声明的第一个内联 `type` 处报告一次，修复时一并移动该声明中的所有内联类型。

## 为什么需要这条规则 {#why}

Oxlint 的 [`typescript/consistent-type-exports`](https://oxc.rs/docs/guide/usage/linter/rules/typescript/consistent-type-exports.html) 根据类型信息检查遗漏的类型标记。例如，若 `Options` 是接口，Oxlint 可以在为 `export { run, Options } from './api'` 补充类型标记时拆分声明。

默认配置 `fixMixedExportsWithInlineTypeSpecifier: false` 只控制触发诊断后的修复方式。对于已标注类型的 `export { run, type Options } from './api'`，Oxlint 1.100.0 会直接通过检查，执行 `--fix` 也会保留原写法。两条规则可以同时启用，由内置规则检查遗漏的类型标记，由本规则拆分已有的内联类型导出。

## 配置 {#configuration}

```json
{
  "ntnyq/separate-type-exports": "error"
}
```

本规则没有配置项，只检查显式的内联 `type` 标记，无需类型信息。

## 自动修复 {#fix}

```diff
-export {
-  bindMiniGame,
-  createTouchHandlers,
-  type MiniGameTarget,
-} from '@mp-touch/miniprogram'
+export { bindMiniGame, createTouchHandlers } from '@mp-touch/miniprogram'
+export type { MiniGameTarget } from '@mp-touch/miniprogram'
```

自动修复保留别名和各组内的原始顺序。若本地导出或再导出只包含内联类型，规则会将 `type` 移到声明开头，保留注释和换行。

```diff
-export { type Options, type Result as Response } from './api'
+export type { Options, Result as Response } from './api'
```

混合导出中的导入属性保留在值导出上。以下情况只报告问题，需要手动修改。

- 混合导出内部有注释，拆分时需要确定注释归属。
- 纯类型再导出带有导入属性，例如 `with { type: 'json' }`。这些属性可能不适用于 `export type`。
- 声明受 `@ts-ignore` 或 `@ts-expect-error` 影响。

::: warning 模块副作用
开启 `verbatimModuleSyntax` 时，TypeScript 会将 `export { type Options } from './api'` 编译为 `export {} from './api'`。改用 `export type { Options } from './api'` 后，运行时将不再通过该声明加载模块。若需要保留模块的副作用，请补充 `import './api'`。
:::

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/separate-type-exports.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/separate-type-exports.test.ts)
