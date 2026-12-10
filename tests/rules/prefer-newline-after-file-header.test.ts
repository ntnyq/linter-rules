import { $, runRuleTests } from '../helpers/runRuleTests'

const RULE_NAME = 'prefer-newline-after-file-header'

runRuleTests(RULE_NAME, {
  valid: [
    {
      name: 'no-file-header',
      filename: 'no-file-header.ts',
      code: $`
        export const foobar = 'foobar'
      `,
    },
    {
      code: '/** @file API */\n\n/** Client configuration. */\nexport const config = {}',
    },
    { code: '/** @file API */\n// comments only' },
    {
      name: 'no-node',
      filename: 'no-node.ts',
      code: $`
        /**
         * @file eslint config
         */
      `,
    },
    {
      name: 'not-start-header',
      filename: 'not-start-header.ts',
      code: $`
           /**
        * @file eslint config
        */
      `,
    },
    {
      name: 'not-top-header',
      filename: 'not-top-header.ts',
      code: $`
        export const foobar = 'foobar'

        /**
        * @file eslint config
        */
      `,
    },
    {
      name: 'line-comment',
      filename: 'line-comment.ts',
      code: $`
        // file eslint config
        export const foobar = 'foobar'
      `,
    },
    {
      name: 'one-newline',
      filename: 'one-newline.ts',
      code: $`
        /**
         * @file eslint config
         */

        export const foobar = 'foobar'
      `,
    },
    {
      name: 'not-file-header-jsdoc',
      filename: 'not-file-header-jsdoc.ts',
      code: $`
        /**
         * @foobar eslint config
         */

        export const foobar = 'foobar'
      `,
    },
    {
      name: 'multi-newline',
      filename: 'multi-newline.ts',
      code: $`
        /**
         * @file eslint config
         */



        export const foobar = 'foobar'
      `,
    },
    {
      name: 'empty-tags',
      filename: 'empty-tags.ts',
      code: $`
        /** plain header */export const foobar = 'foobar'
      `,
      options: [
        {
          tags: [],
        },
      ],
    },
  ],
  invalid: [
    ...['/** Client configuration. */', '// Note', '/* multi\n\nline */'].map(
      comment => ({
        code: `/** @file API */\n${comment}\nexport const config = {}`,
        errors: [
          { messageId: 'missingBlankLineAfterHeader', line: 2, column: 1 },
        ],
        output: `/** @file API */\n\n${comment}\nexport const config = {}`,
      }),
    ),
    {
      code: '/** @file API */ /** Docs. */\nexport const config = {}',
      errors: [{ messageId: 'missingBlankLineAfterHeader' }],
      output: '/** @file API */\n\n /** Docs. */\nexport const config = {}',
    },
    {
      code: '/** @file API */ // @ts-ignore\nunknownField()',
      errors: [{ messageId: 'missingBlankLineAfterHeader' }],
      output: null,
    },
    {
      code: '/** @file API */\n// @ts-expect-error\nunknownField()',
      errors: [{ messageId: 'missingBlankLineAfterHeader' }],
      output: '/** @file API */\n\n// @ts-expect-error\nunknownField()',
    },
    ...['', '\n'].map(separator => ({
      code: `/**\n * @file eslint config\n */${separator}export const foobar = 'foobar'`,
      errors: [{ messageId: 'missingBlankLineAfterHeader' }],
      output: `/**\n * @file eslint config\n */\n\nexport const foobar = 'foobar'`,
    })),
    ...['@foobar', '['].map(tag => ({
      code: `/**\n * ${tag} custom header\n */export const foobar = 'foobar'`,
      options: [{ tags: [tag] }],
      errors: [{ messageId: 'missingBlankLineAfterHeader' }],
      output: `/**\n * ${tag} custom header\n */\n\nexport const foobar = 'foobar'`,
    })),
    {
      name: 'preserves CRLF line endings',
      code: '/** @file header */\r\nconst value = 1',
      errors: [{ messageId: 'missingBlankLineAfterHeader' }],
      output: '/** @file header */\r\n\r\nconst value = 1',
    },
  ],
})
