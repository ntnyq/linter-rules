---
description: Separate a tagged block comment at the beginning of a file from the first statement.
---

# ntnyq/prefer-newline-after-file-header

Require a blank line immediately after a file header, before any following comments or code. The header must be a block comment starting at the first character of the file. Files containing only comments are ignored.

## Configuration {#configuration}

```json
{
  "ntnyq/prefer-newline-after-file-header": [
    "error",
    { "tags": ["@file", "@license"] }
  ]
}
```

`tags` replaces the default list of `@author`, `@category`, `@copyright`, `@date`, `@file`, `@fileoverview`, `@license`, `@module` and `@overview`. Entries are literal strings matched after a comment asterisk and optional whitespace. An empty list disables matching.

## Automatic fix {#fix}

```diff
 /** @file Client configuration */
+
 /** Request timeout in milliseconds. */
 export const timeout = 5000
```

The fix inserts the missing line breaks using the file's line endings. Existing blank lines are preserved. The rule skips the fix when splitting a line with a TypeScript suppression directive.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/prefer-newline-after-file-header.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/prefer-newline-after-file-header.test.ts)
