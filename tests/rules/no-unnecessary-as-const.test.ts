import { runRuleTests } from '../helpers/runRuleTests'

const primitive = { primitiveConstants: true }
function invalid(
  code: string,
  options: { primitiveConstants?: boolean; ignoreExported?: boolean } = {},
) {
  const column = code.indexOf('as const') + 1
  return {
    code,
    options: [options],
    errors: [
      {
        messageId: options.primitiveConstants
          ? 'unnecessaryConstAssertion'
          : 'nestedConstAssertion',
        line: 1,
        column,
        endColumn: column + 8,
        suggestions: [
          {
            messageId: 'removeConstAssertion',
            output: code.replace(' as const', ''),
          },
        ],
      },
    ],
    output: null,
  }
}

runRuleTests('no-unnecessary-as-const', {
  valid: [
    { code: 'const a = 1 as const' },
    { code: 'export const a = [{ x: 1 as const }] as const satisfies Data' },
    {
      code: 'const a = [1 as const] as const',
      options: [{ nestedAssertions: false }],
    },
    ...[
      'let a = 1 as const',
      'const a = [1,2] as const',
      'const a = {kind:"x" as const}',
      'const a = [f(1 as const), () => 1 as const] as const',
      'const a = {["x" as const]:1} as const',
      'const a = {x:1} as const satisfies Config',
      'export const a = 1 as const',
      'const a = 1 as const; export {a as b}',
      'const a = [1 as const] as const; export default a',
      'export default {x:1 as const} as const',
    ].map(code => ({ code, options: [primitive] })),
  ],
  invalid: [
    invalid('const x = 1 as const;\n(run)()', primitive),
    {
      code: 'const x = 1 as const\n(run)()',
      options: [primitive],
      errors: [{ messageId: 'unnecessaryConstAssertion', suggestions: [] }],
      output: null,
    },
    ...['1', 'true', '"hi"', '-1', '-2n', '`hello`'].map(value =>
      invalid('const x = ' + value + ' as const', primitive),
    ),
    invalid('const a = [1 as const] as const; export {a}', {
      ignoreExported: false,
    }),
    invalid('const a = [{x: (1 as const)}] as const'),
    invalid('const a = {x: [1] as const} as const'),
    invalid('const a = [1 /* keep */ as const] as const'),
    invalid('export const a = [1 as const] as const', {
      ignoreExported: false,
    }),
    {
      code: 'const a = [1 as /* keep */ const] as const',
      errors: [{ messageId: 'nestedConstAssertion', suggestions: [] }],
      output: null,
    },
    {
      code: '// @ts-ignore\nconst a = [1 as const] as const',
      errors: [{ messageId: 'nestedConstAssertion', suggestions: [] }],
      output: null,
    },
  ],
})
