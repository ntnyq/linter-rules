import parser from '@typescript-eslint/parser'
import { ESLint, Linter } from 'eslint'
import { expect, it } from 'vitest'
import { plugin } from '../../src'
import { $, runRuleTests } from '../helpers/runRuleTests'

runRuleTests('merge-exports', {
  valid: [
    { code: "export * from 'a'\nexport * from 'b'\nexport type * from 'a'" },
    { code: "export * as x from 'a'\nexport * as y from 'a'" },
    { code: "export * from 'a' with { type: 'json' }\nexport * from 'a'" },
    {
      code: "declare module 'a' { export * from 'm' }\ndeclare module 'b' { export * from 'm' }",
    },
    { code: "export { x } from 'a'\nexport type { T } from 'a'" },
    { code: "export { x } from 'a'\nexport { y } from 'b'" },
    {
      code: "export * from 'a'\nexport * as ns from 'a'\nexport {} from 'a'\nexport { x } from 'a'",
    },
    {
      code: "export { x } from 'a' with { type: 'json' }\nexport { y } from 'a'",
    },
    { code: "export { x as a, x as b } from 'a'" },
    {
      code: "declare module 'a' { export { x } from 'm' }\ndeclare module 'b' { export { y } from 'm' }",
    },
    { code: "export { type A } from 'a'\nexport { x } from 'a'" },
  ],
  invalid: [
    {
      code: $`
        declare module 'a' {
          export { A } from 'm'
          export { C } from 'm'
        }
        declare module 'b' {
          export { B } from 'm'
          export { D } from 'm'
        }
      `,
      errors: [
        { messageId: 'merge', line: 3, column: 3 },
        { messageId: 'merge', line: 7, column: 3 },
      ],
      output: $`
        declare module 'a' {
          export { A, C } from 'm'
        }
        declare module 'b' {
          export { B, D } from 'm'
        }
      `,
    },
    {
      code: $`
        declare module 'a' {
          export * from 'm'
          export * from 'm'
        }
        declare module 'b' {
          export * from 'm'
          export * from 'm'
        }
      `,
      errors: [
        { messageId: 'duplicateStar', line: 2, column: 3 },
        { messageId: 'duplicateStar', line: 3, column: 3 },
        { messageId: 'duplicateStar', line: 6, column: 3 },
        { messageId: 'duplicateStar', line: 7, column: 3 },
      ],
      output: $`
        declare module 'a' {
          export * from 'm'
        }
        declare module 'b' {
          export * from 'm'
        }
      `,
    },
    {
      code: "export * as ns from 'a'\nexport * from 'a'\nexport * as ns from 'a'\nexport * as other from 'a'",
      errors: [
        { messageId: 'duplicateStar', line: 1, column: 1 },
        { messageId: 'duplicateStar', line: 3, column: 1 },
      ],
      output:
        "export * as ns from 'a'\nexport * from 'a'\nexport * as other from 'a'",
    },
    {
      code: "export type * as ns from 'a'\nexport * as ns from 'a'\nexport type * as 'ns' from 'a'",
      errors: [
        { messageId: 'duplicateStar', line: 1, column: 1 },
        { messageId: 'duplicateStar', line: 3, column: 1 },
      ],
      output: "export type * as ns from 'a'\nexport * as ns from 'a'",
    },
    {
      code: "export * as ns from 'a'\nexport * as ns from 'a'\nexport * as ns from 'b'",
      errors: [
        { messageId: 'conflict', line: 3, column: 13, data: { name: 'ns' } },
      ],
      output: null,
    },
    {
      code: "export { x as ns } from 'a'\nexport { y } from 'a'\nexport * as ns from 'a'",
      errors: [
        { messageId: 'conflict', line: 3, column: 13, data: { name: 'ns' } },
      ],
      output: null,
    },
    {
      code: $`
        export { a } from 'a'
        export * from 's'
        export { b } from 'a'
        export { c } from 'b'
        export { d } from 'b'
        export * from 's'
      `,
      errors: [
        { messageId: 'duplicateStar', line: 2, column: 1 },
        { messageId: 'merge', line: 3, column: 1 },
        { messageId: 'merge', line: 5, column: 1 },
        { messageId: 'duplicateStar', line: 6, column: 1 },
      ],
      output:
        "export { a, b } from 'a'\nexport * from 's'\nexport { c, d } from 'b'",
    },
    {
      code: "export * from 'm'\nexport { x } from 'm'\nexport * from 'm'\nexport { y } from 'm'",
      errors: [
        { messageId: 'duplicateStar', line: 1, column: 1 },
        { messageId: 'duplicateStar', line: 3, column: 1 },
        { messageId: 'merge', line: 4, column: 1 },
      ],
      output: "export * from 'm'\nexport { x, y } from 'm'",
    },
    {
      code: "export * from './foo'\nexport * from './foo'",
      errors: [
        { messageId: 'duplicateStar', line: 1, column: 1 },
        { messageId: 'duplicateStar', line: 2, column: 1 },
      ],
      output: "export * from './foo'",
    },
    {
      code: `export type * from 'a';\r\nexport * from 'a';\r\nexport type * from "a";\r\nexport type * from 'a';`,
      errors: [
        { messageId: 'duplicateStar', line: 1, column: 1 },
        { messageId: 'duplicateStar', line: 3, column: 1 },
        { messageId: 'duplicateStar', line: 4, column: 1 },
      ],
      output: "export type * from 'a';\r\nexport * from 'a';",
    },
    {
      code: "export { x } from 'm'\nexport * from 'm'\nrun()\nexport * from 'm'\n(fn)()\nexport { y } from 'm'",
      errors: [
        { messageId: 'duplicateStar', line: 2, column: 1 },
        { messageId: 'duplicateStar', line: 4, column: 1 },
        { messageId: 'merge', line: 6, column: 1 },
      ],
      output: "export { x, y } from 'm'\nexport * from 'm'\nrun();\n(fn)()",
    },
    ...['// @ts-ignore', '// keep'].map(comment => ({
      code: `export * from 'a'\n${comment}\nexport * from 'a'`,
      errors: [
        { messageId: 'duplicateStar', line: 1, column: 1 },
        { messageId: 'duplicateStar', line: 3, column: 1 },
      ],
      output: null,
    })),
    {
      code: "export { x } from 'm'\nrun()\nexport { y } from 'm'\n(fn)()",
      errors: [{ messageId: 'merge', line: 3, column: 1 }],
      output: "export { x, y } from 'm'\nrun();\n(fn)()",
    },
    {
      code: "export { a } from 'm'; export { b } from 'm'; export { c } from 'm';",
      errors: [{ messageId: 'merge', line: 1, column: 24 }],
      output: "export { a, b, c } from 'm';",
    },
    {
      code: "export { a } from 'm'\nexport type { A } from 'm'\nexport { b } from 'm'\nexport type { B } from 'm'",
      errors: [
        { messageId: 'merge', line: 3, column: 1 },
        { messageId: 'merge', line: 4, column: 1 },
      ],
      output: "export { a, b } from 'm'\nexport type { A, B } from 'm'",
    },
    {
      code: "export { a } from 'm' with { type: 'json' };\nexport { b } from 'm' with { type: 'json' };",
      errors: [{ messageId: 'merge', line: 2, column: 1 }],
      output: "export { a, b } from 'm' with { type: 'json' };",
    },
    {
      code: $`
        export { foo } from './mod'
        export { foo, bar } from './mod'
        export type { A } from './mod'
        export type { A, B } from './mod'
      `,
      errors: [
        { messageId: 'merge', line: 2, column: 1 },
        { messageId: 'merge', line: 4, column: 1 },
      ],
      output:
        "export { foo, bar } from './mod'\nexport type { A, B } from './mod'",
    },
    {
      code: "export { foo, foo, bar } from 'a'",
      errors: [{ messageId: 'duplicate', line: 1, column: 15 }],
      output: "export { foo, bar } from 'a'",
    },
    {
      code: "export type { A, A, B } from 'a'",
      errors: [{ messageId: 'duplicate', line: 1, column: 18 }],
      output: "export type { A, B } from 'a'",
    },
    {
      code: 'const a = 1, b = 2\nexport { a }\nexport { b, a as alias }',
      errors: [{ messageId: 'merge', line: 3, column: 1 }],
      output: 'const a = 1, b = 2\nexport { a, b, a as alias }',
    },
    {
      code: 'type A = string\ntype B = number\nexport type { A }; export type { B };',
      errors: [{ messageId: 'merge', line: 3, column: 20 }],
      output: 'type A = string\ntype B = number\nexport type { A, B };',
    },
    {
      code: "export { x as a } from 'm';\r\nimport 'side';\r\nexport { x as b, x as a } from \"m\";\r\n",
      errors: [{ messageId: 'merge', line: 3, column: 1 }],
      output: "export { x as a, x as b } from 'm';\r\nimport 'side';\r\n",
    },
    {
      code: "export { type A, type A } from 'm'",
      errors: [{ messageId: 'duplicate', line: 1, column: 18 }],
      output: "export { type A } from 'm'",
    },
    {
      code: "export { x } from 'a'\nexport { x } from 'b'",
      errors: [
        { messageId: 'conflict', line: 2, column: 10, data: { name: 'x' } },
      ],
      output: null,
    },
    {
      code: "export type { A as T, B as T } from 'a'",
      errors: [
        { messageId: 'conflict', line: 1, column: 28, data: { name: 'T' } },
      ],
      output: null,
    },
    ...['/* keep */', '// @ts-ignore', '// note'].map(comment => ({
      code: `export { x } from 'a'\n${comment}\nexport { y } from 'a'`,
      errors: [{ messageId: 'merge', line: 3, column: 1 }],
      output: null,
    })),
    {
      code: "export { x } from 'a'\nexport { /* keep */ y } from 'a'",
      errors: [{ messageId: 'merge', line: 2, column: 1 }],
      output: null,
    },
  ],
})

