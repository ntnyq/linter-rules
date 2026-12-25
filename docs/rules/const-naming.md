---
description: Enforce naming conventions for const declarations by lexical scope and initializer.
---

# ntnyq/const-naming

By default, use `CONSTANT_CASE` for top-level constants initialized with literals. The rule skips destructuring, ambient declarations (including declaration files) and bindings without an initializer, such as those in `for…of` and `for…in`.

## Configuration {#configuration}

```json
{
  "ntnyq/const-naming": "error"
}
```

```diff
-const maxCount: number = 10
-const options = { maxCount }
+const MAX_COUNT: number = 10
+const options = { maxCount: MAX_COUNT }
 function exceeds(count: number) {
-  return count > maxCount
+  return count > MAX_COUNT
 }
```

## Options {#options}

`fix` defaults to `true`. Set it to `false` to report violations without renaming bindings. The default `conventions` list contains one entry, `{ "value": "literal", "format": "CONSTANT_CASE" }`.

A custom list replaces the defaults. The first entry matching both scope and value wins. Unmatched declarations are skipped. An empty list disables all checks. Each entry must specify at least one of `format`, `prefix`, `suffix` or `pattern`.

| Field              | Behavior                                                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `scope`            | `top-level` (default) covers program scope. Use `nested` for inner scopes such as functions and blocks, or `all` for both. |
| `value`            | One initializer category or an array of categories. Defaults to `all`.                                                     |
| `format`           | Convert the base name to `camelCase`, `PascalCase`, `snake_case` or `CONSTANT_CASE`.                                       |
| `prefix`, `suffix` | Require fixed text before or after the base name.                                                                          |
| `pattern`          | Test the complete name against a JavaScript regular expression with the `u` flag. Use `^` and `$` to anchor the match.     |
| `ignorePattern`    | Skip matching names without trying later entries. Uses the same syntax as `pattern`.                                       |

### Initializers {#values}

The rule examines syntax and unwraps TypeScript assertions, `as const`, `satisfies` and non-null assertions.

- `literal` includes `string`, `number`, `bigint`, `boolean`, `null` and `regexp`. Examples include templates without substitutions, `-1`, `-1n` and `/foo/u`.
- `dynamic` includes `array`, `object`, `function` (including arrows) and all other expressions, such as identifiers, calls, `1 + 2`, interpolated templates and `new RegExp('foo')`. Members are not evaluated.

### Multiple conventions {#examples}

Require `RE_` for regular expression literals at any depth and at least two words after the prefix. Apply separate formats to other top-level constants.

```json
{
  "ntnyq/const-naming": [
    "error",
    {
      "conventions": [
        {
          "scope": "all",
          "value": "regexp",
          "format": "CONSTANT_CASE",
          "prefix": "RE_",
          "pattern": "^RE_[A-Z]+(_[A-Z]+)+$"
        },
        { "value": "literal", "format": "CONSTANT_CASE" },
        { "value": "dynamic", "format": "camelCase" }
      ]
    }
  ]
}
```

`lineBreak`, `reLineBreak` and `RE_lineBreak` all become `RE_LINE_BREAK` for a regexp literal. Rename `RE_SPACE` manually because the pattern requires a second word.

## Automatic fixes {#fix}

The fixer renames the binding and its references, including those in nested functions. It expands shorthand properties to preserve keys. Direct exports, named export specifiers, ambiguous references, invalid identifiers and name conflicts require manual review. The rule also skips fixes when only `pattern` is set or the proposed name fails the pattern.

The fixer checks for conflicts across edits in the same pass. It leaves names unchanged in Vue files and in scopes visible to a direct `eval` call, where references may occur outside the script syntax tree. For `{ __proto__ }`, it uses a computed key to preserve the own property.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/const-naming.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/const-naming.test.ts)
