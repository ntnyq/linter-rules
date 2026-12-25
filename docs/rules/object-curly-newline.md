---
description: Configure line breaks inside braces for object literals, patterns, imports, exports and TypeScript declarations.
---

# ntnyq/object-curly-newline

Check line breaks after `{` and before `}` using the options and message IDs of [Stylistic's `object-curly-newline`](https://eslint.style/rules/object-curly-newline).

## Configuration {#configuration}

```json
{ "ntnyq/object-curly-newline": "error" }
```

By default, both braces must follow the same convention. Both calls below are valid.

```js
createEditorCore({ markdown: '# 草稿' })
createEditorCore({
  markdown: '# 草稿',
})
```

Use `"always"` to require both line breaks, including in empty objects, or `"never"` to disallow them. An options object supports the following conditions.

- `minProperties` requires both line breaks when the member count reaches the threshold.
- `multiline: true` requires both line breaks when the members or their comments span multiple lines.
- `consistent: true` allows either layout when neither condition requires line breaks. In an explicit options object, `consistent` defaults to `false`, so both line breaks are disallowed when neither condition applies.

A single setting applies to all supported constructs. To configure them separately, use `ObjectExpression`, `ObjectPattern`, `ImportDeclaration`, `ExportDeclaration`, `TSTypeLiteral`, `TSInterfaceBody` or `TSEnumBody`. Omitted constructs keep the default behavior. Imports and exports count only named specifiers.

For example, to require line breaks in every nonempty object literal, including function arguments and variable initializers, set the following option in the consuming project.

```json
{
  "ntnyq/object-curly-newline": [
    "error",
    { "ObjectExpression": { "minProperties": 1 } }
  ]
}
```

## Automatic fix {#fix}

With the option above, the first call changes as follows.

```diff
-createEditorCore({ markdown: '# 草稿' })
+createEditorCore({
+markdown: '# 草稿'
+})
```

The fix preserves line endings and spacing between properties. If a comment separates a brace from the adjacent token, the rule reports the violation and leaves that side unchanged. Run a formatter after linting to indent the new lines.

The rule also leaves a brace unchanged if splitting or joining lines there could affect `@ts-expect-error` or `@ts-ignore`.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/object-curly-newline.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/object-curly-newline.test.ts)
