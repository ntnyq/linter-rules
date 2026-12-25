import { Linter } from 'eslint'
import { describe, it, expect } from 'vitest'
import parserVue from 'vue-eslint-parser'
import { plugin } from '../../src'
import type {
  Options,
  StatementType,
} from '../../src/rules/padding-line-between-statements'
import { runRuleTests } from '../helpers/runRuleTests'

const RULE_NAME = 'padding-line-between-statements'

const ALWAYS: Options = [{ blankLine: 'always', prev: '*', next: '*' }]
const NEVER: Options = [{ blankLine: 'never', prev: '*', next: '*' }]
const TOP_LEVEL: Options = [
  { blankLine: 'always', prev: '*', next: '*', scope: 'top-level' },
]
const NESTED: Options = [
  { blankLine: 'always', prev: '*', next: '*', scope: 'nested' },
]
const CONTROL_FLOW: Options = [
  {
    blankLine: 'always',
    prev: '*',
    next: ['if', 'for', 'while', 'do', 'switch', 'try', 'return', 'throw'],
  },
  {
    blankLine: 'always',
    prev: ['if', 'for', 'while', 'do', 'switch', 'try'],
    next: '*',
  },
]

runRuleTests(RULE_NAME, {
  valid: [
    { code: 'foo(); bar()', options: NESTED },
    { code: 'namespace Api { foo(); bar() }', options: TOP_LEVEL },
    {
      code: 'function run() { foo(); bar() }\n\nrun()',
      options: [
        ...ALWAYS,
        { blankLine: 'any', prev: '*', next: '*', scope: 'nested' },
      ],
    },
    { code: 'foo(); bar()' },
    { code: 'foo(); bar()', options: [] },
    {
      code: 'foo(); bar()',
      options: [{ blankLine: 'any', prev: '*', next: '*' }],
    },
    { code: 'foo();\n\n\nbar()', options: ALWAYS },
    { code: 'foo();\n// comment\nbar()', options: NEVER },
    { code: 'if (ready) run(); else stop()', options: ALWAYS },
    { code: 'for (let i = 0; i < 2; i++) run()', options: ALWAYS },
    { code: 'function run() { return 1 }', options: ALWAYS },
    { code: 'const first = 1\nconst second = 2', options: CONTROL_FLOW },
    { code: 'foo();\n\n// comment\nbar()', options: ALWAYS },
    { code: 'foo();\n/* comment */\n\nbar()', options: ALWAYS },
    { code: 'foo();\n/* multi\n\nline */\nbar()', options: NEVER },
    {
      code: 'const first = 1\nconst second = 2\n\nrun()',
      options: [...ALWAYS, { blankLine: 'any', prev: 'const', next: 'const' }],
    },
    {
      code: 'export const value = 1\nrun()',
      options: [{ blankLine: 'always', prev: 'const', next: '*' }],
    },
    {
      code: 'const value = { ready: true }\nrun()',
      options: [{ blankLine: 'always', prev: 'block-like', next: '*' }],
    },
    {
      code: 'function run() { "not a directive"; next() }',
      options: [{ blankLine: 'always', prev: 'expression', next: '*' }],
    },
  ],
  invalid: [
    {
      code: 'namespace Api { if (ready) {}\nbar() }',
      options: [
        { blankLine: 'always', prev: 'block-like', next: '*', scope: 'nested' },
      ],
      errors: [{ messageId: 'expectedBlankLine', line: 2, column: 1 }],
      output: 'namespace Api { if (ready) {}\n\nbar() }',
    },
    {
      code: 'function run() { foo(); bar() }\nrun()',
      options: TOP_LEVEL,
      errors: [{ messageId: 'expectedBlankLine', line: 2, column: 1 }],
      output: 'function run() { foo(); bar() }\n\nrun()',
    },
    {
      code: 'function run() { foo()\n  bar() }\nrun()',
      options: NESTED,
      errors: [{ messageId: 'expectedBlankLine', line: 2, column: 3 }],
      output: 'function run() { foo()\n\n  bar() }\nrun()',
    },
    {
      code: 'class Api { static { foo()\nbar() } }\n\nrun()',
      options: [
        { blankLine: 'always', prev: '*', next: '*', scope: 'all' },
        { blankLine: 'never', prev: '*', next: '*', scope: 'top-level' },
      ],
      errors: [
        { messageId: 'expectedBlankLine', line: 2, column: 1 },
        { messageId: 'unexpectedBlankLine', line: 4, column: 1 },
      ],
      output: 'class Api { static { foo()\n\nbar() } }\nrun()',
    },
    {
      code: 'switch (x) { case 1: foo()\nbreak\ndefault: bar() }\nrun()',
      options: NESTED,
      errors: [
        { messageId: 'expectedBlankLine', line: 2, column: 1 },
        { messageId: 'expectedBlankLine', line: 3, column: 1 },
      ],
      output: 'switch (x) { case 1: foo()\n\nbreak\n\ndefault: bar() }\nrun()',
    },
    {
      code: 'const run = () => {}\nrun()',
      options: [{ blankLine: 'always', prev: 'block-like', next: '*' }],
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'const run = () => {}\n\nrun()',
    },
    {
      code: 'foo(); bar()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo();\n\n bar()',
    },
    {
      code: '// @ts-expect-error\nfoo(); unknownField()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine', line: 2, column: 8 }],
      output: null,
    },
    {
      code: 'foo();\n// @ts-ignore\nunknownField()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo();\n\n// @ts-ignore\nunknownField()',
    },
    {
      code: 'foo();\nbar()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine', line: 2, column: 1 }],
      output: 'foo();\n\nbar()',
    },
    {
      code: 'foo();\r\nbar()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo();\r\n\r\nbar()',
    },
    ...['\n', '\r\n', '\r', '\u{2028}', '\u{2029}'].map(newline => ({
      code: `foo();${newline}${newline}${newline}  bar()`,
      options: NEVER,
      errors: [{ messageId: 'unexpectedBlankLine' }],
      output: `foo();${newline}  bar()`,
    })),
    {
      code: 'foo(); // trailing\n// leading\nbar()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo(); // trailing\n\n// leading\nbar()',
    },
    {
      code: 'foo(); /* trailing */ bar()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo(); /* trailing */\n\n bar()',
    },
    {
      code: 'foo();\n/* multi\n\nline */\nbar()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo();\n\n/* multi\n\nline */\nbar()',
    },
    {
      code: 'foo();\n\n// comment\n\nbar()',
      options: NEVER,
      errors: [{ messageId: 'unexpectedBlankLine' }],
      output: null,
    },
    {
      code: 'foo();\n// comment\n\nbar()',
      options: NEVER,
      errors: [{ messageId: 'unexpectedBlankLine' }],
      output: 'foo();\n// comment\nbar()',
    },
    {
      code: 'foo();\n\n// comment\nbar()',
      options: NEVER,
      errors: [{ messageId: 'unexpectedBlankLine' }],
      output: 'foo();\n// comment\nbar()',
    },
    {
      code: 'foo()\n;[1].forEach(bar)',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo()\n\n;[1].forEach(bar)',
    },
    {
      code: 'foo()\n\n;[1].forEach(bar)',
      options: NEVER,
      errors: [{ messageId: 'unexpectedBlankLine' }],
      output: 'foo()\n;[1].forEach(bar)',
    },
    {
      code: 'foo()\n;\nbar()',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'foo()\n;\n\nbar()',
    },
    {
      code: 'function run() { const value = 1\nreturn value }',
      options: CONTROL_FLOW,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'function run() { const value = 1\n\nreturn value }',
    },
    {
      code: 'const value = 1\nif (ready) { run() }\nnext()',
      options: CONTROL_FLOW,
      errors: [
        { messageId: 'expectedBlankLine' },
        { messageId: 'expectedBlankLine' },
      ],
      output: 'const value = 1\n\nif (ready) { run() }\n\nnext()',
    },
    {
      code: 'class Api { static { foo()\nbar() } }',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'class Api { static { foo()\n\nbar() } }',
    },
    {
      code: 'type Value = string\ninterface Api {}',
      options: ALWAYS,
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'type Value = string\n\ninterface Api {}',
    },
    {
      code: 'const value = 1\n\nrun()',
      options: [...ALWAYS, ...NEVER],
      errors: [{ messageId: 'unexpectedBlankLine' }],
      output: 'const value = 1\nrun()',
    },
    {
      code: 'switch (value) { case 1: foo()\nbreak\ncase 2: bar()\nbreak }',
      options: [{ blankLine: 'always', prev: '*', next: 'case' }],
      errors: [{ messageId: 'expectedBlankLine' }],
      output: 'switch (value) { case 1: foo()\nbreak\n\ncase 2: bar()\nbreak }',
    },
    {
      code: 'switch (value) { case 1: foo()\nbreak\ndefault: bar()\nbreak }',
      options: [{ blankLine: 'always', prev: '*', next: 'break' }],
      errors: [
        { messageId: 'expectedBlankLine' },
        { messageId: 'expectedBlankLine' },
      ],
      output:
        'switch (value) { case 1: foo()\n\nbreak\ndefault: bar()\n\nbreak }',
    },
  ],
})

