---
description: Check explicit void and Promise<void> annotations on TypeScript function implementations.
---

# ntnyq/no-explicit-void-return-type

Report explicit `void` and `Promise<void>` annotations on TypeScript function implementations. Declaration signatures, function types and other annotations such as `void | undefined` are exempt.

## Configuration {#configuration}

```json
{ "ntnyq/no-explicit-void-return-type": "error" }
```

This rule has no options. Configure a TypeScript parser when using ESLint.

With `isolatedDeclarations`, TypeScript requires explicit return types on exported functions. When ESLint's parser supplies a TypeScript program with this option enabled, the rule offers suggestions only. If the parser does not expose compiler options, disable this rule for files that require explicit annotations.

## Automatic fix and suggestions {#fix}

```diff
-function dispose(): void { close() }
+function dispose() { close() }
-async function save(): Promise<void> { await write() }
+async function save() { await write() }
```

The fix requires a block body, a reachable return or fallthrough, no return value and a matching sync or async annotation. It excludes generators. A nested function's returns belong to that function.

TypeScript can infer `never` or `Promise<never>` for an arrow function, function expression or object method that never returns normally. Without type information the rule cannot tell whether a call such as `fail()` returns. For these functions, a call used as a statement, a throw or a potentially endless loop requires manual review unless the function has an explicit bare `return`. The rule also offers a suggestion for expression bodies and other cases where inference may change.

Contextual typing can also change the inferred result. For example, passing a callback to a generic function or using `satisfies` can cause TypeScript to infer `undefined` instead of `void`. A getter can inherit its setter's parameter type. The rule only offers suggestions in these cases.

If a line break separates an arrow function's parameter list from its return annotation, both fixes and suggestions remove the intervening whitespace to keep `=>` on the same line as `)`. The rule reports the annotation without an edit if the removal would discard a comment or affect a TypeScript error directive.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-explicit-void-return-type.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-explicit-void-return-type.test.ts)
