---
description: 按相邻语句的类型和匹配顺序控制空行。
---

# ntnyq/padding-line-between-statements

控制相邻语句之间的空行。检查范围包括程序顶层、代码块、`switch` 分支、类静态初始化块和 TypeScript 命名空间。

## 配置 {#configuration}

```json
{
  "ntnyq/padding-line-between-statements": [
    "error",
    { "blankLine": "always", "prev": ["const", "let", "var"], "next": "*" },
    {
      "blankLine": "any",
      "prev": ["const", "let", "var"],
      "next": ["const", "let", "var"]
    }
  ]
}
```

每个选项对象定义一组匹配条件。最后一个匹配项生效。未匹配时保留原有排版。`always` 要求空行，`never` 禁止空行，`any` 允许两种写法。

`prev` 和 `next` 都可接收单个选择器或选择器数组。匹配时忽略语句标签。`export const` 按 `export` 匹配。判断语句占用的行数时，下一行表达式开头的分号不计入上一条语句。

### 检查范围 {#scope}

每个配置项都可以单独设置 `scope`。规则按顺序匹配 `scope`、`prev` 和 `next`，最后一个同时满足三个条件的配置项生效。

- `all`（默认值）检查所有层级。
- `top-level` 仅检查文件顶层的相邻语句，即直接位于 `Program.body` 中的语句。
- `nested` 仅检查函数体、其他代码块、类静态初始化块和 TypeScript 命名空间中的语句，也检查 `switch` 的相邻分支以及同一分支内的语句。

### 语句选择器 {#selectors}

| 选择器                                                 | 匹配对象                                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `*`                                                    | 所有语句，包括 TypeScript 声明                                                                 |
| `block`                                                | 独立的块语句                                                                                   |
| `block-like`                                           | 以代码块或 `switch` 的右花括号结尾的语句、循环体为代码块的 `do` 循环，以及立即调用的函数表达式 |
| `break`、`continue`、`debugger`、`return`、`throw`     | 对应的语句                                                                                     |
| `case`、`default`                                      | `switch` 的分支                                                                                |
| `class`、`const`、`let`、`var`、`import`、`export`     | 以对应关键字开头的语句                                                                         |
| `do`、`for`、`if`、`switch`、`try`、`while`、`with`    | 以对应关键字开头的语句。`for` 包括 `for-in` 和 `for-of`                                        |
| `function`                                             | 函数声明                                                                                       |
| `empty`                                                | 空语句（`;`）                                                                                  |
| `directive`                                            | 指令序言中的语句，如 `'use strict'`                                                            |
| `expression`                                           | 指令之外的表达式语句                                                                           |
| `iife`                                                 | 立即调用的函数表达式或箭头函数表达式，前面可以带一元运算符                                     |
| `cjs-import`                                           | 第一个初始值以 `require(` 开头的变量声明                                                       |
| `cjs-export`                                           | 对 `exports`、`exports.*`、`exports[...]` 或对应 `module.exports` 形式的赋值                   |
| `multiline-block-like`、`multiline-expression`         | 对应类别中跨越多行的语句                                                                       |
| `multiline-const`、`multiline-let`、`multiline-var`    | 以对应关键字开头的多行声明                                                                     |
| `singleline-const`、`singleline-let`、`singleline-var` | 以对应关键字开头的单行声明                                                                     |

## 自动修复 {#fix}

```diff
 const first = getFirst()
 const second = getSecond()
+
 run(first, second)
```

示例中第二项配置允许连续声明之间保留原有空行，第一项要求声明组与后续调用之间有空行。规则分别检查 Vue 组件中的各个脚本块。修复会保留行尾注释和行首分号的位置。注释任一侧的空行都计入间隔。使用 `never` 时，如果注释隔开了多处空行，需要手动处理。如果换行会拆分受 `@ts-ignore` 或 `@ts-expect-error` 保护的行，规则仅报告问题。

### 仅在文件顶层添加空行 {#top-level}

以下配置要求顶层语句之间有空行，保留函数体内的原有排版。

```json
{
  "ntnyq/padding-line-between-statements": [
    "error",
    { "blankLine": "always", "prev": "*", "next": "*", "scope": "top-level" }
  ]
}
```

```diff
 const value = 1
+
 function run() {
   const result = compute(value)
   return result
 }
+
 run()
```

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/padding-line-between-statements.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/padding-line-between-statements.test.ts)
