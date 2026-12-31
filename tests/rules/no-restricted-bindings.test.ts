import { Linter } from 'eslint'
import { describe, it, expect } from 'vitest'
import parserVue from 'vue-eslint-parser'
import { plugin } from '../../src'
import type { Options } from '../../src/rules/no-restricted-bindings'
import { runRuleTests } from '../helpers/runRuleTests'

const RULE_NAME = 'no-restricted-bindings'

const topLevel: Options[0] = { restrictions: [{ names: ['error'] }] }
const allScopes: Options[0] = {
  restrictions: [{ names: ['error'], scope: 'all' }],
}
const exceptCatch: Options[0] = {
  restrictions: [
    { names: ['error'], scope: 'all', except: ['catch-parameter'] },
  ],
}
const setupOnly: Options[0] = {
  restrictions: [{ names: ['error'], regions: ['vue-script-setup'] }],
}

runRuleTests(RULE_NAME, {
  valid: [
    { code: 'const error = 1' },
    { code: 'const error = 1', options: [{ restrictions: [] }] },
    ...[
      'const Error = 1; const requestError = 2',
      'const { error: requestError } = response',
      'import { error as logError } from "logger"',
      'const state = { error: 1 }; state.error = 2',
      'const state = { error() {}, get error() { return 1 } }',
      'error = 1; console.log(error)',
      'error: while (true) { break error }',
      'export { requestError as error }',
      'export { error } from "logger"',
      'export * as error from "logger"',
      'type error = string',
      'interface error { error: string }',
      'function run<error>() {}',
      'type Fn = <error>(value: error) => error',
      'type Fn = (error: string) => void',
      'type Constructor = new (error: string) => object',
      'interface Api { (error: string): void; new (error: string): object; run(error: string): void }',
      'interface Api { [error: string]: unknown }',
      'type Conditional<T> = T extends infer error ? error : never',
      'type Mapped = { [error in "a" | "b"]: string }',
      'declare function run(error: string): void',
      'abstract class Api { abstract run(error: string): void }',
      'import type error from "logger"',
      'import type { error } from "logger"',
      'import type * as error from "logger"',
      'import { type error } from "logger"',
      'import type error = require("logger")',
      'enum Status { error }',
      'declare module "error" {}',
      'type Value = error.nested',
      'class Api { error = 1; errorMethod() {} }',
    ].map(code => ({
      code,
      options: [allScopes],
    })),
    ...[
      'function run(error: unknown) { const requestError = error }',
      'function run() { const error = 1 }',
      '{ const error = 1 }',
      'for (let error = 0; error < 1; error++) {}',
      'try {} catch (error) {}',
      'const run = function error() {}',
      'const Api = class error {}',
      'namespace Api.error {}',
    ].map(code => ({
      code,
      options: [topLevel],
    })),
    ...[
      'try {} catch (error) { console.log(error) }',
      'try {} catch ({ error }) {}',
      'try {} catch ({ cause: { error = 1 } }) {}',
      'try {} catch ([...error]) {}',
    ].map(code => ({
      code,
      options: [exceptCatch],
    })),
    {
      code: 'class error {}',
      options: [{ restrictions: [{ names: ['error'], scope: 'nested' }] }],
    },
    { code: 'const error = 1', options: [setupOnly] },
    {
      code: 'function run(this: object) {}',
      options: [{ restrictions: [{ names: ['this'], scope: 'all' }] }],
    },
  ],
  invalid: [
    {
      code: 'export namespace error.mid.end {}',
      options: [topLevel],
      errors: [
        {
          messageId: 'restrictedBinding',
          line: 1,
          column: 18,
          endColumn: 23,
          data: {
            name: 'error',
            region: 'script',
            scope: 'top-level',
            message: '',
          },
        },
      ],
    },
    {
      code: 'namespace Api.error.error {}',
      options: [{ restrictions: [{ names: ['error'], scope: 'nested' }] }],
      errors: [
        { messageId: 'restrictedBinding', column: 15, endColumn: 20 },
        { messageId: 'restrictedBinding', column: 21, endColumn: 26 },
      ],
    },
    ...[
      'const error = 1; console.log(error, error)',
      'let error: string',
      'var error',
      'const { error } = response',
      'const { cause: { error = 1 } } = response',
      'const { ...error } = response',
      'const [error = 1] = response',
      'const [...error] = response',
      'const { cause: error } = response',
      'import error from "logger"',
      'import * as error from "logger"',
      'import { error } from "logger"',
      'import { log as error } from "logger"',
      'import error = require("logger")',
      'function error() {}',
      'class error {}',
      'enum error { Failure }',
      'namespace error { export const code = 1 }',
      'declare const error: unknown',
      'declare function error(): void',
      'export default function error() {}',
      'export default class error {}',
      'if (ready) { var error = 1 }',
      'for (var error of errors) {}',
      'try {} catch (cause) { var error = cause }',
      'interface error {}; const error = 1',
    ].map(code => ({
      code,
      options: [topLevel],
      errors: [{ messageId: 'restrictedBinding' }],
    })),
    ...[
      'function run(error: unknown) {}',
      'function run({ error = 1 }) {}',
      'function run() { let error }',
      'const run = function error() {}',
      'const Api = class error {}',
      'promise.catch(error => {})',
      'promise.then(onSuccess, error => {})',
      'try {} catch (cause) { const error = cause }',
      'try {} catch ({ error: cause }) { let error }',
      'class Api { static { const error = 1 } }',
      'class Api { constructor(public error: string) {} }',
      '{ let error }',
      'for (const error of errors) {}',
      'function run() { class error {} }',
    ].map(code => ({
      code,
      options: [exceptCatch],
      errors: [{ messageId: 'restrictedBinding' }],
    })),
    {
      code: 'try {} catch ({ cause: { error } }) {}',
      options: [allScopes],
      errors: [{ messageId: 'restrictedBinding' }],
    },
    {
      code: 'class error {}',
      options: [allScopes],
      errors: [{ messageId: 'restrictedBinding' }],
    },
    {
      code: 'const error = 1; function run(error: unknown) { { const error = 2 } }',
      options: [{ restrictions: [{ names: ['error'], scope: 'nested' }] }],
      errors: [
        { messageId: 'restrictedBinding' },
        { messageId: 'restrictedBinding' },
      ],
    },
    {
      code: 'var error = 1; var error = 2',
      options: [topLevel],
      errors: [
        { messageId: 'restrictedBinding' },
        { messageId: 'restrictedBinding' },
      ],
    },
    {
      code: 'class error {} namespace error { export const code = 1 }',
      options: [allScopes],
      errors: [
        { messageId: 'restrictedBinding' },
        { messageId: 'restrictedBinding' },
      ],
    },
    {
      code: 'const error = 1; const data = 2',
      options: [{ restrictions: [{ names: ['error', 'data'] }] }],
      errors: [
        { messageId: 'restrictedBinding' },
        { messageId: 'restrictedBinding' },
      ],
    },
    {
      code: 'const error: string = "failure"',
      options: [
        {
          restrictions: [
            {
              names: ['error'],
              regions: ['vue-script-setup'],
              message: 'Wrong region.',
            },
            { names: ['error'], message: 'Use requestError.' },
            { names: ['error'], scope: 'all', message: 'Later restriction.' },
          ],
        },
      ],
      errors: [
        {
          messageId: 'restrictedBinding',
          line: 1,
          column: 7,
          endLine: 1,
          endColumn: 12,
          data: {
            name: 'error',
            message: ' Use requestError.',
            region: 'script',
            scope: 'top-level',
          },
        },
      ],
    },
    {
      code: 'try {} catch (error) {}',
      options: [
        {
          restrictions: [
            ...exceptCatch.restrictions,
            { names: ['error'], scope: 'all', message: 'No exceptions here.' },
          ],
        },
      ],
      errors: [
        {
          messageId: 'restrictedBinding',
          data: {
            name: 'error',
            message: ' No exceptions here.',
            region: 'script',
            scope: 'nested',
          },
        },
      ],
    },
  ],
})

