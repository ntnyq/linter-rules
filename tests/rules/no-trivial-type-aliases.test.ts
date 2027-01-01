import { runRuleTests } from '../helpers/runRuleTests'

function error(name: string, type: string, column = 6, chain = false) {
  return {
    messageId: chain ? 'trivialAliasChain' : 'trivialTypeAlias',
    data: { name, type },
    line: 1,
    column,
    endColumn: column + name.length,
  }
}

runRuleTests('no-trivial-type-aliases', {
  valid: [
    ...[
      'type A = 1; type B = A',
      'type A = string | number; type B = A',
      'type A = string & {brand: true}',
      'type A = string[]; type B = () => number',
      'type A = B; type B = A',
      'type A<T> = string; type B = A<number>',
      'import type {A} from "a"; type B = A',
      'export type A = number',
      'type A = number; export type { A as B }',
      'export type A = string; function f(){type A = {}; type B = A}',
    ].map(code => ({ code })),
    { code: 'type A = string; type B = A', options: [{ primitives: false }] },
    { code: 'type UserId = string', options: [{ allowNames: ['UserId'] }] },
    {
      code: 'export type A = string; type B = A',
      options: [{ resolveAliases: false }],
    },
  ],
  invalid: [
    {
      code: 'export type A = string; function f(A: number){type B = A}',
      errors: [error('B', 'string', 52, true)],
      output: null,
    },
    ...[
      'string',
      'number',
      'boolean',
      'symbol',
      'bigint',
      'unknown',
      'any',
      'never',
      'void',
      'null',
      'undefined',
    ].map(type => ({
      code: 'type X = ' + type,
      errors: [error('X', type)],
      output: null,
    })),
    {
      code: 'type C = B; type B = A; type A = string',
      errors: [
        error('C', 'string', 6, true),
        error('B', 'string', 18, true),
        error('A', 'string', 30),
      ],
      output: null,
    },
    {
      code: 'export type A = number',
      options: [{ ignoreExported: false }],
      errors: [error('A', 'number', 13)],
      output: null,
    },
    {
      code: 'type B = A; type A = string',
      options: [{ allowNames: ['A'] }],
      errors: [error('B', 'string', 6, true)],
      output: null,
    },
  ],
})