it('removes only enabled duplicates in a group of three', () => {
  const code = $`
    export * from 'a'
    export * from 'a'
    /* eslint-disable */
    run()
    export * from 'a'
  `
  const result = new Linter().verifyAndFix(code, {
    plugins: { ntnyq: plugin },
    rules: { 'ntnyq/merge-exports': 'error' },
  })
  expect(result.output).toBe($`
    export * from 'a'
    /* eslint-disable */
    run()
    export * from 'a'
  `)
  expect(result.messages).toMatchObject([
    { messageId: 'duplicateStar', line: 1, column: 1 },
  ])
})

const directiveConfig = {
  linterOptions: { reportUnusedDisableDirectives: 'off' },
  plugins: { local: plugin },
  rules: { 'local/merge-exports': 'error' },
} satisfies Linter.Config

it.each([
  "export { a } from 'm' // eslint-disable-line local/merge-exports",
  "// eslint-disable-next-line local/merge-exports\nexport { a } from 'm'",
  $`
    /* eslint-disable "local/merge-exports" -- preserve this declaration */
    export { a } from 'm'
    /* eslint-enable local/merge-exports */
  `,
])('keeps a disabled merge target intact: %s', prefix => {
  const code = prefix + "\nrun()\nexport { b } from 'm'\nexport { c } from 'm'"
  const result = new Linter().verifyAndFix(code, directiveConfig)
  expect(result.output).toBe(prefix + "\nrun()\nexport { b, c } from 'm'")
  expect(result.messages).toEqual([])
})

