import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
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

const esmatch = [
  {
    fix: false,
    analysis: {
      unresolved: 'dynamic',
      constantPattern: '^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$',
    },
    conventions: [
      { ...regexp, value: ['regexp', 'regexp-constructor'], static: true },
      {
        scope: 'all',
        static: true,
        valuePattern: '\\(\\?(?:[:=!]|<[=!])',
        prefix: 'RE_',
        format: 'CONSTANT_CASE',
      },
      { scope: 'all', mutated: true, format: 'camelCase' },
      { scope: 'all', static: true, format: 'CONSTANT_CASE' },
      { scope: 'all', static: false, format: 'camelCase' },
    ] satisfies Convention[],
  },
]

it.each(['', 'zh/'])(
  'keeps the esmatch configuration in /%srules/ in sync',
  locale => {
    const page = readFileSync(
      new URL(`../../docs/${locale}rules/const-naming.md`, import.meta.url),
      'utf8',
    )
    const example = page
      .split('{#esmatch}')[1]
      ?.split('```json')[1]
      ?.split('```')[0]
    expect(JSON.parse(example ?? '')).toEqual({
      'ntnyq/const-naming': ['error', ...esmatch],
    })
  },
)

function violation(
  code: string,
  name: string,
  expected: string,
  filename = 'input.js',
) {
  const column = code.indexOf('const ' + name) + 7
  return {
    code,
    filename,
    options: esmatch,
    output: null,
    errors: [{ ...error, column, data: { name, expected } }],
  }
}

runRuleTests('const-naming', {
  valid: [
    'const RE_NAVIGATION = "(?!\\\\.{1,2}(?=/|$))"',
    'const RE_PAIR = /abc/y; RE_PAIR.lastIndex = 1',
    'const RE_FIELDS = new RegExp(FIELDS.join("|"))',
    'const LIMIT = 8; const CAPACITY = LIMIT * 2',
    'const defaults = {}; defaults.dot = true',
    'const cache = []; cache.push("value")',
    'const cache = new Map(); cache.set("key", 1)',
    'const navigation = `(?!x${boundary})`',
    'const result = match(input)',
    'const pattern = new RegExp(options.source)',
    'const FILES = ["src/**/*.ts", "a?.js"]',
    'const { value } = options',
    'let counter = 0',
  ].map(code => ({ code, options: esmatch })),
  invalid: [
    violation('const RESULT = match(input)', 'RESULT', 'result'),
    violation('const regex = RegExp("abc")', 'regex', 'RE_REGEX'),
    violation(
      'const config = Object.freeze({ dot: true })',
      'config',
      'CONFIG',
    ),
    violation('const text = "x".repeat(12)', 'text', 'TEXT'),
    violation(
      'const NAVIGATION = "(?!" + SOURCE + ")"',
      'NAVIGATION',
      'RE_NAVIGATION',
    ),
    violation('const CACHE = {}; CACHE.items.length = 0', 'CACHE', 'cache'),
    violation(
      'const cache = []; function f(cache) { cache.push(1) }',
      'cache',
      'CACHE',
    ),
    violation(
      'const navigation = "(?!\\\\.{1,2}(?=/|$))"',
      'navigation',
      'RE_NAVIGATION',
    ),
    violation('const MIXED_RULE = /foo/', 'MIXED_RULE', 'RE_MIXED_RULE'),
    violation('const PATTERN = new RegExp("abc")', 'PATTERN', 'RE_PATTERN'),
    violation(
      'function test() { const maxDepth = 32 }',
      'maxDepth',
      'MAX_DEPTH',
    ),
    violation('const maxLength = MAX_DEPTH * 2', 'maxLength', 'MAX_LENGTH'),
    violation(
      'const defaults = { dot: false } as const',
      'defaults',
      'DEFAULTS',
      'options.ts',
    ),
    violation('const inputs = ["a", "b"]', 'inputs', 'INPUTS'),
    violation('const CACHE = []; CACHE.unshift(1)', 'CACHE', 'cache'),
    violation('const CACHE = new Map(); CACHE.set("key", 1)', 'CACHE', 'cache'),
    violation('const SEP = options.windows ? "a" : "b"', 'SEP', 'sep'),
  ],
})

const byInput = options(
  { static: true, format: 'CONSTANT_CASE' },
  { static: false, format: 'camelCase' },
)
const byWrite = options(
  { mutated: true, format: 'camelCase' },
  { mutated: false, format: 'CONSTANT_CASE' },
)

