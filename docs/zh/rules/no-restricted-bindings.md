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
| `regions` | 省略该字段或包含 `"script"` 时检查 JavaScript 和 TypeScript 文件。                         |
| `message` | 可选的说明文字，附加在报告末尾。                                                           |

Oxlint 单独提供脚本块时会省略起始标签，因此这条规则跳过 `.vue` 文件。为兼容已有配置，`regions` 仍接受 `"vue-script"` 和 `"vue-script-setup"`。检查这两个区域请使用 `eslint-plugin-ntnyq` 中的原规则。

## 手动修改 {#fix}

```diff
-const { error } = response
+const { error: requestError } = response
```

这里保留了响应对象的 `error` 属性名，将本地变量改为 `requestError`。请手动同步修改对该变量的引用。

## :mag: 实现 {#implementation}

- [规则源码](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-restricted-bindings.ts)
- [测试源码](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-restricted-bindings.test.ts)
