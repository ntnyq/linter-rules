---
description: 在本地构建插件、迁移规则、测试两种检查工具并预览文档。
---

# 参与开发 {#contributing}

## 本地开发 {#local-setup}

使用 Node.js LTS 和 `package.json` 中指定的 pnpm 版本。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm run build
```

构建命令将插件和类型声明写入 `dist/`。开发时可用 `pnpm run dev` 监听源码变化并重新构建插件。

要在与仓库同级的 ESLint 或 Oxlint 项目中测试本地构建，请在该项目中运行以下命令。仓库位于其他目录时，请调整相对路径。

```sh
pnpm add -D @ntnyq/linter-rules@link:../linter-rules
```

## 工作区 {#workspace}

pnpm 工作区中的三个项目共用一份锁文件。

| 目录     | 项目                        | 用途                                                          |
| -------- | --------------------------- | ------------------------------------------------------------- |
| `.`      | `@ntnyq/linter-rules`       | 使用 TypeScript 7 构建并发布插件。                            |
| `docs/`  | `@ntnyq/linter-rules-docs`  | 构建英文和简体中文 VitePress 文档站。                         |
| `tests/` | `@ntnyq/linter-rules-tests` | 为 `@typescript-eslint/parser` 提供 TypeScript 6 编译器 API。 |

## 迁移计划 {#migration-plan}

从 [eslint-plugin-ntnyq](https://github.com/ntnyq/eslint-plugin-ntnyq) 迁移规则时，保留规则 ID、选项和消息 ID。原插件可以通过 `plugin.rules` 复用已迁移的规则。剩余的候选规则为 `no-duplicate-exports` 和 `no-member-accessibility`。

ESLint 使用 `vue-eslint-parser` 时，[no-restricted-bindings](/zh/rules/no-restricted-bindings) 可区分 `<script>` 和 `<script setup>`。在 Oxlint 中检查 Vue 脚本时，请省略 `regions`，或在同一条限制中同时指定 `"vue-script"` 和 `"vue-script-setup"`。

## 添加规则 {#new-rule}

1. 在 `src/rules/<rule-name>.ts` 中使用 [oxlint-plugin-kit](https://github.com/ntnyq/oxlint-plugin-kit) 的 `defineTypedRule` 或 `defineTypedRuleFromSchema` 定义规则。仅供该规则使用的辅助函数放在同一文件中。
2. 在 `src/rules/index.ts` 注册规则，并更新 `tests/index.test.ts` 的公共导出测试。Oxlint 在构建前直接加载 `src/index.ts`，因此 `src/` 下的相对导入路径需写明 `.ts` 扩展名。
3. 在 `tests/rules/<rule-name>.test.ts` 中调用 `tests/helpers/runRuleTests.ts` 导出的 `runRuleTests`，让两种检查工具运行相同的测试用例。覆盖有效和无效输入、报告位置、消息、建议与修复结果。在 `tests/integration/plugin.test.ts` 中加载构建后的插件，比较两种工具对 TypeScript 命名空间和 Vue 脚本块的修复结果。
4. [编写中英文规则文档](#documentation)。

## 文档维护 {#documentation}

编辑时运行 `pnpm run docs:dev` 预览文档。添加规则时，在 `docs/rules/` 和 `docs/zh/rules/` 中说明选项，展示修改前后的代码差异。同步更新[英文规则概览](/rules/)、[简体中文规则概览](/zh/rules/)、`docs/.vitepress/navigation.ts` 中的侧边栏和 README。

运行 `pnpm run docs:check` 检查规则文档的完整性和示例。要预览生产版本，先运行 `pnpm run docs:build`，再运行 `pnpm run docs:preview` 查看 `docs/.vitepress/dist/` 中的构建结果。

## 提交前检查 {#checks}

提交前在仓库根目录运行以下命令。`pnpm run test` 会先构建插件，再运行 Vitest。

```sh
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run docs:typecheck
pnpm run docs:build
pnpm run test
```
