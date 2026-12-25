---
layout: home
hero:
  name: Linter Rules
  text: One plugin for ESLint and Oxlint
  tagline: Use the same rule IDs, options and fixes across JavaScript and TypeScript projects.
  actions:
    - theme: brand
      text: Get started
      link: /guide/
    - theme: alt
      text: Browse rules
      link: /rules/
    - theme: alt
      text: GitHub
      link: https://github.com/ntnyq/linter-rules

features:
  - icon: '<span class="i-lucide-box" aria-hidden="true"></span>'
    title: Objects and methods
    details: Split returned objects across lines, control brace placement and prefer method syntax.
    link: /rules/#objects
    linkText: Explore object rules
  - icon: '<span class="i-lucide-tags" aria-hidden="true"></span>'
    title: Names and types
    details: Restrict binding names by scope and let TypeScript infer void return types.
    link: /rules/#bindings
    linkText: Explore declaration rules
  - icon: '<span class="i-lucide-message-square-text" aria-hidden="true"></span>'
    title: Comments and layout
    details: Require multiline JSDoc, set blank lines after headers and between statements, and indent tagged templates.
    link: /rules/#spacing
    linkText: Explore layout rules
---

## Enable a rule in either linter

Register `@ntnyq/linter-rules` as `ntnyq` in [ESLint or Oxlint](/guide/#configure).
Then copy a rule entry into the `rules` section of either configuration.

```json
{
  "ntnyq/return-object-multiline": "error"
}
```

[Compare the two object layout rules](/guide/configuration#objects) to choose when
an object should span multiple lines.
