---
description: Indent tagged templates that strip common whitespace at runtime.
---

# ntnyq/indent-unindent

Indent multiline strings passed to a tag that removes common indentation. The rule checks simple identifier tags on templates without interpolations.

## Configuration {#configuration}

```json
{
  "ntnyq/indent-unindent": [
    "error",
    { "indent": 2, "tags": ["$", "unindent", "unIndent"] }
  ]
}
```

The example shows the defaults. `indent` sets the number of spaces added to the indentation of the containing line. `tags` replaces the default list. Only include tags whose runtime behavior allows whitespace normalization.

## Automatic fix {#fix}

```diff
-const text = unindent`hello`
+const text = unindent`
+  hello
+`
```

The fix preserves relative indentation and CRLF line endings, trims outer blank lines and removes whitespace from interior blank lines.

The rule reports indentation problems without fixing them when a template contains a line continuation, an invalid escape or an escape that could affect whitespace, such as `\n`, `\t` or `\u000A`. It also skips fixes that could change the line covered by `@ts-ignore` or `@ts-expect-error`.

To limit memory use, the rule skips fixes when the proposed indentation alone exceeds the original template length by more than 1,048,576 characters.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/indent-unindent.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/indent-unindent.test.ts)
