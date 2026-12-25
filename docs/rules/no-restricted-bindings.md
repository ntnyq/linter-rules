---
description: Restrict JavaScript and TypeScript binding names by lexical scope.
---

# ntnyq/no-restricted-bindings

Restrict names introduced by JavaScript and TypeScript value declarations, imports, parameters and destructuring. References, property names, type-only imports and type declarations are ignored.

## Configuration {#configuration}

```json
{
  "ntnyq/no-restricted-bindings": [
    "error",
    {
      "restrictions": [
        {
          "names": ["error"],
          "scope": "all",
          "except": ["catch-parameter"],
          "message": "Use a name such as requestError."
        }
      ]
    }
  ]
}
```

The default `restrictions` list is empty. The first matching restriction supplies the diagnostic.

In a dotted TypeScript namespace such as `namespace Api.Client.Errors {}`, `Api` belongs to the enclosing scope and both `Client` and `Errors` are nested bindings.

| Field     | Behavior                                                                     |
| --------- | ---------------------------------------------------------------------------- |
| `names`   | Required nonempty array of exact, case-sensitive names.                      |
| `scope`   | `"top-level"` (default), `"nested"` or `"all"`.                              |
| `except`  | Use `["catch-parameter"]` to exempt catch bindings, including destructuring. |
| `regions` | Omit this field or include `"script"` to check JS and TS files.              |
| `message` | Optional explanation appended to the diagnostic.                             |

The shared rule skips `.vue` files. Oxlint provides each script block without its opening tag. Existing configurations may include `"vue-script"` and `"vue-script-setup"` for compatibility. Use the original rule in `eslint-plugin-ntnyq` for those regions.

## Manual fix {#fix}

```diff
-const { error } = response
+const { error: requestError } = response
```

Rename the binding and its references together. The rule provides no automatic rename.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-restricted-bindings.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-restricted-bindings.test.ts)
