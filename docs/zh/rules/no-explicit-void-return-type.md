---
description: 检查 TypeScript 函数实现中显式写出的 void 和 Promise<void> 返回类型。
---

# ntnyq/no-explicit-void-return-type

检查 TypeScript 函数实现上的 `void` 和 `Promise<void>` 返回类型注解。规则跳过声明签名、函数类型和 `void | undefined` 等其他注解。

## 配置 {#configuration}

```json
{ "ntnyq/no-explicit-void-return-type": "error" }
```

这条规则没有选项。ESLint 项目需要[配置 TypeScript 解析器](/zh/guide/configuration#typescript)。

开启 `isolatedDeclarations` 后，TypeScript 要求导出函数显式标注返回类型。若 ESLint 解析器提供的 TypeScript 程序启用了该选项，规则仅给出修改建议。若解析器未提供编译选项，请在需要显式注解的文件中关闭此规则。

## 自动修复与建议 {#fix}

```diff
-function dispose(): void { close() }
+function dispose() { close() }
-async function save(): Promise<void> { await write() }
+async function save() { await write() }
```

自动修复要求函数体为代码块，存在可达的空返回语句或可执行到函数末尾，且没有返回值。同步函数的注解须为 `void`，异步函数须为 `Promise<void>`。生成器函数不参与自动修复。嵌套函数里的返回语句单独计算。

当箭头函数、函数表达式或对象方法无法正常返回时，TypeScript 可能推断出 `never` 或 `Promise<never>`。缺少类型信息时，规则无法确定 `fail()` 等调用能否返回。上述函数包含独立的调用语句、抛出异常的语句或可能无限执行的循环，且没有显式的空 `return` 时，规则仅提供修改建议。以表达式为函数体的箭头函数等可能改变推断结果的情况也需手动确认。

上下文类型也可能影响推断结果。例如，向泛型函数传入回调或使用 `satisfies` 时，删除注解可能使返回类型从 `void` 变为 `undefined`。删除 getter 的注解后，TypeScript 还可能采用对应 setter 的参数类型。这些情况都需要手动确认。

如果箭头函数的参数列表与返回类型注解之间存在换行，自动修复和修改建议都会一并删除中间的空白字符，使 `=>` 与 `)` 位于同一行。如果删除操作会丢失注释或影响 TypeScript 错误抑制指令，规则仅报告问题。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-explicit-void-return-type.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-explicit-void-return-type.test.ts)
