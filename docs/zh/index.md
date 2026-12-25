---
layout: home
hero:
  name: Linter Rules
  text: ESLint 和 Oxlint 共用的规则
  tagline: 在 JavaScript 和 TypeScript 项目中使用相同的规则 ID、选项和修复方式。
  actions:
    - theme: brand
      text: 快速开始
      link: /zh/guide/
    - theme: alt
      text: 浏览规则
      link: /zh/rules/
    - theme: alt
      text: GitHub
      link: https://github.com/ntnyq/linter-rules

features:
  - icon: '<span class="i-lucide-box" aria-hidden="true"></span>'
    title: 对象与方法
    details: 让返回对象的属性逐行排列，控制花括号内侧的换行，统一对象方法的写法。
    link: /zh/rules/#objects
    linkText: 查看对象规则
  - icon: '<span class="i-lucide-tags" aria-hidden="true"></span>'
    title: 命名与类型
    details: 按作用域限制变量名，让 TypeScript 推断函数的 void 返回类型。
    link: /zh/rules/#bindings
    linkText: 查看声明规则
  - icon: '<span class="i-lucide-message-square-text" aria-hidden="true"></span>'
    title: 注释与排版
    details: 要求顶层声明使用多行 JSDoc，控制文件头后的空行、语句间的空行和标签模板的缩进。
    link: /zh/rules/#spacing
    linkText: 查看排版规则
---

## 在两种检查工具中启用同一条规则 {#enable-a-rule-in-either-linter}

在 [ESLint 或 Oxlint](/zh/guide/#configure) 中，将 `@ntnyq/linter-rules` 注册为 `ntnyq`。
随后将以下配置写入对应配置文件的 `rules` 字段。

```json
{ "ntnyq/return-object-multiline": "error" }
```

参阅[对象换行规则的区别](/zh/guide/configuration#objects)，选择需要换行的对象和位置。
