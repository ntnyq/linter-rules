---
description: 按语法节点控制花括号内侧的换行。
---

# ntnyq/object-curly-newline

检查左花括号 `{` 后和右花括号 `}` 前的换行。选项和消息 ID 沿用 [Stylistic 的 object-curly-newline](https://eslint.style/rules/object-curly-newline)。

## 配置 {#configuration}

```json
{ "ntnyq/object-curly-newline": "error" }
```

默认要求所有非空对象字面量在两侧换行，包括单层对象、嵌套对象的每一层和数组中的对象。空对象可以保留 `{}`。其他语法节点默认只要求两侧的换行方式一致。

```js
createEditorCore({
  markdown: '# 草稿',
})
```

`"always"` 要求两侧换行，空对象也适用。`"never"` 禁止两侧换行。还可使用选项对象指定条件。

- `minProperties` 指定成员数量的下限。达到该数量时，两侧都要换行。
- `multiline: true` 要求在成员或成员注释跨行时，两侧都换行。
- `nested: true` 要求嵌套关系中的外层和内层非空对象都换行。属性值中的数组可以连接两层对象，例如 `{ items: [{ id: 1 }] }`。
- `arrayElement: true` 要求直接作为数组元素的非空对象换行，适用于混合数组和多维数组。
- `consistent: true` 允许未命中任何条件的节点保留单行或两侧换行。显式配置条件时，`consistent`、`nested` 和 `arrayElement` 均默认为 `false`，未命中条件时默认禁止两侧换行。

单一设置适用于所有支持的语法节点。也可分别设置 `ObjectExpression`、`ObjectPattern`、`ImportDeclaration`、`ExportDeclaration`、`TSTypeLiteral`、`TSInterfaceBody` 和 `TSEnumBody`。省略的节点类型保留默认行为。导入和导出只统计具名成员。

显式配置 `ObjectExpression` 会替换默认的 `minProperties: 1`。以下配置允许独立的单层对象保持单行，同时要求嵌套对象和数组元素中的对象换行。两个选项仅对对象字面量生效，可分别开启。

```json
{
  "ntnyq/object-curly-newline": [
    "error",
    {
      "ObjectExpression": {
        "nested": true,
        "arrayElement": true,
        "consistent": true
      }
    }
  ]
}
```

先执行 `oxlint --fix`，再使用 Prettier 或 Oxfmt 格式化。保留 `objectWrap: "preserve"`，让格式化工具保留对象换行并处理数组方括号和缩进。

```js
const single = { id: 1 }
const ids = [1, 2, 3]
const list = [
  1,
  {
    id: 2,
  },
  'foo',
  {
    id: 3,
  },
]
```

## 自动修复 {#fix}

上述配置会在混合数组中的对象花括号内侧插入换行。

```diff
-const list = [1, { id: 2 }, 'foo']
+const list = [1, {
+id: 2
+}, 'foo']
```

修复保留文件的换行符和属性之间的空白字符。如果花括号和相邻标记之间有注释，规则会报告问题并保留该侧的原始内容。修复后可以使用格式化工具调整缩进。另见[对象换行规则的组合](/zh/guide/configuration#objects)。

如果在花括号处插入或删除换行会影响 `@ts-expect-error` 或 `@ts-ignore` 的作用范围，规则会保留该侧的原始内容。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/object-curly-newline.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/object-curly-newline.test.ts)
