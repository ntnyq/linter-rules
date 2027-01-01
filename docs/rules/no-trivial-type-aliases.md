---
description: Report aliases that resolve to primitive types.
---

# ntnyq/no-trivial-type-aliases

Checks non-generic aliases of `string`, `number`, `boolean`, `bigint`, `symbol`, `null`, `undefined`, `void`, `never`, `any`, `unknown`. Literal types, unions, intersections and imported types are skipped.

## Configuration {#configuration}

```json
{ "ntnyq/no-trivial-type-aliases": "warn" }
```

| Option           | Default | Behavior                                                     |
| ---------------- | ------- | ------------------------------------------------------------ |
| `primitives`     | `true`  | Check the listed keywords. Disabling this also skips chains. |
| `resolveAliases` | `true`  | Follow local aliases in lexical scope. Stop at cycles.       |
| `ignoreExported` | `true`  | Skip direct and separate exports.                            |
| `allowNames`     | `[]`    | Skip exact names such as `["UserId"]`.                       |

## Example {#fix}

```diff
-type Value = string
-type Input = Value
-function read(text: Input) {
+function read(text: string) {
   return text.trim()
 }
```

Exempt names and exports can still be targets of other aliases. Review all references before inlining a type. The rule reports each alias without editing its uses.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-trivial-type-aliases.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-trivial-type-aliases.test.ts)
