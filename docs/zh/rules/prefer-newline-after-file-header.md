---
description: 在带标签的文件头注释和第一条语句之间保留空行。
---

# ntnyq/prefer-newline-after-file-header

要求文件头后紧接至少一个空行。后续注释所在的行不计为空行。文件头必须是从文件第一个字符开始的块注释。规则跳过只有注释的文件。

## 配置 {#configuration}

```json
{
  "ntnyq/prefer-newline-after-file-header": [
    "error",
    { "tags": ["@file", "@license"] }
  ]
}
```

`tags` 会替换默认列表。默认标签有 `@author`、`@category`、`@copyright`、`@date`、`@file`、`@fileoverview`、`@license`、`@module` 和 `@overview`。规则在注释的星号和可选的空白字符之后按字面量匹配标签。传入空数组会停用匹配。

## 自动修复 {#fix}

```diff
 /** @file Client configuration */
+
 /** 请求超时时间，单位为毫秒。 */
 export const timeout = 5000
```

规则沿用文件的换行符补齐所需空行，保留已有空行。如果需要拆分含有 `@ts-ignore` 或 `@ts-expect-error` 的行，规则仅报告问题。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/prefer-newline-after-file-header.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/prefer-newline-after-file-header.test.ts)