// Each selector below must classify a real statement, not just pass schema validation.
const SELECTOR_STATEMENTS: [StatementType, string][] = [
  ['block', '{}'],
  ['block-like', 'if (ready) {}'],
  ['class', 'class Api {}'],
  ['const', 'const value = 1;'],
  ['cjs-export', 'module.exports.value = 1;'],
  ['cjs-export', 'exports["value"] = 1;'],
  ['cjs-import', 'const api = require("api");'],
  ['debugger', 'debugger;'],
  ['directive', '"use strict";'],
  ['do', 'do {} while (ready);'],
  ['empty', ';'],
  ['export', 'export const value = 1;'],
  ['expression', 'foo();'],
  ['for', 'for (const value of values) {}'],
  ['for', 'for (const key in api) {}'],
  ['function', 'function run() {}'],
  ['if', 'if (ready) {}'],
  ['iife', '(function () {})();'],
  ['iife', '(() => {})();'],
  ['iife', '!function () {}();'],
  ['import', 'import api from "api";'],
  ['let', 'let value = 1;'],
  ['multiline-block-like', 'if (ready) {\nrun()\n}'],
  ['multiline-const', 'const value =\n1;'],
  ['multiline-let', 'let value =\n1;'],
  ['multiline-var', 'var value =\n1;'],
  ['multiline-expression', 'foo(\n1\n);'],
  ['singleline-const', 'const value = 1;'],
  ['singleline-let', 'let value = 1;'],
  ['singleline-var', 'var value = 1;'],
  ['switch', 'switch (value) {}'],
  ['throw', 'throw new Error();'],
  ['try', 'try {} catch {}'],
  ['var', 'var value = 1;'],
  ['while', 'while (ready) {}'],
  ['if', 'label: if (ready) {}'],
]

