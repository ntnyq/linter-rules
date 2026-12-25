# Repository Guidelines

## Project Structure

`src/index.ts` exports the same ESLint and Oxlint plugin as both the default export and the named export `plugin`. `src/plugin.ts` wraps the rule registry with `eslintCompatPlugin`. Oxlint loads `src/index.ts` directly through `.oxlintrc.jsonc` before the build, so include the `.ts` extension in all relative imports and re-exports under `src/`.

### Plugin source

- `src/rules/` contains one file per rule. Keep constants, option types and helpers used by only one rule in that file. Register each rule under its kebab-case ID in `src/rules/index.ts`.
- `src/constants/` holds shared values such as the rule documentation base URL and regular expressions for whitespace and line breaks.
- `src/types/` defines shared TypeScript types for AST nodes, tokens and comments. Use `import type` and `export type` for these types.
- `src/utils/` contains reusable functions for inspecting AST nodes, measuring line breaks, protecting TypeScript directives during fixes and building rule documentation URLs.

Group shared declarations by purpose in named files within `src/constants/`, `src/types/` and `src/utils/`. Each of these directories uses `index.ts` only for re-exports. Import shared symbols through the directory's `index.ts`, such as `import { getLineEnding } from '../utils/index.ts'`.

### Tests, documentation and build output

- `tests/` uses TypeScript 6 for parser and compiler API tests. `tests/rules/` covers individual rules, `tests/helpers/` shares test utilities across linters and `tests/integration/` covers CLI and parser behavior.
- `docs/` contains the English VitePress site and `docs/zh/` its Simplified Chinese translation. `docs/.vitepress/` contains the site configuration, navigation and theme. The site builds to `docs/.vitepress/dist/`. The docs workspace uses TypeScript 6 because `vue-tsc` 3.4.4 loads `typescript/lib/tsc`, which TypeScript 7.1.2 does not export.
- `dist/` contains the plugin JavaScript and type declarations built by the root project with TypeScript 7.

## Development Commands

Use Node.js LTS and the pnpm version pinned in `package.json`. Run `pnpm install --frozen-lockfile` to reproduce the CI installation.

- `pnpm run dev` rebuilds the plugin on file changes.
- `pnpm run build` creates a clean build with tsdown.
- `pnpm run format` applies Oxfmt. Use `pnpm run format:check` to check formatting without writing files.
- `pnpm run lint` runs Oxlint with the repository configuration.
- `pnpm run typecheck` checks TypeScript without emitting files.
- `pnpm run docs:typecheck` checks the documentation site. `pnpm run docs:build` builds it and `pnpm run docs:check` tests the rule pages and examples.
- `pnpm run test` builds the plugin and runs Vitest once. To focus on public exports, run `pnpm run test tests/index.test.ts`.

## Coding Style and Rule Migration

Use strict TypeScript and ES modules. Follow Oxfmt’s 80-column setting, two-space indentation, single quotes, trailing commas, and no semicolons. Use braces for all control-flow bodies.

Follow the [migration plan](docs/guide/contributing.md#migration-plan). Preserve each rule’s kebab-case ID (such as `return-object-multiline`), options, and message IDs.

1. Define the rule in `src/rules/<rule-name>.ts` with `defineTypedRule` or `defineTypedRuleFromSchema` from `oxlint-plugin-kit`.
2. Register it in `src/rules/index.ts` and update the public export test in `tests/index.test.ts`.
3. Document options, examples, and fixes in `docs/rules/<rule-name>.md` and `docs/zh/rules/<rule-name>.md`. Update both rule indexes, `docs/.vitepress/navigation.ts` and the README.

## Testing Guidelines

For each public rule, use `runRuleTests` from `tests/helpers/runRuleTests.ts` to share valid and invalid cases across both linters in `tests/rules/<rule-name>.test.ts`. Assert message IDs, locations, suggestions, and fixed output where applicable. Use `tests/integration/plugin.test.ts` for CLI fixtures and parser-dependent behavior. Vitest has no configured coverage threshold.

## Commits and Pull Requests

Use the `type: summary` style of the initial commit (`chore: init commit`), for example `feat: add return-object-multiline`.

Target `main`. Describe the behavior change, link related issues, and list checks run. For autofix changes, include before-and-after code. Run `format:check`, `lint`, `typecheck`, `docs:typecheck`, `docs:build` and `test` with `pnpm run` in CI order before opening the PR. The test script already builds the plugin.

## Rules

When adding or modifying source code or dotenv files, follow the [comment guidelines](.agents/rules/comments.md) and use the global `$add-comments` skill.
