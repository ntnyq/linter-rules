---
description: 要求直接返回的对象逐个属性换行，右花括号单独占一行。
---

# ntnyq/return-object-multiline

在直接返回的对象中，每个属性和右花括号都要另起一行。规则检查 `return` 语句和直接返回对象的箭头函数，也能识别 TypeScript 类型断言和 `satisfies` 包裹的对象。

## 配置 {#configuration}

```json
{ "ntnyq/return-object-multiline": "error" }
```

这条规则没有选项。没有注释的空对象、作为属性值的嵌套对象、作为参数传给其他函数的对象都不在检查范围内。

## 自动修复 {#fix}

```diff
-const create = () => ({ id, ...defaults } as const)
+const create = () => ({
+id,
+...defaults
+} as const)
```

规则保留逗号、注释和文件中的换行符。修复后可以用格式化工具调整缩进。若还需要检查变量初始值或函数实参，请参阅 [object-curly-newline](/zh/rules/object-curly-newline)。

如果换行会使代码超出 `@ts-expect-error` 或 `@ts-ignore` 的作用范围，规则只报告问题，跳过自动修复。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/return-object-multiline.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/return-object-multiline.test.ts)
