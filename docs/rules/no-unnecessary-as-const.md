---
description: Check nested and primitive as const assertions.
---

# ntnyq/no-unnecessary-as-const

An outer `as const` preserves literal types in object property values and array elements. The rule stops at calls and function bodies. A standalone tuple assertion or a discriminant such as `{ kind: "add" as const }` is allowed.

## Configuration {#configuration}

```json
{ "ntnyq/no-unnecessary-as-const": "warn" }
```

| Option               | Default | Behavior                                                          |
| -------------------- | ------- | ----------------------------------------------------------------- |
| `primitiveConstants` | `false` | Check direct `const` initializers such as `const n = 1 as const`. |
| `nestedAssertions`   | `true`  | Check assertions covered by an outer const assertion.             |
| `ignoreExported`     | `true`  | Skip direct, separate and default exports.                        |

## Example {#fix}

```diff
 const options = {
-  size: 20 as const,
-  modes: ['auto' as const],
+  size: 20,
+  modes: ['auto'],
 } as const
```

Each suggestion removes one assertion. With `const n = 1 as const`, removing the assertion changes the inferred type of `let x = n` from `1` to `number`. Review uses before applying suggestions. The rule skips suggestions for protected TypeScript directive lines and comments between keywords. `--fix` leaves the code unchanged.

The rule also skips suggestions when the next statement could become part of the initializer.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-unnecessary-as-const.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-unnecessary-as-const.test.ts)
