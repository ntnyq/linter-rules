import { $, runRuleTests } from '../helpers/runRuleTests'

runRuleTests('separate-type-exports', {
  valid: [
    { code: "export type { A, B as C } from './mod'" },
    { code: "export { type as alias, value } from './mod'" },
    { code: "export * from './mod'" },
    { code: 'export type A = string' },
    { code: 'export {}' },
  ],
  invalid: [
    {
      code: $`
        export {
          bindMiniGame,
          createTouchHandlers,
          type MiniGameTarget,
        } from '@mp-touch/miniprogram'
      `,
      errors: [{ messageId: 'inlineType', line: 4, column: 3 }],
      output: $`
        export { bindMiniGame, createTouchHandlers } from '@mp-touch/miniprogram'
        export type { MiniGameTarget } from '@mp-touch/miniprogram'
      `,
    },
    {
      code: 'export { type A as B, x as y, type C, z } from "mod";',
      errors: [{ messageId: 'inlineType', line: 1, column: 10 }],
      output:
        'export { x as y, z } from "mod";\nexport type { A as B, C } from "mod";',
    },
    {
      code: 'type A = string\r\nconst x = 1\r\n  export { x, type A }\r\n',
      errors: [{ messageId: 'inlineType', line: 3, column: 15 }],
      output:
        'type A = string\r\nconst x = 1\r\n  export { x }\r\n  export type { A }\r\n',
    },
    {
      code: 'type A = string\nexport { type A }',
      errors: [{ messageId: 'inlineType', line: 2, column: 10 }],
      output: 'type A = string\nexport type { A }',
    },
    {
      code: "export { type A } from 'mod'",
      errors: [{ messageId: 'inlineType', line: 1, column: 10 }],
      output: "export type { A } from 'mod'",
    },
    {
      code: "export { type type as T, type default as Foo } from 'mod';",
      errors: [{ messageId: 'inlineType', line: 1, column: 10 }],
      output: "export type { type as T, default as Foo } from 'mod';",
    },
    {
      code: $`
        export {
          type /* keep */ A,
          type B as C, // alias
        } from 'mod'
      `,
      errors: [{ messageId: 'inlineType', line: 2, column: 3 }],
      output: $`
        export type {
          /* keep */ A,
          B as C, // alias
        } from 'mod'
      `,
    },
    {
      code: "export { type A } from 'mod' with { type: 'json' }",
      errors: [{ messageId: 'inlineType', line: 1, column: 10 }],
      output: null,
    },
    {
      code: "export { type A } from 'mod' with {}",
      errors: [{ messageId: 'inlineType', line: 1, column: 10 }],
      output: null,
    },
    {
      code: "export { x, type A } from 'mod' with { type: 'json' };",
      errors: [{ messageId: 'inlineType', line: 1, column: 13 }],
      output:
        "export { x } from 'mod' with { type: 'json' };\nexport type { A } from 'mod';",
    },
    {
      code: "// @ts-expect-error\nexport { type A } from 'mod'",
      errors: [{ messageId: 'inlineType', line: 2, column: 10 }],
      output: null,
    },
    {
      code: "export { type A, /* keep */ x } from 'mod'",
      errors: [{ messageId: 'inlineType', line: 1, column: 10 }],
      output: null,
    },
    {
      code: "// @ts-ignore\nexport { type A, x } from 'mod'",
      errors: [{ messageId: 'inlineType', line: 2, column: 10 }],
      output: null,
    },
  ],
})
