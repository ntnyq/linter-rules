---
description: Disallow readonly modifiers on selected TypeScript members, arrays and tuples.
---

# ntnyq/no-readonly

By default, this rule reports `readonly` on interface and object type properties and on index signatures. Constructor parameter property modifiers, mapped type modifiers, `Readonly<T>` and `ReadonlyArray<T>` are outside its scope.

## Configuration {#configuration}

```json
{ "ntnyq/no-readonly": "warn" }
```

| Option             | Default | Behavior                                                                                                   |
| ------------------ | ------- | ---------------------------------------------------------------------------------------------------------- |
| `properties`       | `true`  | Check interface and object type properties, including optional ones.                                       |
| `indexSignatures`  | `true`  | Check index signatures such as `readonly [key: string]: number`.                                           |
| `classProperties`  | `false` | Check class fields, including abstract fields.                                                             |
| `arrays`           | `false` | Check array types such as `readonly User[]`.                                                               |
| `tuples`           | `false` | Check tuple types such as `readonly [number, number]`.                                                     |
| `ignoreParameters` | `true`  | Skip parameter annotations in functions and signatures. Return types remain subject to the enabled checks. |

## Suggestion {#fix}

```diff
 interface Options {
-  readonly enabled?: boolean
+  enabled?: boolean
 }
-type Counts = { readonly [key: string]: number }
+type Counts = { [key: string]: number }
```

Each suggestion removes one modifier. Removing `readonly` allows writes and can change which arguments a function accepts. For example, with `arrays: true` and `ignoreParameters: false`, changing a parameter from `readonly User[]` to `User[]` excludes callers that pass a readonly array. Review callers before applying the suggestion. The rule skips edits on lines protected by TypeScript error directives and never changes code with `--fix`.

The rule also skips suggestions when a computed key could become part of the preceding class field initializer.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-readonly.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-readonly.test.ts)
