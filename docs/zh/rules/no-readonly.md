---
description: 限制 TypeScript 成员、数组和元组中的 readonly 修饰符。
---

# ntnyq/no-readonly

规则默认检查接口和对象类型的属性以及索引签名中的 `readonly`。规则跳过构造函数参数属性的修饰符、映射类型的修饰符、`Readonly<T>` 和 `ReadonlyArray<T>`。

## 配置 {#configuration}

```json
{ "ntnyq/no-readonly": "warn" }
```

| 选项               | 默认值  | 行为                                                           |
| ------------------ | ------- | -------------------------------------------------------------- |
| `properties`       | `true`  | 检查接口和对象类型的属性，包括可选属性。                       |
| `indexSignatures`  | `true`  | 检查索引签名，例如 `readonly [key: string]: number`。          |
| `classProperties`  | `false` | 检查类字段，包括抽象字段。                                     |
| `arrays`           | `false` | 检查数组类型，例如 `readonly User[]`。                         |
| `tuples`           | `false` | 检查元组类型，例如 `readonly [number, number]`。               |
| `ignoreParameters` | `true`  | 跳过函数和签名中的参数类型注解。返回类型仍按已启用的选项检查。 |

## 修复建议 {#fix}

```diff
 interface Options {
-  readonly enabled?: boolean
+  enabled?: boolean
 }
-type Counts = { readonly [key: string]: number }
+type Counts = { [key: string]: number }
```

每条建议删除一个修饰符。移除 `readonly` 会允许写入，也可能改变函数接受的参数类型。例如，同时设置 `arrays: true` 和 `ignoreParameters: false` 后，如果将形参类型从 `readonly User[]` 改为 `User[]`，调用方就无法再传入只读数组。请在应用建议前检查调用方。如果 TypeScript 错误指令保护了修饰符所在的行，规则只报告问题。`--fix` 不会应用这些建议。

如果删除修饰符可能让计算属性名成为前一个类字段初始化表达式的一部分，规则只报告问题。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-readonly.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-readonly.test.ts)
