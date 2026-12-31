---
description: Build the plugin locally, migrate rules, test both linters and preview the documentation.
---

# Contributing

## Local setup {#local-setup}

Use Node.js LTS and the pnpm version specified in `package.json`. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm run build
```

The build writes the plugin and its type declarations to `dist/`. Run `pnpm run dev` to rebuild on file changes.

To try the local build in a sibling project that uses ESLint or Oxlint, run the following command in that project. Adjust the path to match your checkout.

```sh
pnpm add -D @ntnyq/linter-rules@link:../linter-rules
```

## Workspace {#workspace}

The three pnpm projects share one lockfile.

| Directory | Project                     | Purpose                                                                |
| --------- | --------------------------- | ---------------------------------------------------------------------- |
| `.`       | `@ntnyq/linter-rules`       | Build and publish the plugin with TypeScript 7.                        |
| `docs/`   | `@ntnyq/linter-rules-docs`  | Build the English and Simplified Chinese VitePress site.               |
| `tests/`  | `@ntnyq/linter-rules-tests` | Provide the TypeScript 6 compiler API for `@typescript-eslint/parser`. |

## Migration plan

Keep the rule ID, options and message IDs when migrating a rule from [eslint-plugin-ntnyq](https://github.com/ntnyq/eslint-plugin-ntnyq). The original plugin can reuse migrated rules through `plugin.rules`. The remaining candidates are `no-duplicate-exports` and `no-member-accessibility`.

With `vue-eslint-parser`, ESLint can apply [no-restricted-bindings](/rules/no-restricted-bindings) separately to `<script>` and `<script setup>`. To check Vue scripts in Oxlint, omit `regions` or include both `"vue-script"` and `"vue-script-setup"` in the same restriction.

## Add a rule {#new-rule}

1. Define the rule in `src/rules/<rule-name>.ts` using `defineTypedRule` or `defineTypedRuleFromSchema` from [oxlint-plugin-kit](https://github.com/ntnyq/oxlint-plugin-kit). Keep helpers used only by this rule in the same file.
2. Register it in `src/rules/index.ts` and update the public export test in `tests/index.test.ts`. Oxlint loads `src/index.ts` directly before the build, so include the `.ts` extension in relative imports under `src/`.
3. Call `runRuleTests` from `tests/helpers/runRuleTests.ts` in `tests/rules/<rule-name>.test.ts` to run the same cases in both linters. Check valid and invalid input, locations, messages, suggestions and fixed output. Use `tests/integration/plugin.test.ts` to test the built plugin and compare fixes for TypeScript namespaces and Vue script blocks.
4. [Document the rule](#documentation) in both languages.

## Documentation {#documentation}

Run `pnpm run docs:dev` to preview changes as you edit. For each new rule, describe the options and show a before-and-after diff in `docs/rules/` and `docs/zh/rules/`. Update the [English](/rules/) and [Simplified Chinese](/zh/rules/) rule indexes, the sidebar in `docs/.vitepress/navigation.ts` and the README.

Run `pnpm run docs:check` to check rule coverage and examples. To preview the production site, run `pnpm run docs:build` followed by `pnpm run docs:preview`. VitePress serves the files in `docs/.vitepress/dist/`.

## Checks {#checks}

Run these checks from the repository root before submitting changes. The test command builds the plugin before running Vitest.

```sh
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run docs:typecheck
pnpm run docs:build
pnpm run test
```
