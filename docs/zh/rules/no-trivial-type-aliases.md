---
description: 检查最终指向基础类型的类型别名。
---

# ntnyq/no-trivial-type-aliases

检查非泛型别名，目标类型包括 `string`、`number`、`boolean`、`bigint`、`symbol`、`null`、`undefined`、`void`、`never`、`any`、`unknown`。跳过字面量类型、联合类型、交叉类型和导入的类型。

## 配置 {#configuration}

```json
{ "ntnyq/no-trivial-type-aliases": "warn" }
```

| 选项             | 默认值 | 行为                                                 |
| ---------------- | ------ | ---------------------------------------------------- |
| `primitives`     | `true` | 检查上述关键字类型。关闭后也跳过引用链。             |
| `resolveAliases` | `true` | 按词法作用域追踪同文件中的别名，遇到循环引用时停止。 |
| `ignoreExported` | `true` | 跳过直接导出和单独导出的别名。                       |
| `allowNames`     | `[]`   | 按名称精确匹配，例如 `["UserId"]`。                  |

## 示例 {#fix}

```diff
-type Value = string
-type Input = Value
-function read(text: Input) {
+function read(text: string) {
   return text.trim()
 }
```

其他别名仍可通过已导出或放行的名称解析到基础类型。规则仅报告问题。手动替换别名前，请检查所有引用。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-trivial-type-aliases.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-trivial-type-aliases.test.ts)