describe('no-restricted-bindings configuration', () => {
  const linter = new Linter()

  function verifyVue(code: string, options: Options[0], filename = 'App.vue') {
    return linter.verify(
      code,
      {
        files: ['**/*.{js,vue}'],
        languageOptions: { parser: parserVue },
        plugins: { ntnyq: plugin },
        rules: { [`ntnyq/${RULE_NAME}`]: ['error', options] },
      },
      filename,
    )
  }

  it('reports setup bindings with all three regions enabled', () => {
    expect(
      verifyVue('<script setup>const error = 0</script>', {
        restrictions: [
          {
            names: ['error'],
            regions: ['script', 'vue-script', 'vue-script-setup'],
          },
        ],
      }),
    ).toMatchObject([
      {
        messageId: 'restrictedBinding',
        message:
          "Binding 'error' is not allowed in the top-level scope of vue-script-setup.",
        line: 1,
        column: 21,
        endColumn: 26,
      },
    ])
  })

  it('matches each declaration against its own script block', () => {
    const code =
      '<script>const error = 0</script>\n<script setup>const data = 1</script>'
    expect(verifyVue(code, setupOnly)).toEqual([])
    expect(
      verifyVue(code, {
        restrictions: [
          { names: ['error', 'data'], regions: ['script'] },
          {
            names: ['error', 'data'],
            regions: ['vue-script'],
            message: 'Regular.',
          },
          { names: ['data'], regions: ['vue-script-setup'], message: 'Setup.' },
        ],
      }).map(item => item.message),
    ).toEqual([
      "Binding 'error' is not allowed in the top-level scope of vue-script. Regular.",
      "Binding 'data' is not allowed in the top-level scope of vue-script-setup. Setup.",
    ])
  })

  it('uses parser services for anonymous Vue documents and plain scripts', () => {
    expect(
      verifyVue('<script>const error = 1</script>', topLevel, 'index.js'),
    ).toMatchObject([
      {
        message:
          "Binding 'error' is not allowed in the top-level scope of vue-script.",
      },
    ])
    expect(verifyVue('const error = 1', topLevel, 'index.js')).toMatchObject([
      {
        message:
          "Binding 'error' is not allowed in the top-level scope of script.",
      },
    ])
  })

  it.each(['module', 'script', 'commonjs'] as const)(
    "supports ESLint's default parser in %s mode",
    sourceType => {
      const messages = linter.verify('var error = 1; class data {}', {
        languageOptions: { sourceType },
        plugins: { ntnyq: plugin },
        rules: {
          [`ntnyq/${RULE_NAME}`]: [
            'error',
            { restrictions: [{ names: ['error', 'data'] }] },
          ],
        },
      })

      expect(messages.map(message => message.messageId)).toEqual([
        'restrictedBinding',
        'restrictedBinding',
      ])
    },
  )

  it.each([
    { restrictions: [{ names: [] }] },
    { restrictions: [{ names: [''] }] },
    { restrictions: [{ names: ['error', 'error'] }] },
    { restrictions: [{ names: ['error'], scope: 'function' }] },
    { restrictions: [{ names: ['error'], regions: [] }] },
    { restrictions: [{ names: ['error'], regions: ['template'] }] },
    { restrictions: [{ names: ['error'], except: ['parameter'] }] },
    { restrictions: [{ names: ['error'], message: 123 }] },
    { restrictions: [{ names: ['error'], scopes: ['all'] }] },
    { restrictions: [{ scope: 'all' }] },
    { restrictions: [], unknown: true },
  ])('rejects invalid configuration: %j', options => {
    expect(() =>
      linter.verify('', {
        plugins: { ntnyq: plugin },
        rules: { [`ntnyq/${RULE_NAME}`]: ['error', options] },
      }),
    ).toThrow('ntnyq/no-restricted-bindings')
  })

  it('keeps configured global names without declarations out of diagnostics', () => {
    const messages = linter.verify('console.log(error)', {
      languageOptions: { globals: { error: 'readonly' } },
      plugins: { ntnyq: plugin },
      rules: { [`ntnyq/${RULE_NAME}`]: ['error', allScopes] },
    })

    expect(messages).toEqual([])
  })
})
