---
description: 在对象字面量中优先使用方法简写，并配置自动转换的条件。
---

# ntnyq/prefer-object-method-syntax

对直接赋给对象字面量属性的函数，优先使用方法简写。规则跳过访问器、已有方法和非计算属性 `__proto__`。

## 配置 {#configuration}

```json
{
  "ntnyq/prefer-object-method-syntax": [
    "error",
    {
      "allowArrowFunctions": "singleLineOnly",
      "allowedPropertyNames": ["render"],
      "avoidQuotes": true,
      "fix": true
    }
  ]
}
```

| 选项                   | 默认值  | 行为                                                             |
| ---------------------- | ------- | ---------------------------------------------------------------- |
| `allowArrowFunctions`  | `false` | `true` 允许所有箭头函数，`"singleLineOnly"` 只允许单行箭头函数。 |
| `allowedPropertyNames` | `[]`    | 跳过名称匹配的静态属性。                                         |
| `avoidQuotes`          | `false` | 跳过字符串字面量属性名，包括用方括号包裹的字符串字面量。         |
| `fix`                  | `false` | 启用符合条件的自动修复。                                         |

规则使用解析后的计算属性名匹配 `allowedPropertyNames`，并在诊断消息中显示该名称。例如，在当前作用域中先声明 `const key = "render"`，上述配置就会跳过 `[key]: function () {}`。如果使用 `let key = "render"`，规则无法确定属性名，诊断消息会显示 `[key]`。自动修复和编辑器建议都会保留原始属性名表达式。

## 自动修复与建议 {#fix}

上面的配置允许单行箭头函数，并将下面的多行箭头函数转换为方法。

```diff
 const api = {
-  close: () => {
+  close() {
     release()
   }
 }
```

关闭自动修复时，符合条件的转换会作为编辑器建议提供。普通函数改为方法后会失去通过 `new` 调用的能力，因此需要手动确认。

如果箭头函数引用外层的 `this`、`arguments`、`super`、`new.target`，或直接调用 `eval`，规则只报告问题。例如，JSX 标签 `<this.Item />` 引用了外层的 `this`，而 `eval!('this.id')` 在 TypeScript 移除非空断言后会直接调用 `eval`。

在非严格模式的脚本中，将声明了 `var arguments` 的箭头函数改为方法，可能使变量的初始值从 `undefined` 变为方法的实参对象。规则会跳过这类转换。名为 `arguments` 的形参、`let` 或 `const` 声明仍会遮蔽方法的实参对象。

具名函数、函数体为单行表达式的箭头函数，以及可能丢失注释或影响 `@ts-ignore`、`@ts-expect-error` 指令的转换也需要手动处理。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/prefer-object-method-syntax.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/prefer-object-method-syntax.test.ts)
