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

自定义列表会替换默认配置。规则按顺序采用第一项满足全部匹配条件的配置，跳过未匹配的声明。空列表会停用所有检查。每项配置至少需要指定 `format`、`prefix`、`suffix`、`pattern` 中的一项。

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
- `dynamic` 包含 `array`、`object`、`function`（含箭头函数）和其他表达式，例如标识符、函数调用、`1 + 2`、带插值的模板字符串和 `new RegExp('foo')`。`call` 匹配函数调用，`new` 匹配构造表达式，两者均保留在 `dynamic` 中。内置 `RegExp` 未被遮蔽时，`regexp-constructor` 同时匹配 `RegExp(...)` 和 `new RegExp(...)`。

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

### 可选分析 {#analysis}

每项命名约定可以组合以下条件，所有指定条件都满足时才生效。省略这些条件时，规则沿用原有的语法分类。

- `static: true` 匹配由静态数据构成的初始化表达式。规则按作用域解析同文件的 `const` 引用，变量命名错误不影响判断。支持一元、二元、逻辑和条件表达式、模板插值、数组、对象、计算属性名和展开元素。规则还识别未被遮蔽的内置 `RegExp` 和 `Object.freeze`，以及名为 `repeat` 和 `join` 的方法。
- `static: false` 匹配依赖运行时数据的表达式，包括参数、成员读取、对已修改集合的引用及其他函数调用或构造表达式。循环引用等结果未知的表达式本身不匹配这两个布尔值，规则会继续尝试后续配置。
- `mutated` 根据是否检测到写操作匹配，`true` 表示有，`false` 表示无。规则识别嵌套属性赋值、自增、自减、`delete` 以及 `add`、`clear`、`copyWithin`、`delete`、`fill`、`pop`、`push`、`reverse`、`set`、`shift`、`sort`、`splice`、`unshift` 方法调用。写入目标也包括解构赋值中的属性（如 `[cache.x = 1] = values`）和 `for...in`、`for...of` 循环左侧的属性。规则会检查嵌套函数中的直接引用。规则忽略正则对象的 `lastIndex` 写入，不追踪通过别名或函数传参发生的修改。
- `valuePattern` 使用带 `u` 标志的正则表达式匹配字符串内容。规则合并已知的 `+` 拼接结果和模板插值，支持简单的 `join` 和 `repeat` 调用。无法确定完整内容时，分别匹配已知片段。与 `static: true` 组合可排除运行时插值。生成的文本长度上限为 65,536 个 UTF-16 码元。

规则按作用域解析计算属性名中引用的、已在前文声明的局部 `const` 变量。例如，声明 `const METHOD = "pu" + "sh"` 后，规则会将 `cache[METHOD](1)` 识别为写操作。规则也用相同的方式识别 `Object.freeze`、`join`、`repeat` 和正则对象的 `lastIndex` 例外。解析属性名时，规则会跳过 `let` 变量和解构声明的变量，也不会跨越函数声明查找外层常量。

在与 `conventions` 同级的 `analysis` 中配置整个文件的分析方式。

| 字段                 | 行为                                                                              |
| -------------------- | --------------------------------------------------------------------------------- |
| `constantPattern`    | 将匹配该 Unicode 正则表达式的导入名称和未解析名称视为静态输入。优先使用本地定义。 |
| `unresolved`         | 其他导入名称和未解析名称默认为 `unknown`。设为 `dynamic` 时视为运行时输入。       |
| `additionalMutators` | 补充修改接收对象的方法名，例如 `["append", "reset"]`，默认为 `[]`。               |

### esmatch 命名约定 {#esmatch}

先匹配正则表达式和包含分组语法的静态字符串，再检查写操作。空数组的初始化表达式属于静态值，后续调用 `push` 的数组需要优先匹配写操作。示例依赖外部常量的命名方式，因此关闭自动修复。

```json
{
  "ntnyq/const-naming": [
    "error",
    {
      "fix": false,
      "analysis": {
        "unresolved": "dynamic",
        "constantPattern": "^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$"
      },
      "conventions": [
        {
          "scope": "all",
          "value": ["regexp", "regexp-constructor"],
          "static": true,
          "prefix": "RE_",
          "format": "CONSTANT_CASE"
        },
        {
          "scope": "all",
          "static": true,
          "valuePattern": "\\(\\?(?:[:=!]|<[=!])",
          "prefix": "RE_",
          "format": "CONSTANT_CASE"
        },
        { "scope": "all", "mutated": true, "format": "camelCase" },
        { "scope": "all", "static": true, "format": "CONSTANT_CASE" },
        { "scope": "all", "static": false, "format": "camelCase" }
      ]
    }
  ]
}
```

```ts
const RE_FIELDS = new RegExp(FIELDS.join('|'))
const RE_NAVIGATION = '(?!' + SOURCE + ')'
const CAPACITY = MAX_DEPTH * 2
const FILES = ['src/**/*.ts', 'a?.js']
const cache = []
cache['push']('value')
const result = match(input)
```

## 自动修复 {#fix}

规则同步重命名绑定及其引用，包括嵌套函数中的引用。修复时会展开对象属性简写，保留原属性名。直接导出的声明、具名导出列表中的绑定、引用信息不完整、候选名称无效或存在命名冲突时，规则仅报告问题。仅配置 `pattern` 或候选名称不符合 `pattern` 时也需要手动修复。

规则会检查同一轮修复中的命名冲突。Vue 文件和直接调用 `eval` 时可访问的作用域可能存在脚本语法树未记录的引用，因此只报告问题。展开 `{ __proto__ }` 时使用计算属性名，保留对象的自有属性。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/const-naming.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/const-naming.test.ts)
