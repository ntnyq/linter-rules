---
description: 排查插件加载、规则匹配、解析器与自动修复问题。
---

# 常见问题 {#troubleshooting}

## 检查工具无法加载插件 {#loading}

在使用插件的项目中打印导出的规则名称。

```sh
node --input-type=module -e "import plugin from '@ntnyq/linter-rules'; console.log(Object.keys(plugin.rules))"
```

如果找不到包，请在运行检查工具的项目中[安装插件](/zh/guide/#install)。如果链接了本地仓库，请检查链接路径。缺少 `dist/index.js` 时，请[重新构建插件](/zh/guide/contributing#local-setup)。

## 文件没有触发预期的检查 {#no-report}

- 检查规则前缀是否与 `plugins` 或 `jsPlugins` 中的注册名一致。可以用 `pnpm exec eslint --print-config example.js` 查看 ESLint 对该文件实际使用的配置。
- [no-restricted-bindings](/zh/rules/no-restricted-bindings) 需要非空的 `restrictions` 数组。检查 Vue 脚本时，请在 ESLint 中使用 `vue-eslint-parser`，并确认 `regions` 包含对应的脚本区域。在 Oxlint 中检查 Vue 脚本时，请省略 `regions`，或在同一条限制中同时指定 `"vue-script"` 和 `"vue-script-setup"`。
- [padding-line-between-statements](/zh/rules/padding-line-between-statements) 需要至少一组匹配的语句选择器。后面的配置可以覆盖前面的配置。
- 如果 ESLint 无法解析 TypeScript，请检查[解析器配置](/zh/guide/configuration#typescript)是否匹配当前文件的扩展名。

## 运行 --fix 后仍有报告 {#fixes}

部分修改需要开发者判断。例如，将普通函数改为对象方法后，就无法再用 `new` 调用它。请查看[方法转换选项](/zh/rules/prefer-object-method-syntax)，并在编辑器中检查修复建议。

当两条规则的修复范围重叠时，例如同时修改同一个返回对象的换行，Oxlint 1.99 可能仍会显示修改前的诊断。去掉 `--fix` 再运行一次 Oxlint，即可检查保存后的文件。

如果多次修复后代码在两种格式之间反复切换，请检查规则是否冲突。例如，`object-curly-newline` 的 `"never"` 选项与 `return-object-multiline` 对返回对象的要求冲突。可以改用[兼容的条件配置](/zh/guide/configuration#objects)，同时检查格式化工具是否会把短对象合并为一行。
