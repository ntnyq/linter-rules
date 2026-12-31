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
          "regions": ["script", "vue-script", "vue-script-setup"],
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
| `regions` | Select script regions. Omit to check all regions supported by the linter.    |
| `message` | Optional explanation appended to the diagnostic.                             |

## Vue script regions {#vue}

`"script"` matches standalone JavaScript and TypeScript files. When ESLint parses `.vue` files with `vue-eslint-parser`, `"vue-script"` matches a regular `<script>` and `"vue-script-setup"` matches `<script setup>`. If both blocks are present, the rule checks each declaration against its containing block.

With the configuration above, ESLint reports `error` in `<script setup>const error = 0</script>`. To check only setup scripts, set `regions` to `["vue-script-setup"]`.

Oxlint supplies each script body without its opening tag, so diagnostics label both blocks as `vue`. Oxlint checks both blocks when a restriction omits `regions` or includes both `"vue-script"` and `"vue-script-setup"`. The configuration above also reports `error` in Oxlint. If a restriction selects only one Vue region, Oxlint skips that restriction in `.vue` files.

## Manual fix {#fix}

```diff
-const { error } = response
+const { error: requestError } = response
```

Rename the binding and its references together. The rule provides no automatic rename.

## :mag: Implementation {#implementation}

- [Rule source](https://github.com/ntnyq/linter-rules/blob/main/src/rules/no-restricted-bindings.ts)
- [Test source](https://github.com/ntnyq/linter-rules/blob/main/tests/rules/no-restricted-bindings.test.ts)
