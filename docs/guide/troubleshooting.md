---
description: Check the plugin entry point, rule settings, parser and fix behavior when a check does not work as expected.
---

# Troubleshooting

## The linter cannot load the plugin {#loading}

From the project being linted, print the exported rule names.

```sh
node --input-type=module -e "import plugin from '@ntnyq/linter-rules'; console.log(Object.keys(plugin.rules))"
```

If the package cannot be resolved, [install the plugin](/guide/#install) in the project that runs the linter. If you linked a local checkout, check the link path and [rebuild the plugin](/guide/contributing#local-setup) if `dist/index.js` is missing.

## The file passes unexpectedly {#no-report}

- Confirm the entry starts with the same name you used for `plugins` or `jsPlugins`. Check ESLint's effective configuration with `pnpm exec eslint --print-config example.js`.
- [no-restricted-bindings](/rules/no-restricted-bindings) needs a nonempty `restrictions` array. For Vue scripts, use ESLint with `vue-eslint-parser` and check that `regions` includes the relevant block. To check Vue scripts in Oxlint, omit `regions` or include both `"vue-script"` and `"vue-script-setup"` in the same restriction.
- [padding-line-between-statements](/rules/padding-line-between-statements) needs at least one matching pair of selectors. A later pattern can override an earlier one.
- For a TypeScript parse error in ESLint, make sure the [parser configuration](/guide/configuration#typescript) matches the extension of the file.

## A diagnostic remains after --fix {#fixes}

Some fixes need a decision from the developer. For example, converting a normal function to a method removes its ability to be called with `new`. Check the [method conversion options](/rules/prefer-object-method-syntax) and review any suggestions in your editor.

When two fixes overlap, Oxlint 1.99 can still print a diagnostic for the original code. For example, both object layout rules can edit the same returned object. Run Oxlint again without `--fix` to check the saved file.

When fixes alternate between two layouts, look for contradictory rules. For instance, `object-curly-newline: "never"` conflicts with `return-object-multiline` on returned objects. Use [compatible conditions](/guide/configuration#objects) and check whether your formatter collapses short objects.
