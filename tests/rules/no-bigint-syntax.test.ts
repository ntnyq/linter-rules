import { $, runRuleTests } from '../helpers/runRuleTests'

runRuleTests('no-bigint-syntax', {
  valid: [
    ...[
      'const count = 1',
      "const label = 'bigint'",
      "value === 'bigint'",
      "typeof value === 'number'",
      "typeof value + 'bigint'",
      "'bigint' < typeof value",
      "switch (kind) { case 'bigint': break }",
      "switch (typeof value) { case 'number': break; default: break }",
      'BigInt(1)',
      'globalThis.BigInt.asIntN(64, value)',
      'new BigInt64Array(1)',
      'type Value = bigint | BigInt | BigUint64Array',
    ].map(code => ({ code })),
    {
      code: $`
        typeof value === 'bigint'
        'bigint' != typeof value
        switch (typeof value) { case 'bigint': break }
      `,
      options: [{ checkTypeof: false }],
    },
  ],
  invalid: [
    ...['0n', '9007199254740993n', '1_000n', '0xFFn', '0b11n', '0o7n'].map(
      code => ({
        code,
        errors: [
          {
            messageId: 'unexpectedLiteral',
            line: 1,
            column: 1,
            endColumn: code.length + 1,
          },
        ],
        output: null,
      }),
    ),
    {
      code: 'type Sign = -1n | 1n',
      errors: [
        { messageId: 'unexpectedLiteral', line: 1, column: 14, endColumn: 16 },
        { messageId: 'unexpectedLiteral', line: 1, column: 19, endColumn: 21 },
      ],
      output: null,
    },
    ...['==', '===', '!=', '!=='].flatMap(operator =>
      [
        `typeof value ${operator} 'bigint'`,
        `'bigint' ${operator} typeof value`,
      ].map(code => {
        const column = code.indexOf("'bigint'") + 1
        return {
          code,
          errors: [
            {
              messageId: 'unexpectedTypeCheck',
              line: 1,
              column,
              endColumn: column + 8,
            },
          ],
          output: null,
        }
      }),
    ),
    {
      code: $`
        switch (typeof value) {
          case 'bigint':
            break
        }
      `,
      errors: [
        { messageId: 'unexpectedTypeCheck', line: 2, column: 8, endColumn: 16 },
      ],
      output: null,
    },
    {
      code: "typeof value === 'bigint'",
      options: [{}],
      errors: [
        {
          messageId: 'unexpectedTypeCheck',
          line: 1,
          column: 18,
          endColumn: 26,
        },
      ],
      output: null,
    },
    {
      code: "typeof 1n === 'bigint'",
      options: [{ checkTypeof: false }],
      errors: [
        { messageId: 'unexpectedLiteral', line: 1, column: 8, endColumn: 10 },
      ],
      output: null,
    },
  ],
})
