---
description: 要求所有顶层声明使用多行 JSDoc，包括未导出的声明。
---

# ntnyq/require-top-level-jsdoc

要求顶层变量、函数、类、接口、类型别名、枚举、命名空间和环境声明使用多行 JSDoc。规则同时检查已导出和未导出的声明。一条变量声明包含多个绑定时，只需一段注释。

## 配置 {#configuration}

```json
{ "ntnyq/require-top-level-jsdoc": "error" }
```

规则没有选项。可在 ESLint 或 Oxlint 配置中指定检查的文件。

## 自动修复 {#fix}

```diff
-/** 请求超时时间，单位为毫秒。 */ export const timeout = 5000
+/**
+ * 请求超时时间，单位为毫秒。
+ */
+export const timeout = 5000
```

`--fix` 将单行 JSDoc 展开为多行，把同一行中紧随注释的代码移到下一行，并保留原有缩进和换行符。缺少 JSDoc 时，需要手动补充说明。注释与 `@ts-expect-error`、`@ts-ignore` 等 TypeScript 指令相邻时，规则仅报告问题。

## 检查范围 {#scope}

直接默认导出对象字面量、函数、箭头函数或类时，需要添加注释。类型断言和 `satisfies` 表达式不影响检查。默认导出已有标识符时，只需为原声明添加注释。

```ts
/**
 * 默认请求配置。
 */
const settings = { timeout: 5000 }

export default settings
```

规则跳过导入、重新导出、嵌套声明和成员。检查时取与声明关联且距离最近的 JSDoc，包括装饰器和导出关键字之前的注释。上一条语句的行尾注释、带有 `@file` 等标签的文件头和单独的许可声明均不计入声明文档。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/require-top-level-jsdoc.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/require-top-level-jsdoc.test.ts)
