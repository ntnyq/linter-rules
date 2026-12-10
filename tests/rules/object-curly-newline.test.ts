import { runRuleTests } from '../helpers/runRuleTests'

const nonEmptyObjects = [{ ObjectExpression: { minProperties: 1 } }]
const expectedOpen = 'expectedLinebreakAfterOpeningBrace'
const expectedClose = 'expectedLinebreakBeforeClosingBrace'
const unexpectedOpen = 'unexpectedLinebreakAfterOpeningBrace'
const unexpectedClose = 'unexpectedLinebreakBeforeClosingBrace'

runRuleTests('object-curly-newline', {
  valid: [
    { code: "createEditorCore({ markdown: '# 草稿' })" },
    { code: 'const data = {\n  a, b\n}' },
    { code: 'const data = { a,\nb }' },
    { code: 'const data = {}', options: nonEmptyObjects },
    { code: 'const data = { /* empty */ }', options: nonEmptyObjects },
    { code: 'const data = {\n  a, b\n}', options: nonEmptyObjects },
    {
      code: "createEditorCore({\n  markdown: '# 草稿'\n})",
      options: nonEmptyObjects,
    },
    { code: 'const data = { // note\n  a, b,\n}', options: nonEmptyObjects },
    { code: 'const { a } = data', options: nonEmptyObjects },
    { code: "import { a } from 'a'; export { a }", options: nonEmptyObjects },
    { code: 'type Data = { a: number }', options: nonEmptyObjects },
    {
      code: 'const data = {\n  a\n}',
      options: [{ minProperties: 2, consistent: true }],
    },
    { code: 'const data = { a, b }', options: [{ multiline: true }] },
    {
      code: "import main, { a } from 'a'",
      options: [{ ImportDeclaration: { minProperties: 2 } }],
    },
    { code: "import * as a from 'a'; export default a", options: ['always'] },
    { code: 'const data = {\n}', options: ['always'] },
    { code: 'const data = {a,\nb}', options: ['never'] },
  ],
  invalid: [
    ...['\r', '\u2028', '\u2029'].map(newline => ({
      code: '// example' + newline + 'const value = { x }',
      options: ['always'],
      output: ['// example', 'const value = {', 'x', '}'].join(newline),
      errors: [{ messageId: expectedOpen }, { messageId: expectedClose }],
    })),
    ...[
      '// @ts-expect-error\nexport const value = () => ({ field: unknownField })',
      '/* @ts-ignore */\n\n// explanation\nconst value = { missing }',
      'const x = 1 // @ts-ignore\nconst value = { missing }',
    ].map(code => ({
      code,
      options: ['always'],
      errors: [{ messageId: expectedOpen }, { messageId: expectedClose }],
      output: null,
    })),
    {
      code: 'const value = {\n// @ts-expect-error\nmissing\n}.unknown',
      options: ['never'],
      errors: [{ messageId: unexpectedOpen }, { messageId: unexpectedClose }],
      output: null,
    },
    {
      code: '// @ts-ignore\nmissing()\nconst value = { ok }',
      options: ['always'],
      errors: [{ messageId: expectedOpen }, { messageId: expectedClose }],
      output: '// @ts-ignore\nmissing()\nconst value = {\nok\n}',
    },
    {
      code: "createEditorCore({ markdown: '# 草稿' })",
      options: nonEmptyObjects,
      output: "createEditorCore({\nmarkdown: '# 草稿'\n})",
      errors: [
        { messageId: expectedOpen, line: 1, column: 18, endColumn: 19 },
        { messageId: expectedClose, line: 1, column: 37, endColumn: 38 },
      ],
    },
    {
      code: 'const obj = {a: {b}}',
      options: nonEmptyObjects,
      output: 'const obj = {\na: {\nb\n}\n}',
      errors: [
        { messageId: expectedOpen, line: 1, column: 13 },
        { messageId: expectedOpen, line: 1, column: 17 },
        { messageId: expectedClose, line: 1, column: 19 },
        { messageId: expectedClose, line: 1, column: 20 },
      ],
    },
    {
      code: 'const data = {\n  a }',
      output: 'const data = {a }',
      errors: [{ messageId: unexpectedOpen, line: 1, column: 14 }],
    },
    {
      code: 'const data = { a\n}',
      output: 'const data = { a}',
      errors: [{ messageId: unexpectedClose, line: 2, column: 1 }],
    },
    {
      code: 'const data = {\n  a\n}',
      options: [{ minProperties: 2 }],
      output: 'const data = {a}',
      errors: [
        { messageId: unexpectedOpen, line: 1, column: 14 },
        { messageId: unexpectedClose, line: 3, column: 1 },
      ],
    },
    {
      code: 'const data = { ...rest,\r\n  a, }',
      options: [{ minProperties: 2, consistent: true }],
      output: 'const data = {\r\n...rest,\r\n  a,\r\n}',
      errors: [
        { messageId: expectedOpen, line: 1, column: 14 },
        { messageId: expectedClose, line: 2, column: 6 },
      ],
    },
    {
      code: 'const data = { a,\n  b\n}',
      options: [{ multiline: true }],
      output: 'const data = {\na,\n  b\n}',
      errors: [{ messageId: expectedOpen, line: 1, column: 14 }],
    },
    {
      code: 'const data = { /* note */ a /* end */ }',
      options: nonEmptyObjects,
      output: null,
      errors: [{ messageId: expectedOpen }, { messageId: expectedClose }],
    },
    {
      code: 'const data = { // note\n  a\n}',
      options: ['never'],
      output: 'const data = { // note\n  a}',
      errors: [{ messageId: unexpectedOpen }, { messageId: unexpectedClose }],
    },
    {
      code: 'const data = {}',
      options: ['always'],
      output: 'const data = {\n}',
      errors: [{ messageId: expectedOpen }, { messageId: expectedClose }],
    },
    ...(
      [
        ['ObjectPattern', 'const { a }: { a: number } = data'],
        [
          'ImportDeclaration',
          "import main, { a } from 'a' with { type: 'json' }",
        ],
        ['ExportDeclaration', "export { a } from 'a'"],
        ['TSTypeLiteral', 'type A = { a: number }'],
        ['TSInterfaceBody', 'interface A { a: number }'],
        ['TSEnumBody', 'enum A { One }'],
      ] as const
    ).map(([key, code]) => ({
      code,
      options: [{ [key]: 'always' }],
      output: code.replace('{ ', '{\n').replace(' }', '\n}'),
      errors: [
        { messageId: expectedOpen, line: 1, column: code.indexOf('{') + 1 },
        { messageId: expectedClose, line: 1, column: code.indexOf('}') + 1 },
      ],
    })),
  ],
})
