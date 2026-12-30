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

A custom list replaces the defaults. The first entry matching all specified selectors wins. Unmatched declarations are skipped. An empty list disables all checks. Each entry must specify at least one of `format`, `prefix`, `suffix` or `pattern`.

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
- `dynamic` includes `array`, `object`, `function` (including arrows) and all other expressions, such as identifiers, calls, `1 + 2`, interpolated templates and `new RegExp('foo')`. `call` matches calls and `new` matches constructor expressions. Both remain in `dynamic`. The additional selector `regexp-constructor` matches both `RegExp(...)` and `new RegExp(...)` when the global is unshadowed.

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

### Optional analysis {#analysis}

Add any of these selectors to a convention. All supplied selectors must match. Omitting them keeps the existing syntax checks.

- `static: true` matches initializers built from static inputs. The rule follows local `const` bindings by scope, including references to incorrectly named constants. It checks unary, binary, logical and conditional expressions, template substitutions, arrays, objects, computed keys and spreads. It recognizes unshadowed `RegExp` and `Object.freeze`, and methods named `repeat` and `join`.
- `static: false` matches runtime inputs such as parameters, member reads, references to modified collections and other calls or constructors. Unknown inputs, including cyclic references, match neither boolean on their own. Later conventions can still match.
- `mutated` selects values with (`true`) or without (`false`) detected writes. Checks include nested property assignments, updates, `delete` and calls to `add`, `clear`, `copyWithin`, `delete`, `fill`, `pop`, `push`, `reverse`, `set`, `shift`, `sort`, `splice` and `unshift`. Writes also include properties used as targets in destructuring assignments such as `[cache.x = 1] = values` and on the left of `for...in` and `for...of` loops. The rule follows direct references into nested functions. It ignores regexp `lastIndex` writes and does not follow aliases or arguments passed to other functions.
- `valuePattern` tests string content with the `u` flag. The rule combines known operands of `+` and template substitutions, and can evaluate simple `join` and `repeat` calls. When the full string is unavailable, it tests known fragments separately. Pair it with `static: true` to exclude runtime substitutions. Generated text is limited to 65,536 UTF-16 code units.

The rule resolves computed property names using earlier local `const` bindings in scope. For example, given `const METHOD = "pu" + "sh"`, the rule counts `cache[METHOD](1)` as a write. It also resolves keys for `Object.freeze`, `join`, `repeat` and the regexp `lastIndex` exception. Property name resolution skips `let` bindings, destructured names and references to outer constants across a function declaration.

Set `analysis` alongside `conventions` to customize inference for the file.

| Field                | Behavior                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `constantPattern`    | Treat imports and unresolved names matching this Unicode regular expression as static. Local definitions take precedence. |
| `unresolved`         | Other imports and unresolved names default to `unknown`. Set to `dynamic` to treat them as runtime inputs.                |
| `additionalMutators` | Extend the method list, for example with `["append", "reset"]`. Defaults to `[]`.                                         |

### esmatch conventions {#esmatch}

Check regular expressions and static group fragments first. Check writes before other static values because an empty array has a static initializer even when code later calls `push`. This example disables fixes while relying on external naming conventions.

```json
{
  "ntnyq/const-naming": [
    "error",
    {
      "fix": false,
      "analysis": {
        "unresolved": "dynamic",
        "constantPattern": "^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$"
      },
      "conventions": [
        {
          "scope": "all",
          "value": ["regexp", "regexp-constructor"],
          "static": true,
          "prefix": "RE_",
          "format": "CONSTANT_CASE"
        },
        {
          "scope": "all",
          "static": true,
          "valuePattern": "\\(\\?(?:[:=!]|<[=!])",
          "prefix": "RE_",
          "format": "CONSTANT_CASE"
        },
        { "scope": "all", "mutated": true, "format": "camelCase" },
        { "scope": "all", "static": true, "format": "CONSTANT_CASE" },
        { "scope": "all", "static": false, "format": "camelCase" }
      ]
    }
  ]
}
```

```ts
const RE_FIELDS = new RegExp(FIELDS.join('|'))
const RE_NAVIGATION = '(?!' + SOURCE + ')'
const CAPACITY = MAX_DEPTH * 2
const FILES = ['src/**/*.ts', 'a?.js']
const cache = []
cache['push']('value')
const result = match(input)
```

## Automatic fixes {#fix}

The fixer renames the binding and its references, including those in nested functions. It expands shorthand properties to preserve keys. Direct exports, named export specifiers, ambiguous references, invalid identifiers and name conflicts require manual review. The rule also skips fixes when only `pattern` is set or the proposed name fails the pattern.

The fixer checks for conflicts across edits in the same pass. It leaves names unchanged in Vue files and in scopes visible to a direct `eval` call, where references may occur outside the script syntax tree. For `{ __proto__ }`, it uses a computed key to preserve the own property.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/const-naming.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/const-naming.test.ts)
