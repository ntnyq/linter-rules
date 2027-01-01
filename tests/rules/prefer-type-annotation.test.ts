import { runRuleTests } from '../helpers/runRuleTests'

function invalid(code: string, output: string, options = {}) {
  const column = code.indexOf('satisfies') + 1
  return {
    code,
    options: [options],
    errors: [
      {
        messageId: 'preferTypeAnnotation',
        line: 1,
        column,
        endColumn: column + 9,
        suggestions: [{ messageId: 'useTypeAnnotation', output }],
      },
    ],
    output: null,
  }
}

runRuleTests('prefer-type-annotation', {
  valid: [
    ...[
      'const x: X = {}',
      'let x: X = {} satisfies Y',
      'var x = {} satisfies X',
      'const { x } = {} satisfies X',
      'const x = make() satisfies X',
      'const x = (() => 1) satisfies X',
      'const x = {} as X satisfies Y',
      'const x = [] as const satisfies readonly X[]',
      'const x = { y: {} satisfies Y }',
      'function f() { return {} satisfies X }',
      'f({} satisfies X)',
      'x satisfies never',
      'export const x = {} satisfies X',
      'const x = {} satisfies X; export { x as y }',
      'const x = {} satisfies X; export default x',
      'const x = {} satisfies X; export = x',
      'const x = {} satisfies X; type T = keyof typeof x',
      'type T = typeof x.a; const x = { a: 1 } satisfies X',
      'const x = {} satisfies X; function f() { type T = typeof x }',
    ].map(code => ({ code })),
    {
      code: 'const x = {} satisfies Record<string, X>',
      options: [{ allowTypes: ['Record'] }],
    },
    {
      code: 'const x = {} satisfies NS . X<T>',
      options: [{ allowTypes: ['NS.X'] }],
    },
  ],
  invalid: [
    invalid('const x = {} satisfies X;\n(run)()', 'const x: X = {};\n(run)()'),
    invalid('const x = {} satisfies X', 'const x: X = {}'),
    invalid('let x = [1] satisfies number[]', 'let x: number[] = [1]'),
    invalid('const x = (({}) satisfies (A | B))', 'const x: (A | B) = (({}))'),
    invalid(
      'const x = { /* kept */ } satisfies NS.X<T>',
      'const x: NS.X<T> = { /* kept */ }',
      { allowTypes: ['X'] },
    ),
    invalid('const x = [] as const satisfies X', 'const x: X = [] as const', {
      allowAsConst: false,
    }),
    invalid('export const x = {} satisfies X', 'export const x: X = {}', {
      allowExported: false,
    }),
    invalid(
      'const x = {} satisfies X; export { x }',
      'const x: X = {}; export { x }',
      { allowExported: false },
    ),
    invalid(
      'const x = {} satisfies X; type T = typeof x',
      'const x: X = {}; type T = typeof x',
      { allowTypeQuery: false },
    ),
    invalid('const x = {} satisfies X; typeof x', 'const x: X = {}; typeof x'),
    invalid(
      'const x = {} satisfies X; function f(x: X) { type T = typeof x }',
      'const x: X = {}; function f(x: X) { type T = typeof x }',
    ),
    ...[
      'const x = {} /* keep */ satisfies X',
      'const x = {} satisfies X\n(run)()',
      'const x = {} satisfies /* keep */ X',
      '// @ts-expect-error\nconst x = {} satisfies X',
    ].map(code => ({
      code,
      errors: [{ messageId: 'preferTypeAnnotation', suggestions: [] }],
      output: null,
    })),
  ],
})
