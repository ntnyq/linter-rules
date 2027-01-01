---
description: Prefer explicit variable types over satisfies for object and array literals.
---

# ntnyq/prefer-type-annotation

Use a type annotation when the declared type should describe the variable. The rule checks unannotated `const` and `let` identifiers initialized directly with an object or array literal followed by `satisfies`. It skips destructuring, `var`, calls, return expressions and nested uses of `satisfies`.

## Configuration {#configuration}

```json
{ "ntnyq/prefer-type-annotation": "warn" }
```

| Option           | Default | Behavior                                                                                                                                                             |
| ---------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allowAsConst`   | `true`  | Allow `as const satisfies T` to preserve literal types.                                                                                                              |
| `allowExported`  | `true`  | Allow direct exports, local export lists (including aliases), `export default name` and `export = name`.                                                             |
| `allowTypeQuery` | `true`  | Allow references to the binding in type queries such as `keyof typeof routes` or `typeof routes.home`. A runtime `typeof` check does not count.                      |
| `allowTypes`     | `[]`    | Match the full name of a type reference, ignoring generic arguments. For example, `["Record", "API.Options"]` allows `Record<string, Handler>` and `API.Options<T>`. |

## Suggestion {#fix}

```diff
-const options = { enabled: true } satisfies Options
+const options: Options = { enabled: true }
-let users = [] satisfies User[]
+let users: User[] = []
```

An annotation can widen the inferred type. For example, annotating `{ home: '/' }` with `Record<string, string>` loses the specific key in `keyof typeof routes`. Review the suggestion before applying it. With `allowAsConst: false`, the suggestion keeps the assertion. The rule skips edits that would move or remove comments in the suffix or affect a TypeScript error directive. It never applies changes with `--fix`.

The rule also skips suggestions when the next statement could become part of the initializer.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/prefer-type-annotation.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/prefer-type-annotation.test.ts)
