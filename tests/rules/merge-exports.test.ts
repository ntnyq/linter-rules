import { $, runRuleTests } from '../helpers/runRuleTests'

runRuleTests('merge-exports', {
  valid: [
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
      errors: [{ messageId: 'merge', line: 3, column: 1 }],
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
