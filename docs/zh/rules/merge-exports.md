---
description: 在 ESLint 和 Oxlint 中合并同一模块的具名导出，并删除重复的导出项和星号导出。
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

同一作用域内，规则分别检查 `export *` 和 `export type *`。同一模块的星号导出重复时，规则标记该组的每条声明，修复时仅保留第一条。

```diff
-export * from './foo'
-export * from './foo'
+export * from './foo'
```

命名空间导出（`export * as ns` 和 `export type * as ns`）还要求导出名相同。规则分别保留不同别名的声明和无别名的星号导出。

```diff
 export * from './foo'
 export * as ns from './foo'
-export * as ns from './foo'
 export * as other from './foo'
```

- 同类导出中，同一个导出名指向不同绑定时，规则报告冲突，保留涉及冲突的各组声明。
- 仅合并导入属性写法一致的声明。跳过空导出和 `export const` 等直接导出的声明。
- 修复可能改变注释归属或影响 TypeScript 错误抑制指令时，规则只报告问题。

## 禁用指令 {#disable-directives}

规则根据源码中的禁用指令判断 `export` 关键字是否受保护。即使 ESLint 忽略行内配置（`noInlineConfig: true` 或 `allowInlineConfig: false`），受保护的具名导出也不参与合并和去重。其余具名导出每组最多报告一次合并问题。冲突检查仍覆盖所有绑定。

```diff
 // eslint-disable-next-line ntnyq/merge-exports
 export { a } from 'm'
-export { b } from 'm'
-export { c } from 'm'
+export { b, c } from 'm'
```

本规则跳过受保护的声明后，ESLint 可能将上例中的禁用指令标记为未使用。直接运行 `eslint --fix` 时，ESLint 可能删除该指令，后续修复就会合并失去保护的声明。建议使用以下命令排除 `directive` 类型的修复，同时保留禁用指令和警告。

```sh
eslint --fix --fix-type problem,suggestion,layout .
```

该命令应用 `problem`、`suggestion`（包括 `merge-exports`）和 `layout` 三类修复，本次运行会跳过所有指令修复。使用 Node.js API 时，向 `new ESLint()` 传入 `fix: true` 和 `fixTypes: ['problem', 'suggestion', 'layout']`。

如果也希望关闭未使用指令的检查，可将相关文件的 `linterOptions.reportUnusedDisableDirectives` 设为 `'off'`。ESLint 将跳过这些文件中未使用禁用指令的报告和删除。

规则仍会检查每条星号导出是否重复。修复时保留受保护的声明，其他未受保护的重复声明仍可删除。

多组导出交错时，规则分别报告每组问题，通常一次应用所有修改。文件中存在 ESLint 或 Oxlint 禁用指令时，规则按组独立修复，并将每条重复星号导出的删除操作关联到该声明的诊断。修改范围重叠时，可能需要再次运行 `oxlint --fix`。Oxlint 在修复当次可能仍会显示已修复的诊断。再次运行 `oxlint` 即可检查修改后的文件。

## 内联类型 {#inline-types}

本规则保留内联 `type` 标记。仅含内联类型的声明单独分组，避免将运行时依赖的加载顺序提前。

同时启用 [`separate-type-exports`](./separate-type-exports) 可以把内联类型移到独立的 `export type` 声明中。在 Oxlint 1.100.0 中，拆分操作可能产生新声明，也可能与合并操作的修改范围重叠。此时再次执行 `oxlint --fix` 即可合并拆分后的声明。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/merge-exports.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/merge-exports.test.ts)
