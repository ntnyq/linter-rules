---
description: Require or disallow blank lines between pairs of statements using ordered patterns.
---

# ntnyq/padding-line-between-statements

Control blank lines between adjacent statements in programs, blocks, switch clauses, class static blocks and TypeScript namespaces.

## Configuration {#configuration}

```json
{
  "ntnyq/padding-line-between-statements": [
    "error",
    { "blankLine": "always", "prev": ["const", "let", "var"], "next": "*" },
    {
      "blankLine": "any",
      "prev": ["const", "let", "var"],
      "next": ["const", "let", "var"]
    }
  ]
}
```

Provide one option per pattern. The last matching pattern wins. With no matching pattern the rule leaves the statements alone. Use `always` to require a blank line, `never` to disallow it and `any` to allow either.

Both `prev` and `next` accept a selector or an array of selectors. Labels are ignored when matching. For example, `export const` matches `export`. A semicolon at the start of the next expression does not count towards the previous statement's line count.

### Scope {#scope}

Each pattern can set its own `scope`. The last pattern that matches `scope`, `prev` and `next` wins.

- `all` (default) checks every level.
- `top-level` checks only adjacent statements directly in `Program.body`.
- `nested` checks only statements inside function bodies, other blocks, class static blocks and TypeScript namespaces, as well as adjacent `switch` clauses and statements within each clause.

### Statement selectors {#selectors}

| Selector                                               | Matches                                                                                             |
| :----------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| `*`                                                    | Any statement, including TypeScript declarations                                                    |
| `block`                                                | A standalone block statement                                                                        |
| `block-like`                                           | A statement ending in a block or switch closing brace, a block-bodied `do` loop, or an IIFE         |
| `break`, `continue`, `debugger`, `return`, `throw`     | The corresponding statements                                                                        |
| `case`, `default`                                      | Switch clauses                                                                                      |
| `class`, `const`, `let`, `var`, `import`, `export`     | Statements beginning with the corresponding keyword                                                 |
| `do`, `for`, `if`, `switch`, `try`, `while`, `with`    | Statements beginning with the corresponding keyword. `for` includes `for-in` and `for-of`           |
| `function`                                             | Function declarations                                                                               |
| `empty`                                                | Empty statements (`;`)                                                                              |
| `directive`                                            | Directive prologue statements, such as `'use strict'`                                               |
| `expression`                                           | Expression statements excluding directives                                                          |
| `iife`                                                 | Immediately invoked function or arrow function expressions, optionally preceded by a unary operator |
| `cjs-import`                                           | Variable declarations whose first initializer starts with `require(`                                |
| `cjs-export`                                           | Assignments to `exports`, `exports.*`, `exports[...]`, or the corresponding `module.exports` forms  |
| `multiline-block-like`, `multiline-expression`         | The corresponding category spanning multiple lines                                                  |
| `multiline-const`, `multiline-let`, `multiline-var`    | Declarations beginning with that keyword and spanning multiple lines                                |
| `singleline-const`, `singleline-let`, `singleline-var` | Declarations beginning with that keyword and occupying one line                                     |

## Automatic fix {#fix}

```diff
 const first = getFirst()
 const second = getSecond()
+
 run(first, second)
```

The rule checks each Vue script block separately. The fix keeps trailing comments and leading semicolons in place. Blank lines on either side of a comment count as padding. For `never`, multiple gaps separated by comments require manual review. The rule also skips fixes that would split a line protected by `@ts-ignore` or `@ts-expect-error`.

### Add blank lines only at the top level {#top-level}

This configuration requires blank lines between top-level statements and leaves the function body unchanged.

```json
{
  "ntnyq/padding-line-between-statements": [
    "error",
    { "blankLine": "always", "prev": "*", "next": "*", "scope": "top-level" }
  ]
}
```

```diff
 const value = 1
+
 function run() {
   const result = compute(value)
   return result
 }
+
 run()
```

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/padding-line-between-statements.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/padding-line-between-statements.test.ts)
