import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import parserTypeScript from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import parserVue from 'vue-eslint-parser'

const cliTestTimeout = 30_000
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
    filename: 'disabled-duplicate.ts',
    linterOptions: { reportUnusedDisableDirectives: 'off' } as const,
    rules: { 'ntnyq/merge-exports': 'error' } satisfies Linter.RulesRecord,
    code: "// eslint-disable-next-line ntnyq/merge-exports\nexport {\n  a, a\n} from 'm'",
    output:
      "// eslint-disable-next-line ntnyq/merge-exports\nexport {\n  a, a\n} from 'm'",
    remaining: [],
  },
  {
    filename: 'disabled-named.ts',
    linterOptions: { reportUnusedDisableDirectives: 'off' } as const,
    rules: { 'ntnyq/merge-exports': 'error' } satisfies Linter.RulesRecord,
    code: "export { a } from 'm'\nexport { b } from 'm'\n/* eslint-disable ntnyq/merge-exports */\nrun()\nexport { c } from 'm'",
    output:
      "export { a, b } from 'm'\n/* eslint-disable ntnyq/merge-exports */\nrun()\nexport { c } from 'm'",
    remaining: [],
  },
  {
    filename: 'disabled-middle-star.ts',
    rules: { 'ntnyq/merge-exports': 'error' } satisfies Linter.RulesRecord,
    code: "export * from 'm'\n// eslint-disable-next-line ntnyq/merge-exports\nexport * from 'm'\nexport * from 'm'",
    output:
      "export * from 'm'\n// eslint-disable-next-line ntnyq/merge-exports\nexport * from 'm'",
    remaining: ['This star export is repeated.'],
  },
  {
    filename: 'disabled-star.ts',
    rules: { 'ntnyq/merge-exports': 'error' } satisfies Linter.RulesRecord,
    code: "export * from 'a'\n/* eslint-disable ntnyq/merge-exports */\nrun()\nexport * from 'a'",
    output:
      "export * from 'a'\n/* eslint-disable ntnyq/merge-exports */\nrun()\nexport * from 'a'",
    remaining: ['This star export is repeated.'],
  },
  {
    filename: 'disabled-first-star.ts',
    rules: { 'ntnyq/merge-exports': 'error' } satisfies Linter.RulesRecord,
    linterOptions: { reportUnusedDisableDirectives: 'off' } as const,
    code: "// eslint-disable-next-line ntnyq/merge-exports\nexport * from 'a'\nexport { x } from 'b'\nexport * from 'a'\nexport { y } from 'b'",
    firstPass:
      "// eslint-disable-next-line ntnyq/merge-exports\nexport * from 'a'\nexport { x, y } from 'b'\nexport * from 'a'",
    output:
      "// eslint-disable-next-line ntnyq/merge-exports\nexport * from 'a'\nexport { x, y } from 'b'",
    remaining: [],
  },
  {
    filename: 'exports.ts',
    overlap: 'Combine these named exports into one declaration.',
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
    filename: 'StarExports.vue',
    overlap: 'This star export is repeated.',
    rules: { 'ntnyq/merge-exports': 'error' } satisfies Linter.RulesRecord,
    code: "<script>export * from 'a'\nexport * from 'a'</script>",
    output: "<script>export * from 'a'</script>",
    remaining: [],
  },
  {
    filename: 'NamedExports.vue',
    rules: { 'ntnyq/merge-exports': 'error' } satisfies Linter.RulesRecord,
    code: "<script>export { a } from 'm'\nexport { b } from 'm'\n</script>",
    output: "<script>export { a, b } from 'm'\n</script>",
    remaining: [],
  },
  {
    filename: 'Component.vue',
    code: '<script lang="ts">const value = 1</script>\n<script setup lang="ts">const error = 1\nrun(error)</script>',
    output:
      '<script lang="ts">const value = 1</script>\n<script setup lang="ts">const error = 1\n\nrun(error)</script>',
    eslintRemaining: [
      "Binding 'error' is not allowed in the top-level scope of vue-script-setup.",
    ],
    remaining: [
      "Binding 'error' is not allowed in the top-level scope of vue.",
    ],
  },
  {
    filename: 'Bindings.vue',
    rules: {
      'ntnyq/no-restricted-bindings': [
        'error',
        {
          restrictions: [
            { names: ['data', 'error'], regions: ['script'] },
            { names: ['data'], regions: ['vue-script'], message: 'Regular.' },
            {
              names: ['error'],
              regions: ['vue-script-setup'],
              message: 'Setup.',
            },
            { names: ['data'], regions: ['vue-script', 'vue-script-setup'] },
            {
              names: ['error'],
              regions: ['script', 'vue-script', 'vue-script-setup'],
            },
          ],
        },
      ],
    } satisfies Linter.RulesRecord,
    code: '<script>const data = 1</script>\n<script setup>const error = 0</script>',
    output:
      '<script>const data = 1</script>\n<script setup>const error = 0</script>',
    eslintRemaining: [
      "Binding 'data' is not allowed in the top-level scope of vue-script. Regular.",
      "Binding 'error' is not allowed in the top-level scope of vue-script-setup. Setup.",
    ],
    remaining: [
      "Binding 'data' is not allowed in the top-level scope of vue.",
      "Binding 'error' is not allowed in the top-level scope of vue.",
    ],
  },
])(
  'applies the same fixes with the built plugin in $filename',
  ({
    filename,
    code,
    output,
    remaining,
    eslintRemaining = remaining,
    linterOptions = {},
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
      linterOptions,
      plugins: { ntnyq: plugin },
      rules,
    }
    const eslint = new Linter().verifyAndFix(code, config, { filename })
    expect(eslint.messages.map(message => message.message)).toEqual(
      eslintRemaining,
    )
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
  cliTestTimeout,
)

it(
  'keeps the unused directive warning with ESLint --fix-type',
  () => {
    const directory = mkdtempSync(join(tmpdir(), 'linter-rules-'))
    try {
      const file = join(directory, 'exports.js')
      const prefix =
        "// eslint-disable-next-line ntnyq/merge-exports\nexport { a } from 'm'\n"
      writeFileSync(
        file,
        prefix + "export { b } from 'm'\nexport { c } from 'm'",
      )
      writeFileSync(
        join(directory, 'eslint.config.mjs'),
        `import plugin from ${JSON.stringify(entry.href)}
      export default [{
        plugins: { ntnyq: plugin },
        rules: { 'ntnyq/merge-exports': 'error' },
        linterOptions: { reportUnusedDisableDirectives: 'warn' },
      }]`,
      )
      const eslint = fileURLToPath(
        new URL('../../node_modules/eslint/bin/eslint.js', import.meta.url),
      )
      const result = spawnSync(
        process.execPath,
        [
          eslint,
          '--fix',
          '--fix-type',
          'problem,suggestion,layout',
          '--format=json',
          '.',
        ],
        { cwd: directory, encoding: 'utf8' },
      )
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
      expect(readFileSync(file, 'utf8')).toBe(
        prefix + "export { b, c } from 'm'",
      )
      expect(JSON.parse(result.stdout)).toContainEqual(
        expect.objectContaining({
          filePath: expect.stringMatching(/exports\.js$/u),
          messages: [
            expect.objectContaining({
              ruleId: null,
              line: 1,
              severity: 1,
              message: expect.stringContaining(
                'Unused eslint-disable directive',
              ),
            }),
          ],
        }),
      )
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  },
  cliTestTimeout,
)