runRuleTests('const-naming', {
  valid: [
    { code: 'const _cycle = other, other = _cycle', options: byInput },
    {
      code: 'import { source } from "pkg"; const _unknown = source + missing',
      options: byInput,
    },
    {
      code: 'import { LIMIT } from "pkg"; const SIZE = LIMIT * 2',
      options: esmatch,
    },
    {
      code: 'const next = match("a"); const result = next || 0',
      options: byInput,
    },
    {
      code: 'function f(RegExp, Object) { const re = new RegExp("x"); const data = Object.freeze({}) }',
      options: esmatch,
    },
    {
      code: 'const A = [1], B = [...A, , 2], C = { ...{}, [1]: B }, D = !false ? C : null',
      options: byInput,
    },
    { code: 'const RE_PAIR = /a/g; RE_PAIR.lastIndex++', options: byWrite },
    {
      code: 'const RE_PAIR = /a/g; RE_PAIR["last" + "Index"] = 0',
      options: byWrite,
    },
    {
      code: 'const METHOD = "push"; const data = []; data[METHOD](1)',
      options: byWrite,
    },
    {
      code: 'const KEY = "lastIndex"; const RE_PAIR = /a/g; RE_PAIR[KEY]++',
      options: byWrite,
    },
    {
      code: 'const METHOD = "push"; const DATA = []; { const METHOD = "slice"; DATA[METHOD]() }',
      options: byWrite,
    },
    {
      code: 'const METHOD = "push"; const DATA = []; function run() { DATA[METHOD](1) }',
      options: byWrite,
    },
    {
      code: 'let method = "push"; const DATA = []; DATA[method](1)',
      options: byWrite,
    },
    {
      code: 'const DATA = []; DATA[method](1); [target = DATA.x] = values',
      options: byWrite,
    },
    {
      code: 'const DATA = {}; ({ [DATA.key]: target } = source)',
      options: byWrite,
    },
    {
      code: 'const a = [], b = {}, c = {}, d = new Set(); function f(){ a["push"](1); b.x.y += 1; delete c.z; d.add(2) }',
      options: byWrite,
    },
    {
      code: 'const DATA = []; use(DATA); other[DATA] = true',
      options: byWrite,
    },
    {
      code: 'const a = get(), b = new Map(), c = RegExp("x")',
      options: options({ value: 'dynamic', format: 'camelCase' }),
    },
    {
      code: 'const x = "a".repeat(1e20)',
      options: options({ valuePattern: 'a', prefix: 'X_' }),
    },
  ],
  invalid: [
    {
      code: 'const max = 10; const LIMIT = max * 2; const MESSAGE = `Limit: ${LIMIT}`',
      output:
        'const MAX = 10; const LIMIT = MAX * 2; const MESSAGE = `Limit: ${LIMIT}`',
      options: byInput,
      errors: [error],
    },
    ...[
      'CACHE["pu" + "sh"](1)',
      'CACHE[`pu${"sh"}`](1)',
      '({ x: CACHE.item.x } = source)',
      '[CACHE.x = 1] = values',
      '[...CACHE.items] = values',
      'for (CACHE.key in source) {}',
      'for (CACHE.item of values) {}',
    ].map(statement => ({
      code: 'const CACHE = []; ' + statement,
      output: 'const cache = []; ' + statement.replace('CACHE', 'cache'),
      options: byWrite,
      errors: [error],
    })),
    {
      code: 'const config = Object["fr" + "eeze"]({})',
      output: 'const CONFIG = Object["fr" + "eeze"]({})',
      options: byInput,
      errors: [error],
    },
    violation(
      'const PART = "pu", METHOD = PART + "sh"; const CACHE = []; CACHE[METHOD](1)',
      'CACHE',
      'cache',
    ),
    violation(
      'const KEY = "freeze"; const config = Object[KEY]({})',
      'config',
      'CONFIG',
    ),
    violation(
      'const JOIN = "join", REPEAT = "repeat"; const text = ["a"][JOIN]("")[REPEAT](2)',
      'text',
      'TEXT',
    ),
    violation('const MAX = getMax(); const limit = MAX * 2', 'MAX', 'max'),
    violation(
      'const LIMIT = 1; function f(LIMIT) { const SIZE = LIMIT * 2 }',
      'SIZE',
      'size',
    ),
    violation(
      'const CACHE = []; function f(){ CACHE!["push"](1) }',
      'CACHE',
      'cache',
      'input.ts',
    ),
    {
      code: 'const CACHE = {}; CACHE.reset()',
      output: 'const cache = {}; cache.reset()',
      options: [{ ...byWrite[0], analysis: { additionalMutators: ['reset'] } }],
      errors: [error],
    },
    {
      code: 'const DATA = new Set(); DATA[`add`](1)',
      output: 'const data = new Set(); data[`add`](1)',
      options: byWrite,
      errors: [error],
    },
    {
      code: 'const pattern = new RegExp("x")',
      output: 'const RE_PATTERN = new RegExp("x")',
      options: options({ ...regexp, value: 'regexp-constructor' }),
      errors: [error],
    },
    {
      code: 'const result = load()',
      output: 'const RESULT = load()',
      options: options({ value: 'call', format: 'CONSTANT_CASE' }),
      errors: [error],
    },
    {
      code: 'const map = new Map()',
      output: 'const MAP = new Map()',
      options: options({ value: 'new', format: 'CONSTANT_CASE' }),
      errors: [error],
    },
    ...[
      '"ur" + "l20"',
      '`url${10 * 2}`',
      '["ur", "l20"].join("")',
      '["ur", "l20"]["jo" + "in"]("")',
      '"url" + "20"[`re${"peat"}`](1)',
      '"url" + "20".repeat(1)',
      '("url20" as const) satisfies string',
    ].map(expr => ({
      code: 'const path = ' + expr,
      output: 'const URL_PATH = ' + expr,
      options: options({
        valuePattern: '^url20$',
        format: 'CONSTANT_CASE',
        prefix: 'URL_',
      }),
      errors: [error],
    })),
  ],
})
