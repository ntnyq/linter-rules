import { runInNewContext } from 'node:vm'
import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import { plugin } from '../../src'
import { $, runRuleTests } from '../helpers/runRuleTests'

const RULE_NAME = 'indent-unindent'
const escapedTemplates = [
  { content: 'first\\\nsecond', expected: 'firstsecond' },
  { content: 'first\\nsecond', expected: 'first\nsecond' },
  { content: 'first\\x0asecond', expected: 'first\nsecond' },
  { content: 'first\\u{a}second', expected: 'first\nsecond' },
  { content: '\\tfirst\n second', expected: 'first\nsecond' },
]

function toCode(...lines: string[]) {
  return lines.join('\n')
}

runRuleTests(RULE_NAME, {
  valid: [
    {
      name: 'accepts consistently indented CRLF templates',
      code: 'const value = unindent`\r\n  first\r\n\r\n  second\r\n`',
    },
    {
      code: toCode('const value = $`', '  first', '', '  second', '`'),
    },
    {
      code: toCode(
        'function render() {',
        '  return unindent`',
        '    first',
        '',
        '    second',
        '  `',
        '}',
      ),
    },
    {
      code: toCode('const value = dedent`', '    first', '', '    second', '`'),
      options: [
        {
          indent: 4,
          tags: ['dedent'],
        },
      ],
    },
    {
      code: toCode(
        `const interpolated = $\`hello \${name}\``,
        'const memberTag = String.raw`first`',
        'const unknownTag = html`first`',
      ),
    },
  ],
  invalid: [
    {
      name: 'reports excessive indentation without allocating it',
      code: 'const value = $`first`',
      options: [{ indent: 1e12 }],
      errors: [{ messageId: 'indentUnindent' }],
      output: null,
    },
    {
      name: 'bounds the total padding added across lines',
      code: ' '.repeat(2048) + 'const value = $`\n' + 'a\n'.repeat(1024) + '`',
      errors: [{ messageId: 'indentUnindent' }],
      output: null,
    },
    ...escapedTemplates.map(({ content }) => ({
      name: `reports without rewriting escaped content: ${content}`,
      code: toCode('const value = $`', content, '`'),
      errors: [{ messageId: 'indentUnindent', line: 1, column: 16 }],
      output: null,
    })),
    {
      name: 'preserves CRLF continuations',
      code: 'const value = $`\r\nfirst\\\r\nsecond\r\n`',
      errors: [{ messageId: 'indentUnindent' }],
      output: null,
    },
    {
      name: 'preserves a tagged template with an invalid escape',
      code: 'const value = $`\\8`',
      errors: [{ messageId: 'indentUnindent' }],
      output: null,
    },
    {
      name: 'ignores escaped backslashes when looking for escaped newlines',
      code: toCode('const value = $`', 'first\\\\nsecond', '`'),
      errors: [{ messageId: 'indentUnindent' }],
      output: toCode('const value = $`', '  first\\\\nsecond', '`'),
    },
    {
      name: 'keeps later expressions on the line covered by a directive',
      code: '// @ts-ignore\nconst value = $`first` + missing',
      errors: [{ messageId: 'indentUnindent' }],
      output: null,
    },
    {
      name: 'preserves CRLF and removes whitespace-only content',
      code: 'function render() {\r\n  return unindent`\r\nfirst\r\n \r\nsecond\r\n  `\r\n}',
      errors: [{ messageId: 'indentUnindent' }],
      output:
        'function render() {\r\n  return unindent`\r\n    first\r\n\r\n    second\r\n  `\r\n}',
    },
    {
      name: 'removes indentation from an otherwise empty line',
      code: toCode('const value = $`', '  first', '  ', '  second', '`'),
      errors: [{ messageId: 'indentUnindent' }],
      output: toCode('const value = $`', '  first', '', '  second', '`'),
    },
    {
      name: 'indents content but leaves nested blank lines empty',
      code: toCode(
        'function render() {',
        '  return unIndent`',
        'first',
        ' ',
        'second',
        '  `',
        '}',
      ),
      errors: [{ messageId: 'indentUnindent' }],
      output: toCode(
        'function render() {',
        '  return unIndent`',
        '    first',
        '',
        '    second',
        '  `',
        '}',
      ),
    },
    {
      name: 'supports custom tags and indentation',
      code: toCode('const value = dedent`', 'first', '\t', 'second', '`'),
      options: [
        {
          indent: 4,
          tags: ['dedent'],
        },
      ],
      errors: [{ messageId: 'indentUnindent' }],
      output: toCode(
        'const value = dedent`',
        '    first',
        '',
        '    second',
        '`',
      ),
    },
    {
      name: 'expands a single-line tagged template',
      code: 'const value = unindent`first`',
      errors: [{ messageId: 'indentUnindent' }],
      output: toCode('const value = unindent`', '  first', '`'),
    },
  ],
})

it.each(escapedTemplates)(
  'preserves the runtime value of $content',
  ({ content, expected }) => {
    const source = toCode('$`', content, '`')
    const result = new Linter().verifyAndFix(source, {
      plugins: { ntnyq: plugin },
      rules: { [`ntnyq/${RULE_NAME}`]: 'error' },
    })
    expect(runInNewContext(source, { $ })).toBe(expected)
    expect(runInNewContext(result.output, { $ })).toBe(expected)
  },
)
