import type { Convention } from '../../src/rules/const-naming'
import { runRuleTests } from '../helpers/runRuleTests'

function options<T extends Convention[]>(...conventions: T) {
  return [{ conventions }]
}

const regexp = {
  scope: 'all',
  value: 'regexp',
  format: 'CONSTANT_CASE',
  prefix: 'RE_',
} satisfies Convention
const error = { messageId: 'unexpectedName', line: 1, column: 7 }
const patternError = { messageId: 'patternMismatch', line: 1, column: 7 }

runRuleTests('const-naming', {
  valid: [
    { code: 'declare const foo = 1' },
    {
      code: 'declare namespace Api { namespace Data { const apiVersion = 1 } }',
      options: options({ scope: 'all', format: 'CONSTANT_CASE' }),
    },
    { code: 'const MAX_COUNT = 10, BASE_URL = "url", EMAIL = /@/u' },
    {
      code: 'let maxCount = 1; var min = 0; function f(){const local = true} {const block = null}',
    },
    {
      code: 'const a = [], b = {}, c = () => 1, d = function(){}, e = get(), f = other, g = 1 + 2, h = `hi ${name}`, i = new RegExp("a")',
    },
    {
      code: 'declare const foo: string; const {bar} = obj; const [baz] = arr; for (const key in obj) {} for (const x of xs) {}',
    },
    { code: 'const foo = 1', options: options() },
    {
      code: 'const foo = 1',
      options: options({ scope: 'nested', format: 'PascalCase' }),
    },
    {
      code: 'const skipMe = 1',
      options: options(
        { value: 'number', ignorePattern: '^skip', format: 'CONSTANT_CASE' },
        { format: 'PascalCase' },
      ),
    },
    {
      code: 'const RE_LINE_BREAK = /x/; const data = get()',
      options: options(regexp, { value: 'dynamic', format: 'camelCase' }),
    },
  ],
  invalid: [
    {
      code: 'declare namespace Api { const version = 1 } const foo = 1',
      output: 'declare namespace Api { const version = 1 } const FOO = 1',
      options: options({ scope: 'all', format: 'CONSTANT_CASE' }),
      errors: [{ messageId: 'unexpectedName' }],
    },
    {
      code: 'function f(){const foo = 1; return foo} function g(){const foo = 2; return foo}',
      output:
        'function f(){const FOO = 1; return FOO} function g(){const FOO = 2; return FOO}',
      options: options({ scope: 'nested', format: 'CONSTANT_CASE' }),
      errors: [
        { messageId: 'unexpectedName' },
        { messageId: 'unexpectedName' },
      ],
    },
    {
      code: 'const foo = 1; const Foo = 2',
      output: 'const FOO = 1; const Foo = 2',
      errors: [error, { messageId: 'unexpectedName' }],
    },
    {
      code: 'const foo = 1; export default {foo}',
      output: 'const FOO = 1; export default {foo: FOO}',
      errors: [error],
    },
    {
      code: 'const __proto__ = 1; use({ __proto__ })',
      output: "const PROTO = 1; use({ ['__proto__']: PROTO })",
      errors: [error],
    },
    {
      code: 'const issue = true',
      output: 'const isIssue = true',
      options: options({ format: 'camelCase', prefix: 'is' }),
      errors: [error],
    },
    {
      code: 'const foo = 1; function f(){ function g(){return foo} const Foo = 2; return g() }',
      output:
        'const FOO = 1; function f(){ function g(){return FOO} const Foo = 2; return g() }',
      options: options({ scope: 'all', format: 'CONSTANT_CASE' }),
      errors: [error, { messageId: 'unexpectedName' }],
    },
    {
      code: 'function f(){ const Foo = 2; return foo } const foo = 1',
      output: 'function f(){ const FOO = 2; return foo } const foo = 1',
      options: options({ scope: 'all', format: 'CONSTANT_CASE' }),
      errors: [
        { messageId: 'unexpectedName' },
        { messageId: 'unexpectedName' },
      ],
    },
    ...[
      'function f(){ {const foo = 1; if (x) {var FOO;} } }',
      'try {} catch (FOO) { const foo = 1 }',
    ].map(code => ({
      code,
      options: options({ scope: 'nested', format: 'CONSTANT_CASE' }),
      errors: [{ messageId: 'unexpectedName' }],
      output: null,
    })),
    {
      code: 'const foo = 1; eval("foo")',
      languageOptions: { sourceType: 'script' },
      output: null,
      errors: [error],
    },
    {
      code: 'const foo = 1; (0,eval)("foo")',
      output: 'const FOO = 1; (0,eval)("foo")',
      errors: [error],
    },
    {
      code: 'const foo = 1; function f(){ eval?.("foo") }',
      output: 'const FOO = 1; function f(){ eval?.("foo") }',
      errors: [error],
    },
    ...['active', 'IS_ACTIVE'].map(name => ({
      code: 'const ' + name + ' = true',
      output: 'const isActive = true',
      options: options({ value: 'boolean', format: 'camelCase', prefix: 'is' }),
      errors: [error],
    })),
    {
      code: 'const foo = 1',
      output: 'const _fooValue = 1',
      options: options({ prefix: '_', suffix: 'Value' }),
      errors: [error],
    },
    {
      code: 'const lineBreak = /x/',
      output: 'const RE_LINE_BREAK = /x/',
      options: options({ ...regexp, pattern: '^RE_[A-Z]+(_[A-Z]+)+$' }),
      errors: [error],
    },
    {
      code: 'const x = 1, y = x',
      output: 'const X = 1, y = X',
      errors: [error],
    },
    {
      code: 'const myValue = 1; type T = typeof myValue',
      output: 'const MY_VALUE = 1; type T = typeof MY_VALUE',
      errors: [error],
    },
    {
      code: 'const x = 1',
      output: null,
      options: options({ prefix: '2' }),
      errors: [error],
    },
    ...[
      '1',
      '-1',
      '+1',
      '1n',
      '-1n',
      'true',
      'null',
      '"a"',
      '`a`',
      '/a/u',
      '1 as const',
      '1 satisfies number',
      '(<number>1)!',
    ].map(init => ({
      code: 'const maxCount = ' + init,
      output: 'const MAX_COUNT = ' + init,
      errors: [
        {
          ...error,
          endColumn: 15,
          endLine: 1,
          data: { name: 'maxCount', expected: 'MAX_COUNT' },
        },
      ],
    })),
    {
      code: 'const maxCount: number = 1; function f(){return {maxCount, x: maxCount}}; obj.maxCount',
      output:
        'const MAX_COUNT: number = 1; function f(){return {maxCount: MAX_COUNT, x: MAX_COUNT}}; obj.maxCount',
      errors: [{ ...error, endColumn: 15, endLine: 1 }],
    },
    {
      code: 'const maxCount = 1; function f(maxCount){return maxCount} use(maxCount)',
      output:
        'const MAX_COUNT = 1; function f(maxCount){return maxCount} use(MAX_COUNT)',
      errors: [error],
    },
    ...['lineBreak', 'reLineBreak', 'RE_lineBreak'].map(name => ({
      code: 'const ' + name + ' = /x/',
      output: 'const RE_LINE_BREAK = /x/',
      options: options(regexp, { value: 'literal', format: 'PascalCase' }),
      errors: [error],
    })),
    {
      code: 'const LINE_BREAK = /x/',
      output: 'const lineBreakRegex = /x/',
      options: options({ format: 'camelCase', suffix: 'Regex' }),
      errors: [error],
    },
    {
      code: 'const myList = []',
      output: 'const my_list = []',
      options: options({ value: ['array', 'object'], format: 'snake_case' }),
      errors: [error],
    },
    {
      code: 'const getUser = () => 1',
      output: 'const GetUser = () => 1',
      options: options({ value: 'function', format: 'PascalCase' }),
      errors: [error],
    },
    {
      code: 'const USER_INFO = load()',
      output: 'const userInfo = load()',
      options: options({ value: 'dynamic', format: 'camelCase' }),
      errors: [error],
    },
    {
      code: '{const x = 1}',
      output: '{const X = 1}',
      options: options({ scope: 'nested', format: 'CONSTANT_CASE' }),
      errors: [{ ...error, column: 8 }],
    },
    {
      code: 'const foo = 1',
      options: options({ pattern: '^X' }),
      output: null,
      errors: [patternError],
    },
    {
      code: 'const space = /x/',
      options: options({ ...regexp, pattern: '^RE_[A-Z]+(_[A-Z]+)+$' }),
      output: null,
      errors: [patternError],
    },
    {
      code: 'const foo = 1',
      options: [{ fix: false }],
      output: null,
      errors: [error],
    },
    {
      code: 'export const foo = 1',
      output: null,
      errors: [{ ...error, column: 14 }],
    },
    {
      code: 'const CLASS = 1',
      options: options({ format: 'camelCase' }),
      output: null,
      errors: [error],
    },
    ...[
      'const foo = 1; const FOO = 2',
      'const foo = 1; use(FOO)',
      'const foo = 1; function f(FOO){return foo}',
      'const foo = 1; export {foo}',
      'const foo = 1; export {foo as value}',
      'const foo = 1; (eval as any)("foo")',
      'const foo = 1; function f(){ eval!("foo") }',
      'const foo = 1; foo++',
      'const foo = 1; ({foo} = obj)',
      'const foo = 1; eval("foo")',
      'const foo = 1; function f(){return FOO}',
    ].map(code => ({ code, output: null, errors: [error] })),
  ],
})
