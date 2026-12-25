---
description: 按语法节点控制花括号内侧的换行。
---

# ntnyq/object-curly-newline

检查左花括号 `{` 后和右花括号 `}` 前的换行。选项和消息 ID 沿用 [Stylistic 的 object-curly-newline](https://eslint.style/rules/object-curly-newline)。

## 配置 {#configuration}

```json
{ "ntnyq/object-curly-newline": "error" }
```

默认要求两侧的换行方式一致。以下两种写法都符合要求。

```js
createEditorCore({ markdown: '# 草稿' })
createEditorCore({
  markdown: '# 草稿',
})
```

`"always"` 要求两侧换行，空对象也适用。`"never"` 禁止两侧换行。还可使用选项对象指定条件。

- `minProperties` 指定成员数量的下限。达到该数量时，两侧都要换行。
- `multiline: true` 要求在成员或成员注释跨行时，两侧都换行。
- `consistent: true` 允许在上述条件都未触发时任选一种一致的写法。显式传入选项对象时，`consistent` 默认为 `false`，此时条件都未触发就禁止两侧换行。

单一设置适用于所有支持的语法节点。也可分别设置 `ObjectExpression`、`ObjectPattern`、`ImportDeclaration`、`ExportDeclaration`、`TSTypeLiteral`、`TSInterfaceBody` 和 `TSEnumBody`。省略的节点类型保留默认行为。导入和导出只统计具名成员。

以下配置要求所有非空对象字面量换行，包括用作函数实参和变量初始值的对象。

```json
{
  "ntnyq/object-curly-newline": [
    "error",
    { "ObjectExpression": { "minProperties": 1 } }
  ]
}
```

## 自动修复 {#fix}

使用上面的配置后，第一处调用会变为以下形式。

```diff
-createEditorCore({ markdown: '# 草稿' })
+createEditorCore({
+markdown: '# 草稿'
+})
```

修复保留文件的换行符和属性之间的空白字符。如果花括号和相邻标记之间有注释，规则会报告问题并保留该侧的原始内容。修复后可以使用格式化工具调整缩进。另见[对象换行规则的组合](/zh/guide/configuration#objects)。

如果在花括号处插入或删除换行会影响 `@ts-expect-error` 或 `@ts-ignore` 的作用范围，规则会保留该侧的原始内容。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/object-curly-newline.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/object-curly-newline.test.ts)
