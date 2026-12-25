---
description: 统一会在运行时移除公共缩进的标签模板的排版。
---

# ntnyq/indent-unindent

对会移除公共缩进的标签模板统一换行和缩进。规则只检查使用简单标识符作为标签、且没有插值表达式的模板。成员访问形式的标签和带插值的模板会被跳过。

## 配置 {#configuration}

```json
{
  "ntnyq/indent-unindent": [
    "error",
    { "indent": 2, "tags": ["$", "unindent", "unIndent"] }
  ]
}
```

示例列出默认值。`indent` 表示相对于标签所在行增加的空格数。`tags` 会替换默认标签列表。请只添加允许调整空白字符的标签，以免改变运行时的字符串内容。

## 自动修复 {#fix}

```diff
-const text = unindent`hello`
+const text = unindent`
+  hello
+`
```

修复会保留各行之间的相对缩进和文件中的 CRLF 换行符，去掉首尾空行，并清除中间空行上的空白字符。

当模板包含反斜杠续行、无效转义或可能影响空白字符的转义序列（如 `\n`、`\t`、`\u000A`）时，规则只报告缩进问题。修复可能改变 `@ts-ignore` 或 `@ts-expect-error` 指令的作用行时，规则也会跳过自动修复。

为限制内存占用，若修复后的缩进字符总数与原模板长度之差超过 1,048,576，规则会跳过自动修复。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/indent-unindent.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/indent-unindent.test.ts)