runRuleTests(RULE_NAME, {
  valid: [
    {
      code: 'foo()\nbar()',
      options: [{ blankLine: 'always', prev: 'directive', next: '*' }],
    },
    {
      code: 'foo(); "not a directive"; bar()',
      options: [{ blankLine: 'always', prev: 'directive', next: '*' }],
    },
    {
      code: 'const value = 1\nrun()',
      options: [{ blankLine: 'always', prev: 'multiline-const', next: '*' }],
    },
    {
      code: 'const value = 1\n;[1].forEach(run)',
      options: [{ blankLine: 'always', prev: 'multiline-const', next: '*' }],
    },
    {
      code: 'foo()\n;[1].forEach(run)',
      options: [
        { blankLine: 'always', prev: 'multiline-expression', next: '*' },
      ],
    },
    {
      code: 'const run = () => {}\n;[1].forEach(run)',
      options: [
        { blankLine: 'always', prev: 'multiline-block-like', next: '*' },
      ],
    },
    {
      code: 'const value =\n1;\nrun()',
      options: [{ blankLine: 'always', prev: 'singleline-const', next: '*' }],
    },
  ],
  invalid: [
    ...SELECTOR_STATEMENTS.map(([selector, statement]) => ({
      code: `${statement}\nnext()`,
      options: [{ blankLine: 'always', prev: selector, next: '*' }],
      errors: [{ messageId: 'expectedBlankLine' }],
      output: `${statement}\n\nnext()`,
    })),
    {
      code: 'const value = 1\n;[1].forEach(run)',
      options: [{ blankLine: 'always', prev: 'singleline-const', next: '*' }],
      errors: [{ messageId: 'expectedBlankLine', line: 2, column: 2 }],
      output: 'const value = 1\n\n;[1].forEach(run)',
    },
    {
      code: 'foo()\nlet value = 1\n;[1].forEach(run)',
      options: [{ blankLine: 'always', prev: '*', next: 'singleline-let' }],
      errors: [{ messageId: 'expectedBlankLine', line: 2, column: 1 }],
      output: 'foo()\n\nlet value = 1\n;[1].forEach(run)',
    },
  ],
})

