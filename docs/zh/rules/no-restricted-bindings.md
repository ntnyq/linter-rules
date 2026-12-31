---
description: 按词法作用域限制 JavaScript 和 TypeScript 的绑定名称。
---

# ntnyq/no-restricted-bindings

限制值声明、导入、参数和解构引入的名称。规则跳过对已有变量的引用、属性名、纯类型导入和类型声明。

## 配置 {#configuration}

```json
{
  "ntnyq/no-restricted-bindings": [
    "error",
    {
      "restrictions": [
        {
          "names": ["error"],
          "regions": ["script", "vue-script", "vue-script-setup"],
          "scope": "all",
          "except": ["catch-parameter"],
          "message": "Use a name such as requestError."
        }
      ]
    }
  ]
}
```

`restrictions` 默认为空数组。规则按配置顺序使用第一条匹配的限制生成报告。

在 `namespace Api.Client.Errors {}` 这样的多级 TypeScript 命名空间中，`Api` 属于声明所在的作用域，`Client` 和 `Errors` 都属于嵌套作用域。

| 字段      | 行为                                                                                       |
| --------- | ------------------------------------------------------------------------------------------ |
| `names`   | 必填的非空数组。按完整名称匹配，区分大小写。                                               |
| `scope`   | `"top-level"`（默认值）检查顶层作用域，`"nested"` 检查嵌套作用域，`"all"` 检查全部作用域。 |
| `except`  | 设置为 `["catch-parameter"]` 可跳过 `catch` 参数，包括解构绑定。                           |
| `regions` | 选择脚本区域。省略时检查当前引擎支持的所有区域。                                           |
| `message` | 可选的说明文字，附加在报告末尾。                                                           |

## Vue 脚本区域 {#vue}

`"script"` 匹配独立的 JavaScript 和 TypeScript 文件。ESLint 使用 `vue-eslint-parser` 解析 `.vue` 文件时，`"vue-script"` 匹配普通 `<script>`，`"vue-script-setup"` 匹配 `<script setup>`。同一文件包含两个脚本块时，规则按声明所在的位置分别匹配。

使用上面的配置时，ESLint 会报告 `<script setup>const error = 0</script>` 中的 `error`。若只检查这个区域，将 `regions` 设为 `["vue-script-setup"]`。

Oxlint 提供的脚本块缺少起始标签，因此插件将两个区域统一标记为 `vue`。省略 `regions` 或在同一条限制中同时包含 `"vue-script"` 和 `"vue-script-setup"` 时，Oxlint 会检查两个脚本块。上面的配置在 Oxlint 中也会报告 `error`。仅指定其中一个 Vue 区域时，Oxlint 会在 `.vue` 文件中跳过该条限制。

## 手动修改 {#fix}

```diff
-const { error } = response
+const { error: requestError } = response
```

这里保留了响应对象的 `error` 属性名，将本地变量改为 `requestError`。请手动同步修改对该变量的引用。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-restricted-bindings.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-restricted-bindings.test.ts)
