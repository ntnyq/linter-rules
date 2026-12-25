---
description: Put each property and the closing brace of a directly returned object on separate lines.
---

# ntnyq/return-object-multiline

Require a line break before each property and the closing brace of a directly returned object. The rule checks `return` statements and concise arrow bodies, including objects wrapped in TypeScript assertions or `satisfies`.

## Configuration {#configuration}

```json
{ "ntnyq/return-object-multiline": "error" }
```

This rule has no options. Empty objects without comments, nested property values and objects passed to another function are exempt.

## Automatic fix {#fix}

```diff
-const create = () => ({ id, ...defaults } as const)
+const create = () => ({
+id,
+...defaults
+} as const)
```

The fix preserves commas, comments and line endings. Run a formatter after linting to indent the new lines.

If a line break could move code outside the scope of `@ts-expect-error` or `@ts-ignore`, the rule reports the object and skips the fix.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/return-object-multiline.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/return-object-multiline.test.ts)
