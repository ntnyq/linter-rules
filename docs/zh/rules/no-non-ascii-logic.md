---
description: 禁止在比较、特定方法参数和属性名中直接使用非 ASCII 字符，允许多语言展示文案。
---

# ntnyq/no-non-ascii-logic

在逻辑判断中使用稳定的标识符，将翻译文案用于展示。这样，修改文案时无需同步修改比较条件和属性访问表达式。

## 配置 {#configuration}

```json
{
  "ntnyq/no-non-ascii-logic": "error"
}
```

## 手动修改 {#fix}

更改属性名或取值前，请先核对接口协议和已存储的数据。规则不提供自动修复。

```diff
-const option = { label: '已完成', value: '已完成' }
-const done = option.value === '已完成'
-const visible = { 二维码: true }
-const showCode = visible?.二维码
+const option = { label: '已完成', value: 'completed' }
+const done = option.value === 'completed'
+const visible = { qrCode: true }
+const showCode = visible?.qrCode
```

## 选项 {#options}

| 选项                | 默认值  | 检查范围                                                                                      |
| ------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `comparisons`       | `true`  | `==`、`!=`、`===`、`!==`、`<`、`<=`、`>`、`>=` 两侧的操作数和各个 `case` 表达式               |
| `stringMethods`     | `true`  | `includes`、`startsWith`、`endsWith` 的第一个参数                                             |
| `propertyKeys`      | `true`  | 对象字面量的键和解构属性名                                                                    |
| `propertyAccess`    | `true`  | 点语法和方括号访问，包括可选链                                                                |
| `propertyChecks`    | `true`  | `in` 的左操作数，以及 `Object.hasOwn`、`hasOwnProperty`、`hasOwnProperty.call` 中传入的属性名 |
| `typeProperties`    | `true`  | TypeScript 接口和对象类型中的属性名和方法名                                                   |
| `collectionMethods` | `false` | `get`、`set`、`has`、`delete`、`add` 的第一个参数                                             |
| `allow`             | `[]`    | 所有检查均跳过的完整字符串，区分大小写                                                        |

规则按方法名匹配，不分析调用对象的类型。例如，数组的 `includes` 也会触发检查。由于其他 API 经常包含 `get` 等同名方法，集合方法检查默认关闭。

以下配置启用集合方法检查，并允许外部协议使用的键名 `模板`。规则仍会报告 `模板名称`。对于国际化字典，可在 Oxlint 的 `overrides` 中匹配字典文件并单独关闭规则。

```json
{
  "ntnyq/no-non-ascii-logic": [
    "error",
    { "collectionMethods": true, "allow": ["模板"] }
  ]
}
```

## 检查边界 {#scope}

当局部绑定遮蔽全局 `Object` 时，规则跳过对应的 `Object.hasOwn` 调用。如果 `Object.hasOwn` 或 `hasOwnProperty.call` 的第一个参数使用展开语法，规则会跳过这次属性名检查，因为无法确定属性名所在的参数位置。

只要包含一个非 ASCII 字符就会触发报告，例如 `'status_完成'`、`'café'` 和 `'🚀'`。规则读取字符串字面量和无插值模板字符串解析后的值，因此 `'\u4e2d'` 与 `'中'` 匹配相同的值。规则也检查不带引号的属性名。

规则跳过注释、正则表达式和含插值的模板字符串，不追踪变量引用。以下写法符合默认配置。

```ts
const SHARE_PREFIX = '耳畔样式集'
const shared = code.startsWith(SHARE_PREFIX)
const title = labels[key]
throw new Error('模板不存在')
```

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-non-ascii-logic.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-non-ascii-logic.test.ts)
