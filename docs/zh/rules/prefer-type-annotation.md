---
description: 对象和数组字面量用于初始化变量时，优先使用类型注解。
---

# ntnyq/prefer-type-annotation

如果希望变量使用指定的类型，可以在变量名后添加类型注解。规则检查未标注类型的 `const` 和 `let` 变量，要求初始化表达式直接对对象或数组字面量使用 `satisfies` 时改用类型注解。规则跳过解构声明、`var`、函数调用、返回表达式和嵌套的 `satisfies`。

## 配置 {#configuration}

```json
{ "ntnyq/prefer-type-annotation": "warn" }
```

| 选项             | 默认值 | 行为                                                                                                                           |
| ---------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `allowAsConst`   | `true` | 允许使用 `as const satisfies T` 保留字面量类型。                                                                               |
| `allowExported`  | `true` | 跳过直接导出、通过导出列表导出（含重命名）、`export default name` 和 `export = name` 导出的变量。                              |
| `allowTypeQuery` | `true` | 跳过类型查询引用的变量，例如 `keyof typeof routes` 或 `typeof routes.home` 中的 `routes`。运行时的 `typeof` 判断不在此范围内。 |
| `allowTypes`     | `[]`   | 按类型引用的完整名称匹配，忽略泛型实参。例如，`["Record", "API.Options"]` 允许 `Record<string, Handler>` 和 `API.Options<T>`。 |

## 修复建议 {#fix}

```diff
-const options = { enabled: true } satisfies Options
+const options: Options = { enabled: true }
-let users = [] satisfies User[]
+let users: User[] = []
```

类型注解可能扩大变量的类型范围。例如，给 `routes` 的初始值 `{ home: '/' }` 标注 `Record<string, string>` 后，`keyof typeof routes` 就会从 `'home'` 变为 `string`。请在应用建议前检查相关代码。设置 `allowAsConst: false` 后，建议会保留原有的 `as const`。如果修改会移动或删除 `satisfies` 部分的注释，或影响 TypeScript 错误指令，规则只报告问题。`--fix` 不会应用这些建议。

如果修改可能使下一条语句成为初始化表达式的一部分，规则只报告问题。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/prefer-type-annotation.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/prefer-type-annotation.test.ts)