it.each([
  { noInlineConfig: true, allowInlineConfig: true },
  { noInlineConfig: false, allowInlineConfig: false },
])(
  'skips covered exports when inline configuration is ignored %o',
  ({ noInlineConfig, allowInlineConfig }) => {
    const code = $`
      /* eslint-disable local/merge-exports */
      export { a } from 'm'
      export { b } from 'm'
    `
    const linter = new Linter()
    const config = {
      linterOptions: { noInlineConfig },
      plugins: { local: plugin },
      rules: { 'local/merge-exports': 'error' },
    } satisfies Linter.Config
    const options = { allowInlineConfig }
    const messages = linter.verify(code, config, options)
    expect(messages.filter(message => message.ruleId)).toEqual([])
    const result = linter.verifyAndFix(code, config, options)
    expect(result.output).toBe(code)
    expect(result.messages.filter(message => message.ruleId)).toEqual([])
    expect(result.messages).toHaveLength(noInlineConfig ? 1 : 0)
  },
)

it('keeps a covered export out of the merge when inline configuration is ignored', () => {
  const result = new Linter().verifyAndFix(
    $`
      export { a } from 'm'
      export { b } from 'm'
      /* eslint-disable local/merge-exports */
      run()
      export { c } from 'm'
    `,
    {
      plugins: { local: plugin },
      rules: { 'local/merge-exports': 'error' },
    },
    { allowInlineConfig: false },
  )
  expect(result.output).toBe($`
    export { a, b } from 'm'
    /* eslint-disable local/merge-exports */
    run()
    export { c } from 'm'
  `)
  expect(result.messages).toEqual([])
})

it('preserves separate directives covering all named exports', () => {
  const code = $`
    // eslint-disable-next-line local/merge-exports
    export { a } from 'm'
    // eslint-disable-next-line local/merge-exports
    export { b } from 'm'
  `
  const result = new Linter().verifyAndFix(code, directiveConfig)
  expect(result.output).toBe(code)
  expect(result.messages).toEqual([])
})

const interleaved = $`
  export { a } from 'm'
  /* eslint-disable local/merge-exports */
  run()
  export { b } from 'm'
  /* eslint-enable local/merge-exports */
  run()
  export { c } from 'm'
  /* eslint-disable local/merge-exports */
  run()
  export { d } from 'm'
`

