---
description: 根据词法作用域和初始化表达式检查 const 声明的命名。
---

# ntnyq/const-naming

默认要求以字面量初始化的顶层常量使用 `CONSTANT_CASE`。规则跳过解构声明、环境声明（包括类型声明文件中的声明）和没有初始化表达式的绑定，例如 `for…of` 和 `for…in` 的循环变量。

## 配置 {#configuration}

```json
{
  "ntnyq/const-naming": "error"
}
```

```diff
-const maxCount: number = 10
-const options = { maxCount }
+const MAX_COUNT: number = 10
+const options = { maxCount: MAX_COUNT }
 function exceeds(count: number) {
-  return count > maxCount
+  return count > MAX_COUNT
 }
```

## 选项 {#options}

`fix` 默认为 `true`，设为 `false` 时只报告问题。`conventions` 默认只包含一项 `{ "value": "literal", "format": "CONSTANT_CASE" }`。

自定义列表会替换默认配置。规则按顺序采用第一项同时匹配作用域和初始化值的配置，跳过未匹配的声明。空列表会停用所有检查。每项配置至少需要指定 `format`、`prefix`、`suffix`、`pattern` 中的一项。

| 字段               | 行为                                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `scope`            | 默认为 `top-level`，检查程序顶层作用域。`nested` 检查函数、代码块等嵌套作用域，`all` 检查所有作用域。 |
| `value`            | 初始化表达式的类别，支持单个值或数组，默认为 `all`。                                                  |
| `format`           | 名称主体使用 `camelCase`、`PascalCase`、`snake_case` 或 `CONSTANT_CASE`。                             |
| `prefix`、`suffix` | 要求名称包含指定的固定前缀或后缀。                                                                    |
| `pattern`          | 用带 `u` 标志的 JavaScript 正则表达式检查完整名称。可用 `^` 和 `$` 限定匹配范围。                     |
| `ignorePattern`    | 跳过匹配的名称，停止尝试后续配置。语法与 `pattern` 相同。                                             |

### 初始化表达式 {#values}

规则依据语法分类，分类前会剥离 TypeScript 类型断言、`as const`、`satisfies` 和非空断言。

- `literal` 包含 `string`、`number`、`bigint`、`boolean`、`null` 和 `regexp`。无插值的模板字符串、`-1`、`-1n` 和 `/foo/u` 均属于此类。
- `dynamic` 包含 `array`、`object`、`function`（含箭头函数）和其他表达式，例如标识符、函数调用、`1 + 2`、带插值的模板字符串和 `new RegExp('foo')`。规则不对成员求值。

### 多项配置 {#examples}

以下配置要求所有作用域内的正则字面量常量使用 `RE_` 前缀，且前缀后至少有两个单词。其他顶层常量按初始化表达式的类别使用不同格式。

```json
{
  "ntnyq/const-naming": [
    "error",
    {
      "conventions": [
        {
          "scope": "all",
          "value": "regexp",
          "format": "CONSTANT_CASE",
          "prefix": "RE_",
          "pattern": "^RE_[A-Z]+(_[A-Z]+)+$"
        },
        { "value": "literal", "format": "CONSTANT_CASE" },
        { "value": "dynamic", "format": "camelCase" }
      ]
    }
  ]
}
```

对于正则字面量，`lineBreak`、`reLineBreak` 和 `RE_lineBreak` 均修复为 `RE_LINE_BREAK`。`RE_SPACE` 缺少第二个单词，需要手动重命名。

## 自动修复 {#fix}

规则同步重命名绑定及其引用，包括嵌套函数中的引用。修复时会展开对象属性简写，保留原属性名。直接导出的声明、具名导出列表中的绑定、引用信息不完整、候选名称无效或存在命名冲突时，规则仅报告问题。仅配置 `pattern` 或候选名称不符合 `pattern` 时也需要手动修复。

规则会检查同一轮修复中的命名冲突。Vue 文件和直接调用 `eval` 时可访问的作用域可能存在脚本语法树未记录的引用，因此只报告问题。展开 `{ __proto__ }` 时使用计算属性名，保留对象的自有属性。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/const-naming.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/const-naming.test.ts)
