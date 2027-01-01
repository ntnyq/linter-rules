import { runRuleTests } from '../helpers/runRuleTests'

function invalid(code: string, options = {}) {
  const column = code.indexOf('readonly') + 1
  return {
    code,
    options: [options],
    errors: [
      {
        messageId: 'unexpectedReadonly',
        line: 1,
        column,
        endColumn: column + 8,
        suggestions: [
          {
            messageId: 'removeReadonly',
            output: code.replace('readonly ', ''),
          },
        ],
      },
    ],
    output: null,
  }
}

runRuleTests('no-readonly', {
  valid: [
    ...[
      'interface X { readonly: number }',
      'type X = readonly string[] | readonly [number]',
      'class X { readonly x = 0 }',
      'type X<T> = { readonly [K in keyof T]: T[K] }',
      'type X = Readonly<ReadonlyArray<string>>',
      'function f(x: { readonly a: number }) {}',
    ].map(code => ({ code })),
    {
      code: 'class X { constructor(readonly id: number) {} }',
      options: [{ classProperties: true }],
    },
    {
      code: 'type X = { readonly x: number }',
      options: [{ properties: false }],
    },
    {
      code: 'interface X { readonly [k: string]: X }',
      options: [{ indexSignatures: false }],
    },
    ...[
      'function f(x: readonly X[] = []) {}',
      'const f = (x: readonly [X]) => x',
      'type F = (x: readonly X[]) => X',
      'interface F { f(x: readonly X[]): X }',
    ].map(code => ({ code, options: [{ arrays: true, tuples: true }] })),
  ],
  invalid: [
    {
      code: 'class X { x = foo\nreadonly [key] = 1 }',
      options: [{ classProperties: true }],
      errors: [{ messageId: 'unexpectedReadonly', suggestions: [] }],
      output: null,
    },
    invalid('interface X { readonly x?: number }'),
    invalid('type X = { readonly /* keep */ readonly: string }'),
    invalid('interface X { readonly [key: string]: X }'),
    {
      code: 'class X { @readonly readonly x = 0 }',
      options: [{ classProperties: true }],
      errors: [
        {
          messageId: 'unexpectedReadonly',
          column: 21,
          suggestions: [
            {
              messageId: 'removeReadonly',
              output: 'class X { @readonly x = 0 }',
            },
          ],
        },
      ],
      output: null,
    },
    invalid('class X { x = foo; readonly [key] = 1 }', {
      classProperties: true,
    }),
    invalid('class X { private readonly x = 0 }', { classProperties: true }),
    invalid('abstract class X { abstract readonly x: string }', {
      classProperties: true,
    }),
    invalid('type X = readonly string[]', { arrays: true }),
    invalid('type X = readonly [string, number]', { tuples: true }),
    invalid('type X = Box<readonly string[]>', { arrays: true }),
    invalid('function f(): readonly X[] { return [] }', { arrays: true }),
    invalid('function f(x: readonly X[]) {}', {
      arrays: true,
      ignoreParameters: false,
    }),
    invalid('function f(x: { readonly a: number }) {}', {
      ignoreParameters: false,
    }),
    {
      code: '// @ts-expect-error\ntype X = readonly X[]',
      options: [{ arrays: true }],
      errors: [{ messageId: 'unexpectedReadonly', suggestions: [] }],
      output: null,
    },
  ],
})