describe('padding-line-between-statements in Vue components', () => {
  it.each([undefined, 'Component.VUE', 'Component.vue'])(
    'preserves the template and only fixes gaps within scripts in %s',
    filename => {
      const code =
        '<script>foo()\n\nnext()</script>\n<template>Hello</template>\n<script setup>bar()</script>'
      const config = {
        files: ['**/*.{js,vue,VUE}'],
        languageOptions: { parser: parserVue },
        plugins: { ntnyq: plugin },
        rules: { [`ntnyq/${RULE_NAME}`]: ['error', ...NEVER] },
      } satisfies Linter.Config
      const result = new Linter().verifyAndFix(code, config, filename)

      expect(result.output).toBe(code.replace('\n\n', '\n'))
      expect(result.messages).toEqual([])
    },
  )

  it('leaves adjacent scripts alone when inserting blank lines', () => {
    const code = '<script>foo()</script><script setup>bar()</script>'
    const result = new Linter().verifyAndFix(code, {
      languageOptions: { parser: parserVue },
      plugins: { ntnyq: plugin },
      rules: { [`ntnyq/${RULE_NAME}`]: ['error', ...ALWAYS] },
    })

    expect(result.output).toBe(code)
    expect(result.messages).toEqual([])
  })

  it('preserves markup omitted from the token stream', () => {
    const code =
      '<script>foo()</script>\n<template>Hello</template>\n<script setup>bar()</script>'
    const parser = {
      parseForESLint(text: string, options: unknown) {
        const result = parserVue.parseForESLint(text, options)
        result.ast.tokens = (result.ast.tokens ?? []).filter(
          token => token.value !== '<script>' && token.value !== '</script>',
        )
        return result
      },
    }
    const result = new Linter().verifyAndFix(code, {
      languageOptions: { parser },
      plugins: { ntnyq: plugin },
      rules: { [`ntnyq/${RULE_NAME}`]: ['error', ...NEVER] },
    })

    expect(result.output).toBe(code)
    expect(result.messages).toEqual([])
  })
})

describe('padding-line-between-statements configuration', () => {
  const linter = new Linter()

  it.each([
    { blankLine: 'always', prev: '*', next: '*', scope: 'block' },
    { blankLine: 'sometimes', prev: '*', next: '*' },
    { blankLine: 'always', prev: 'unknown', next: '*' },
    { blankLine: 'always', prev: [], next: '*' },
    { blankLine: 'always', prev: ['const', 'const'], next: '*' },
    { blankLine: 'always', prev: '*' },
    { blankLine: 'always', prev: '*', next: '*', extra: true },
  ])('rejects invalid options: %j', options => {
    expect(() =>
      linter.verify('foo()', {
        plugins: { ntnyq: plugin },
        rules: { [`ntnyq/${RULE_NAME}`]: ['error', options] },
      }),
    ).toThrow('ntnyq/padding-line-between-statements')
  })

  it('supports with statements in script mode', () => {
    const result = linter.verifyAndFix('with (api) {}\nnext()', {
      languageOptions: { sourceType: 'script' },
      plugins: { ntnyq: plugin },
      rules: {
        [`ntnyq/${RULE_NAME}`]: [
          'error',
          { blankLine: 'always', prev: 'with', next: '*' },
        ],
      },
    })

    expect(result.output).toBe('with (api) {}\n\nnext()')
    expect(result.messages).toEqual([])
  })
})
