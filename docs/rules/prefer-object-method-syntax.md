---
description: Prefer method syntax for inline functions in object literals and configure automatic conversions.
---

# ntnyq/prefer-object-method-syntax

Prefer method syntax for functions assigned directly to object literal properties. The rule skips accessors, existing methods and non-computed `__proto__` properties.

## Configuration {#configuration}

```json
{
  "ntnyq/prefer-object-method-syntax": [
    "error",
    {
      "allowArrowFunctions": "singleLineOnly",
      "allowedPropertyNames": ["render"],
      "avoidQuotes": true,
      "fix": true
    }
  ]
}
```

| Option                 | Default | Behavior                                                                                   |
| ---------------------- | ------- | ------------------------------------------------------------------------------------------ |
| `allowArrowFunctions`  | `false` | Set to `true` to allow all arrows or `"singleLineOnly"` to allow arrows spanning one line. |
| `allowedPropertyNames` | `[]`    | Skip matching static property names.                                                       |
| `avoidQuotes`          | `false` | Skip string literal keys, including computed string literals.                              |
| `fix`                  | `false` | Enable automatic fixes for eligible conversions.                                           |

The rule uses the resolved name of a computed property for `allowedPropertyNames` and diagnostic messages. For example, with `const key = "render"` declared earlier in scope, the configuration above skips `[key]: function () {}`. If the name is unknown, as with `let key = "render"`, the message shows `[key]`. Fixes and suggestions keep the original key expression.

## Automatic fix and suggestions {#fix}

With the options above, the rule allows single-line arrows and converts this multiline arrow to a method.

```diff
 const api = {
-  close: () => {
+  close() {
     release()
   }
 }
```

With automatic fixes disabled, eligible conversions appear as editor suggestions. Converting a regular function to a method removes the ability to call it with `new`, so this change requires manual review.

Arrows capturing `this`, `arguments`, `super` or `new.target`, and arrows using direct `eval`, are reported without a conversion. This includes JSX tags such as `<this.Item />` and calls such as `eval!('this.id')` where TypeScript removes the assertion.

In a non-strict script, converting an arrow that declares `var arguments` can change the initial value from `undefined` to the method's arguments object. The rule leaves these arrows unchanged. A parameter, `let` or `const` named `arguments` still shadows the method's arguments object.

The rule also leaves named functions, single-line expression arrows and conversions that could lose comments or affect `@ts-ignore` or `@ts-expect-error` for manual editing.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/prefer-object-method-syntax.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/prefer-object-method-syntax.test.ts)