it.each([
  { noInlineConfig: false, allowInlineConfig: true },
  { noInlineConfig: true, allowInlineConfig: true },
  { noInlineConfig: false, allowInlineConfig: false },
])(
  'reports one merge for uncovered exports across disable ranges %o',
  ({ noInlineConfig, allowInlineConfig }) => {
    const config = {
      ...directiveConfig,
      linterOptions: { ...directiveConfig.linterOptions, noInlineConfig },
    }
    const linter = new Linter()
    const options = { allowInlineConfig }
    const messages = linter.verify(interleaved, config, options)
    expect(messages.filter(message => message.ruleId)).toMatchObject([
      { messageId: 'merge', line: 7, column: 1 },
    ])
    expect(messages.filter(message => !message.ruleId)).toHaveLength(
      noInlineConfig ? 3 : 0,
    )
    const result = linter.verifyAndFix(interleaved, config, options)
    expect(result.output).toBe($`
      export { a, c } from 'm'
      /* eslint-disable local/merge-exports */
      run()
      export { b } from 'm'
      /* eslint-enable local/merge-exports */
      run()
      /* eslint-disable local/merge-exports */
      run()
      export { d } from 'm'
    `)
    expect(result.messages.filter(message => message.ruleId)).toEqual([])
  },
)

it('preserves a covered multiline export when the directive is ignored', () => {
  const code = $`
    // eslint-disable-next-line local/merge-exports
    export {
      a, a
    } from 'm'
  `
  const config = {
    languageOptions: { parser },
    plugins: { local: plugin },
    rules: { 'local/merge-exports': 'error' },
  } satisfies Linter.Config
  const linter = new Linter()
  const options = { allowInlineConfig: false }
  expect(linter.verify(code, config, options)).toEqual([])
  const result = linter.verifyAndFix(code, config, options)
  expect(result.output).toBe(code)
  expect(result.messages).toEqual([])
})

it('reports only the uncovered group with separate line directives', () => {
  const code = $`
    // eslint-disable-next-line local/merge-exports
    export { a } from 'm'
    export { x } from 'n'
    // eslint-disable-next-line local/merge-exports
    export { b } from 'm'
    export { y } from 'n'
  `
  const linter = new Linter()
  for (const allowInlineConfig of [true, false]) {
    expect(
      linter.verify(code, directiveConfig, { allowInlineConfig }),
    ).toMatchObject([{ messageId: 'merge', line: 6, column: 1 }])
  }
})

it('preserves unused directives and warnings when fixTypes excludes directive', async () => {
  const code = $`
    // eslint-disable-next-line local/merge-exports
    export { a } from 'm'
    export { b } from 'm'
    export { c } from 'm'
  `
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: {
      ...directiveConfig,
      linterOptions: { reportUnusedDisableDirectives: 'warn' },
    },
    fix: true,
    fixTypes: ['problem', 'suggestion', 'layout'],
  })
  const [result] = await eslint.lintText(code)
  expect(result?.output).toBe($`
    // eslint-disable-next-line local/merge-exports
    export { a } from 'm'
    export { b, c } from 'm'
  `)
  expect(result?.messages).toMatchObject([
    {
      ruleId: null,
      line: 1,
      severity: 1,
      message: expect.stringContaining('Unused eslint-disable directive'),
    },
  ])
  const fallback = new Linter().verifyAndFix(code, directiveConfig)
  expect(fallback.output).toBe(result?.output)
  expect(fallback.messages).toEqual([])
})

it('leaves unused directive reporting to ESLint', () => {
  const code = $`
    // eslint-disable-next-line local/merge-exports
    export { a } from 'm'
    export { b } from 'm'
  `
  const config = {
    ...directiveConfig,
    linterOptions: { reportUnusedDisableDirectives: 'warn' },
  } satisfies Linter.Config
  const linter = new Linter()
  expect(linter.verify(code, config)).toMatchObject([
    { ruleId: null, line: 1, message: expect.stringContaining('Unused') },
  ])
  expect(linter.verifyAndFix(code, config).output.trim()).toBe(
    "export { a, b } from 'm'",
  )
})

it('keeps covered star exports when inline configuration is ignored', () => {
  const code = $`
    export * from 'm'
    /* eslint-disable local/merge-exports */
    run()
    export * from 'm'
  `
  const result = new Linter().verifyAndFix(code, directiveConfig, {
    allowInlineConfig: false,
  })
  expect(result.output).toBe(code)
  expect(result.messages).toMatchObject([
    { messageId: 'duplicateStar', line: 1 },
    { messageId: 'duplicateStar', line: 4 },
  ])
})
