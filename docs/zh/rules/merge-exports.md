---
description: 在 ESLint 和 Oxlint 中合并同一模块的具名导出，并删除重复的导出项。
---

# ntnyq/merge-exports

分别合并来自同一模块的 `export` 和 `export type` 声明，删除单条声明内和多条声明间的重复导出项。

## 为什么需要这条规则 {#why}

Oxlint 1.100.0 提供了两类检查。[`import/group-exports`](https://oxc.rs/docs/guide/usage/linter/rules/import/group-exports.html) 和开启 `includeExports: true` 的 [`no-duplicate-imports`](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-duplicate-imports.html) 可以报告来自同一模块的多条导出声明。[`import/export`](https://oxc.rs/docs/guide/usage/linter/rules/import/export.html) 可以报告重复的导出名称，包括类型名称。

对这三条规则执行 `oxlint --fix` 后，原有声明都会保留。本规则在绑定关系明确时自动合并声明并删除重复项。

## 配置 {#configuration}

```json
{
  "ntnyq/merge-exports": "error"
}
```

本规则没有配置项。规则直接比较模块路径的字符串值，不解析路径别名。本地具名导出按文件、TypeScript 命名空间或模块声明分别合并。

## 自动修复 {#fix}

```diff
-export { foo } from './mod'
-export { foo, bar } from './mod'
-export type { A } from './mod'
-export type { A, B } from './mod'
+export { foo, bar } from './mod'
+export type { A, B } from './mod'
```

合并后的声明保留在第一条声明的位置，导出项按首次出现的顺序排列。同一绑定的不同别名会分别保留。

```diff
-export { foo, foo, foo as alias } from './mod'
+export { foo, foo as alias } from './mod'
```

- 同类导出中，同一个导出名指向不同绑定时，规则报告冲突，保留涉及冲突的各组声明。
- 仅合并导入属性写法一致的声明。跳过空导出、星号导出和 `export const` 等直接导出的声明。
- 修复可能改变注释归属或影响 TypeScript 错误抑制指令时，规则只报告问题。

## 内联类型 {#inline-types}

本规则保留内联 `type` 标记。仅含内联类型的声明单独分组，避免将运行时依赖的加载顺序提前。

同时启用 [`separate-type-exports`](./separate-type-exports) 可以把内联类型移到独立的 `export type` 声明中。在 Oxlint 1.100.0 中，拆分操作可能产生新声明，也可能与合并操作的修改范围重叠。此时再次执行 `oxlint --fix` 即可合并拆分后的声明。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/merge-exports.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/merge-exports.test.ts)
