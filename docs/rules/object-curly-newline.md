---
description: Configure line breaks inside braces for object literals, patterns, imports, exports and TypeScript declarations.
---

# ntnyq/object-curly-newline

Check line breaks after `{` and before `}` using the options and message IDs of [Stylistic's `object-curly-newline`](https://eslint.style/rules/object-curly-newline).

## Configuration {#configuration}

```json
{ "ntnyq/object-curly-newline": "error" }
```

By default, every nonempty object literal requires both line breaks. This includes standalone objects, every level of nested objects and objects in arrays. Empty objects can stay as `{}`. Other constructs require only consistent breaks by default.

```js
createEditorCore({
  markdown: '# 草稿',
})
```

Use `"always"` to require both line breaks, including in empty objects, or `"never"` to disallow them. An options object supports the following conditions.

- `minProperties` requires both line breaks when the member count reaches the threshold.
- `multiline: true` requires both line breaks when the members or their comments span multiple lines.
- `nested: true` requires breaks in both the outer and inner nonempty objects. Arrays in property values can connect the two objects, as in `{ items: [{ id: 1 }] }`.
- `arrayElement: true` requires breaks in nonempty object literals used directly as array elements, including in mixed and multidimensional arrays.
- `consistent: true` allows either symmetric layout when no condition applies. In an explicit conditions object, `consistent`, `nested` and `arrayElement` default to `false`. Unmatched constructs then disallow both breaks.

A single setting applies to all supported constructs. To configure them separately, use `ObjectExpression`, `ObjectPattern`, `ImportDeclaration`, `ExportDeclaration`, `TSTypeLiteral`, `TSInterfaceBody` or `TSEnumBody`. Omitted constructs keep the default behavior. Imports and exports count only named specifiers.

An explicit `ObjectExpression` setting replaces the default `minProperties: 1`. The following configuration allows standalone objects to stay inline while expanding nested objects and object elements in arrays. Both options apply only to object literals and can be enabled independently.

```json
{
  "ntnyq/object-curly-newline": [
    "error",
    {
      "ObjectExpression": {
        "nested": true,
        "arrayElement": true,
        "consistent": true
      }
    }
  ]
}
```

Run `oxlint --fix` before Prettier or Oxfmt. Keep `objectWrap: "preserve"` so the formatter retains the object breaks and handles array brackets and indentation.

```js
const single = { id: 1 }
const ids = [1, 2, 3]
const list = [
  1,
  {
    id: 2,
  },
  'foo',
  {
    id: 3,
  },
]
```

## Automatic fix {#fix}

The configuration above inserts line breaks inside the object braces in a mixed array.

```diff
-const list = [1, { id: 2 }, 'foo']
+const list = [1, {
+id: 2
+}, 'foo']
```

The fix preserves line endings and spacing between properties. If a comment separates a brace from the adjacent token, the rule reports the violation and leaves that side unchanged. Run a formatter after linting to indent the new lines.

The rule also leaves a brace unchanged if splitting or joining lines there could affect `@ts-expect-error` or `@ts-ignore`.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/object-curly-newline.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/object-curly-newline.test.ts)
