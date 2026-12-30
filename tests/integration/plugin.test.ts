import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import parserTypeScript from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import parserVue from 'vue-eslint-parser'

const entry = new URL('../../dist/index.js', import.meta.url)
const oxlint = fileURLToPath(
  new URL('../../node_modules/oxlint/bin/oxlint', import.meta.url),
)
const { default: plugin }: typeof import('../../src') = await import(entry.href)

const baseRules = {
  'ntnyq/indent-unindent': 'error',
  'ntnyq/no-explicit-void-return-type': 'error',
  'ntnyq/no-restricted-bindings': [
    'error',
    { restrictions: [{ names: ['error'], scope: 'all' }] },
  ],
  'ntnyq/object-curly-newline': ['error', { consistent: true }],
  'ntnyq/padding-line-between-statements': [
    'error',
    { blankLine: 'always', prev: ['const', 'block-like'], next: '*' },
  ],
  'ntnyq/prefer-newline-after-file-header': 'error',
  'ntnyq/prefer-object-method-syntax': ['error', { fix: true }],
  'ntnyq/return-object-multiline': 'error',
} satisfies Linter.RulesRecord

it.each([
  {
    filename: 'exports.ts',
    firstPass:
      "export { x } from 'm'\nexport type { A } from 'm'\nexport type { B } from 'm'\nexport { y } from 'm'\nexport type { C } from 'm'",
    rules: {
      'ntnyq/separate-type-exports': 'error',
      'ntnyq/merge-exports': 'error',
    } satisfies Linter.RulesRecord,
    code: "export { x, type A } from 'm'\nexport type { B } from 'm'\nexport { y, type C } from 'm'",
    output: "export { x, y } from 'm'\nexport type { A, B, C } from 'm'",
    remaining: [],
  },
  {
    filename: 'Tags.tsx',
    rules: { 'ntnyq/const-naming': 'error' } satisfies Linter.RulesRecord,
    code: 'const Button = "button"; const view = <Button />',
    output: 'const Button = "button"; const view = <Button />',
    remaining: ["Expected constant 'Button' to be named 'BUTTON'."],
  },
  {
    filename: 'api.d.ts',
    rules: { 'ntnyq/const-naming': 'error' } satisfies Linter.RulesRecord,
    code: 'const apiVersion = 1',
    output: 'const apiVersion = 1',
    remaining: [],
  },
  {
    filename: 'conflict.ts',
    rules: {
      'ntnyq/const-naming': [
        'error',
        { conventions: [{ scope: 'all', format: 'CONSTANT_CASE' }] },
      ],
    } satisfies Linter.RulesRecord,
    code: 'const foo = 1; function f(){ function g(){return foo} const Foo = 2; return g() }',
    output:
      'const FOO = 1; function f(){ function g(){return FOO} const Foo = 2; return g() }',
    remaining: ["Expected constant 'Foo' to be named 'FOO'."],
  },
  {
    filename: 'Template.vue',
    rules: { 'ntnyq/const-naming': 'error' } satisfies Linter.RulesRecord,
    code: '<script setup lang="ts">const foo = 1</script>\n<template>{{ foo }}</template>',
    output:
      '<script setup lang="ts">const foo = 1</script>\n<template>{{ foo }}</template>',
    remaining: ["Expected constant 'foo' to be named 'FOO'."],
  },
  {
    filename: 'constants.ts',
    rules: { 'ntnyq/const-naming': 'error' } satisfies Linter.RulesRecord,
    code: 'const maxCount: number = 10 as const\nconst options = { maxCount }\nfunction read() { return maxCount }',
    output:
      'const MAX_COUNT: number = 10 as const\nconst options = { maxCount: MAX_COUNT }\nfunction read() { return MAX_COUNT }',
    remaining: [],
  },
  {
    filename: 'bigint.ts',
    rules: { 'ntnyq/no-bigint-syntax': 'error' } satisfies Linter.RulesRecord,
    code: "type Id = 9007199254740993n\nconst isId = typeof id === 'bigint'",
    output: "type Id = 9007199254740993n\nconst isId = typeof id === 'bigint'",
    remaining: [
      'Use number instead of bigint.',
      'Unexpected bigint type check.',
    ],
  },
  {
    filename: 'client.ts',
    rules: {
      'ntnyq/prefer-newline-after-file-header': 'error',
      'ntnyq/require-top-level-jsdoc': 'error',
    } satisfies Linter.RulesRecord,
    code: '/** @file API */\n/** Client. */ @sealed\nexport class Client {}\nconst timeout = 5000',
    output:
      '/** @file API */\n\n/**\n * Client.\n */\n@sealed\nexport class Client {}\nconst timeout = 5000',
    remaining: ['Top-level declarations must have a JSDoc comment.'],
  },
  {
    filename: 'directive.ts',
    rules: {
      'ntnyq/object-curly-newline': ['error', 'always'],
      'ntnyq/return-object-multiline': 'error',
    } satisfies Linter.RulesRecord,
    code: '// @ts-expect-error\nexport const value = () => ({ field: unknownField })\n',
    output:
      '// @ts-expect-error\nexport const value = () => ({ field: unknownField })\n',
    remaining: [
      'Returned objects must use multiline formatting with each property on a separate line.',
      'Expected a line break after this opening brace.',
      'Expected a line break before this closing brace.',
    ],
  },
  {
    filename: 'opening-break.ts',
    code: 'const f = () => ({\nx: 1})',
    output: 'const f = () => ({\nx: 1\n})',
    overlap: 'Unexpected line break after this opening brace.',
    remaining: [],
  },
  {
    filename: 'closing-break.ts',
    code: 'const f = () => ({x: 1\n})',
    output: 'const f = () => ({\nx: 1\n})',
    overlap: 'Unexpected line break before this closing brace.',
    remaining: [],
  },
  {
    filename: 'array.ts',
    rules: {
      'ntnyq/object-curly-newline': [
        'error',
        {
          ObjectExpression: {
            nested: true,
            arrayElement: true,
            consistent: true,
          },
        },
      ],
    } satisfies Linter.RulesRecord,
    code: 'const list = [1, { id: 2 }, { meta: { id: 3 } }]',
    output: 'const list = [1, {\nid: 2\n}, {\nmeta: {\nid: 3\n}\n}]',
    remaining: [],
  },
  {
    filename: 'options.ts',
    rules: {
      'ntnyq/object-curly-newline': 'error',
    } satisfies Linter.RulesRecord,
    code: "createEditorCore({ markdown: '# 草稿' })\nconst {\n  title}: { title: string } = options",
    output:
      "createEditorCore({\nmarkdown: '# 草稿'\n})\nconst {title}: { title: string } = options",
    remaining: [],
  },
  {
    filename: 'api.ts',
    code: '/** @file API */\nconst text = unindent`hello`\nfunction clean(): void {}\nconst api = { clean: () => {} }\nfunction get() { return { text, api } }',
    output:
      '/** @file API */\n\nconst text = unindent`\n  hello\n`\n\nfunction clean() {}\n\nconst api = { clean() {} }\n\nfunction get() { return {\ntext,\napi\n} }',
    remaining: [],
  },
  {
    filename: 'namespace.ts',
    code: 'namespace Api { const error = 1\nif (error) {}\nrun(error) }',
    output: 'namespace Api { const error = 1\n\nif (error) {}\n\nrun(error) }',
    remaining: [
      "Binding 'error' is not allowed in the nested scope of script.",
    ],
  },
  {
    filename: 'qualified-namespace.ts',
    code: 'namespace Api { export namespace error.sub {} }',
    output: 'namespace Api { export namespace error.sub {} }',
    remaining: [
      "Binding 'error' is not allowed in the nested scope of script.",
    ],
  },
  {
    filename: 'Component.vue',
    code: '<script lang="ts">const value = 1</script>\n<script setup lang="ts">const error = 1\nrun(error)</script>',
    output:
      '<script lang="ts">const value = 1</script>\n<script setup lang="ts">const error = 1\n\nrun(error)</script>',
    remaining: [],
  },
])(
  'applies the same fixes with the built plugin in $filename',
  ({
    filename,
    code,
    output,
    remaining,
    overlap,
    firstPass,
    rules = baseRules,
  }) => {
    const languageOptions = filename.endsWith('.vue')
      ? { parser: parserVue, parserOptions: { parser: parserTypeScript } }
      : { parser: parserTypeScript }
    const config = {
      files: ['**/*.{ts,tsx,vue}'],
      languageOptions,
      plugins: { ntnyq: plugin },
      rules,
    }
    const eslint = new Linter().verifyAndFix(code, config, { filename })
    expect(eslint.messages.map(message => message.message)).toEqual(remaining)
    expect(eslint.output).toBe(output)

    const directory = mkdtempSync(join(tmpdir(), 'linter-rules-'))
    try {
      const file = join(directory, filename)
      writeFileSync(file, code)
      writeFileSync(
        join(directory, 'oxlint.json'),
        JSON.stringify({
          plugins: [],
          jsPlugins: [{ name: 'ntnyq', specifier: fileURLToPath(entry) }],
          categories: { correctness: 'off' },
          rules,
        }),
      )
      function lint(...flags: string[]) {
        const result = spawnSync(
          process.execPath,
          [oxlint, '-c', 'oxlint.json', ...flags, '--format=json', filename],
          { cwd: directory, encoding: 'utf8' },
        )
        expect(result.stderr).toBe('')
        const { diagnostics }: { diagnostics: { message: string }[] } =
          JSON.parse(result.stdout)
        expect(result.status).toBe(diagnostics.length ? 1 : 0)
        return diagnostics.map(diagnostic => diagnostic.message)
      }

      // Oxlint applies overlapping fixes in successive CLI runs.
      const messages = lint('--fix')
      expect(readFileSync(file, 'utf8')).toBe(firstPass ?? output)
      const finalMessages = firstPass ? lint('--fix') : messages
      expect(readFileSync(file, 'utf8')).toBe(output)
      // Oxlint can retain a diagnostic for an overlapping edit even when
      // the other fix has already resolved it. Verify the file on disk.
      expect(finalMessages).toEqual(
        overlap && finalMessages.length ? [overlap] : remaining,
      )
      expect(lint()).toEqual(remaining)
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  },
)
