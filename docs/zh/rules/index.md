---
pageClass: rule-index
description: 按用途、默认行为和自动修复方式浏览 ESLint 和 Oxlint 共用的规则。
---

# 规则概览 {#rules}

[注册插件](/zh/guide/#configure)后，将规则页中的配置放入 `rules` 字段。两种检查工具使用相同的选项。表格列出 `--fix` 的修复方式，例外情况和需要人工确认的建议见各规则页。

## 对象与方法 {#objects}

| 规则                                                         | 行为                                                   | 修复方式            |
| ------------------------------------------------------------ | ------------------------------------------------------ | ------------------- |
| [object-curly-newline](./object-curly-newline)               | 要求花括号两侧的换行保持一致，也可按语法节点指定条件。 | 调整换行            |
| [return-object-multiline](./return-object-multiline)         | 要求直接返回的对象中每个属性独占一行。                 | 插入换行            |
| [prefer-object-method-syntax](./prefer-object-method-syntax) | 要求在对象字面量中使用方法简写。                       | 用 `fix: true` 启用 |

两条换行规则的组合示例见[对象换行](/zh/guide/configuration#objects)。

## 命名与类型 {#bindings}

| 规则                                                           | 行为                                                             | 修复方式               |
| -------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------- |
| [const-naming](./const-naming)                                 | 默认检查以字面量初始化的顶层常量的命名。                         | 重命名绑定及其引用     |
| [no-restricted-bindings](./no-restricted-bindings)             | 限制指定作用域中的绑定名称。需要配置 `restrictions`。            | 手动重命名             |
| [no-trivial-type-aliases](./no-trivial-type-aliases)           | 检查最终指向基础类型的类型别名。                                 | 仅报告                 |
| [no-unnecessary-as-const](./no-unnecessary-as-const)           | 检查嵌套的常量断言和基础类型常量上的 `as const`。                | 仅建议                 |
| [no-explicit-void-return-type](./no-explicit-void-return-type) | 检查 TypeScript 函数实现中显式标注的 `void` 和 `Promise<void>`。 | 删除符合条件的类型注解 |
| [no-non-ascii-logic](./no-non-ascii-logic)                     | 禁止在逻辑判断和属性名中使用非 ASCII 字符。                      | 手动修改               |
| [no-readonly](./no-readonly)                                   | 限制指定成员和类型中的 `readonly`。                              | 仅建议                 |
| [prefer-type-annotation](./prefer-type-annotation)             | 变量声明优先使用类型注解替代 `satisfies`。                       | 仅建议                 |
| [no-bigint-syntax](./no-bigint-syntax)                         | 禁止使用 BigInt 字面量和针对 `bigint` 的 `typeof` 判断。         | 手动修改               |
| [separate-type-exports](./separate-type-exports)               | 要求使用独立的 `export type` 声明。                              | 拆分具名导出           |
| [merge-exports](./merge-exports)                               | 合并具名导出，删除重复的星号导出。                               | 合并并去重             |

## 注释与排版 {#spacing}

| 规则                                                                   | 行为                                                 | 修复方式             |
| ---------------------------------------------------------------------- | ---------------------------------------------------- | -------------------- |
| [require-top-level-jsdoc](./require-top-level-jsdoc)                   | 要求导出和未导出的顶层声明使用多行 JSDoc。           | 将单行注释展开为多行 |
| [prefer-newline-after-file-header](./prefer-newline-after-file-header) | 在含指定标签的文件头和首条语句之间保留空行。         | 插入空行             |
| [padding-line-between-statements](./padding-line-between-statements)   | 按相邻语句的类型控制空行。需要配置至少一组匹配条件。 | 增减空行             |
| [indent-unindent](./indent-unindent)                                   | 统一无插值表达式的标签模板的缩进。                   | 调整空白字符         |
