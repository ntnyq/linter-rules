---
description: 检查嵌套的常量断言和基础类型常量上的 as const。
---

# ntnyq/no-unnecessary-as-const

外层 `as const` 会保留对象属性值和数组元素的字面量类型。检查遇到函数调用或函数体时停止。允许单独的元组断言和 `{ kind: "add" as const }` 这样的判别属性。

## 配置 {#configuration}

```json
{ "ntnyq/no-unnecessary-as-const": "warn" }
```

| 选项                 | 默认值  | 行为                                                                     |
| -------------------- | ------- | ------------------------------------------------------------------------ |
| `primitiveConstants` | `false` | 检查直接赋给 `const` 变量的基础类型字面量，例如 `const n = 1 as const`。 |
| `nestedAssertions`   | `true`  | 检查外层常量断言已覆盖的内层断言。                                       |
| `ignoreExported`     | `true`  | 跳过直接导出、单独导出和默认导出的值。                                   |

## 示例 {#fix}

```diff
 const options = {
-  size: 20 as const,
-  modes: ['auto' as const],
+  size: 20,
+  modes: ['auto'],
 } as const
```

每条建议删除一个断言。对于 `const n = 1 as const`，删除断言会让 `let x = n` 的推断类型从 `1` 扩宽为 `number`。应用建议前请检查变量的使用位置。遇到 TypeScript 错误指令保护的行或两个关键字之间的注释时，仅报告问题。`--fix` 不会修改代码。

如果修改可能使下一条语句成为初始化表达式的一部分，规则只报告问题。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-unnecessary-as-const.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-unnecessary-as-const.test.ts)
