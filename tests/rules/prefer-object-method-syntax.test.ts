import { runInNewContext } from 'node:vm'
import parserTypeScript from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import ts from 'typescript'
import { it, expect } from 'vitest'
import { plugin } from '../../src'
import { $, runRuleTests } from '../helpers/runRuleTests'

const RULE_NAME = 'prefer-object-method-syntax'

runRuleTests(RULE_NAME, {
  valid: [
    {
      code: $`
        const object = {
          'Program > YAMLPair': (node: unknown) => {
            report(node)
          },
          'Program:exit': function () {},
          'quoted': async function () {},
          ['computed']: function* () {},
          'lexical': () => {
            return this.value
          },
        }
      `,
      options: [
        {
          allowArrowFunctions: 'singleLineOnly',
          avoidQuotes: true,
          fix: true,
        },
      ],
    },
    {
      code: $`
        const dispose = () => {}
        const object = {
          dispose,
          method() {},
          async asyncMethod() {},
          *generatorMethod() {},
          async *asyncGeneratorMethod() {},
          get value() {
            return 1
          },
          set value(value) {
            console.log(value)
          },
        }
      `,
    },
    {
      code: $`
        const object = {
          dispose: () => {},
        }
      `,
      options: [
        {
          allowArrowFunctions: true,
        },
      ],
    },
    {
      code: $`
        const object = {
          dispose: () => {},
        }
      `,
      options: [
        {
          allowArrowFunctions: 'singleLineOnly',
        },
      ],
    },
    {
      code: $`
        const object = {
          computed: () => value,
          get: function () {},
          ['set']: function () {},
        }
      `,
      options: [
        {
          allowedPropertyNames: ['computed', 'get', 'set'],
        },
      ],
    },
    {
      code: $`
        const object = {
          __proto__: function () {},
        }
      `,
    },
    {
      code: $`
        const object = {
          callback: (() => {}) as () => void,
        }
      `,
    },
    {
      code: 'const prefix = "ren"; const key = prefix + "der"; const api = { [key]: function () {} }',
      options: [{ allowedPropertyNames: ['render'] }],
    },
  ],
  invalid: [
    {
      code: 'const key = "render"; { const key = "close"; const api = { [key]: () => {} } }',
      options: [{ allowedPropertyNames: ['render'], fix: true }],
      errors: [
        {
          messageId: 'preferMethodSyntax',
          data: { propertyName: 'close' },
          line: 1,
          column: 67,
        },
      ],
      output:
        'const key = "render"; { const key = "close"; const api = { [key]() {} } }',
    },
    {
      code: 'let key = "render"; const api = { [key]: () => {} }',
      options: [{ allowedPropertyNames: ['render'], fix: true }],
      errors: [
        {
          messageId: 'preferMethodSyntax',
          data: { propertyName: '[key]' },
        },
      ],
      output: 'let key = "render"; const api = { [key]() {} }',
    },
    {
      name: 'does not move expressions off a line covered by a directive',
      code: 'const object = { read: () =>\n  // @ts-expect-error\n  1, value: missing }',
      options: [{ fix: true }],
      errors: [{ messageId: 'preferMethodSyntax', suggestions: [] }],
      output: null,
    },
    ...['this', 'this.Item', 'this.UI.Item', 'arguments.Item'].map(tag => ({
      name: `preserves the lexical binding in <${tag} />`,
      filename: 'view.tsx',
      code: `function create() { return { view: () => { return <${tag} /> } } }`,
      options: [{ fix: true }],
      errors: [{ messageId: 'preserveLexicalBindings', suggestions: [] }],
      output: null,
    })),
    {
      name: 'ignores JSX attribute and member property names',
      filename: 'view.tsx',
      code: 'const ui = { view: () => { return <UI.this this /> } }',
      options: [{ fix: true }],
      errors: [{ messageId: 'preferMethodSyntax' }],
      output: 'const ui = { view() { return <UI.this this /> } }',
    },
    ...[
      'eval!',
      '(eval as typeof eval)',
      '(eval satisfies typeof eval)',
      '(<typeof eval>eval!)',
    ].map(callee => ({
      name: `preserves direct calls through ${callee}`,
      code: `const object = { read: () => { return ${callee}('this.id') } }`,
      options: [{ fix: true }],
      errors: [{ messageId: 'preserveLexicalBindings', suggestions: [] }],
      output: null,
    })),
    {
      name: 'allows indirect eval through optional chaining',
      code: "const object = { read: () => { return eval!?.('x') } }",
      options: [{ fix: true }],
      errors: [{ messageId: 'preferMethodSyntax' }],
      output: "const object = { read() { return eval!?.('x') } }",
    },
    ...['async /* keep */ function*', 'async function /* keep */ *'].map(
      modifiers => ({
        name: `keeps comments inside ${modifiers}`,
        code: `const object = { read: ${modifiers} () {} }`,
        options: [{ fix: true }],
        errors: [{ messageId: 'preferMethodSyntax', suggestions: [] }],
        output: null,
      }),
    ),
    ...[
      'function create() { { const arguments = 42; return { read: () => { return arguments } } } }',
      'function create() { try {} catch (arguments) { return { read: () => { return arguments } } } }',
      'function create() { { const arguments = 42; return { read: () => { return () => arguments } } } }',
    ].map(code => ({
      name: 'preserves arguments bindings inherited from nested scopes',
      code,
      languageOptions: { sourceType: 'script' as const },
      options: [{ fix: true }],
      errors: [{ messageId: 'preserveLexicalBindings' }],
      output: null,
    })),
    ...[
      'var arguments; return arguments',
      'var arguments = typeof arguments; return arguments',
      'if (false) { var arguments } return arguments',
    ].map(body => ({
      name: `preserves the initial value of a var binding: ${body}`,
      code: `const api = { run: () => { ${body} } }; api.run()`,
      languageOptions: { sourceType: 'script' as const },
      options: [{ fix: true }],
      errors: [{ messageId: 'preserveLexicalBindings', suggestions: [] }],
      output: null,
    })),
    ...[
      ['arguments', 'return arguments'],
      ['arguments', 'var arguments; return arguments'],
      ['', 'let arguments; return arguments'],
    ].map(([params, body]) => ({
      name: `can convert an arrow that shadows arguments: (${params}) ${body}`,
      code: `const api = { run: (${params}) => { ${body} } }`,
      languageOptions: { sourceType: 'script' as const },
      options: [{ fix: true }],
      errors: [{ messageId: 'preferMethodSyntax' }],
      output: `const api = { run(${params}) { ${body} } }`,
    })),
    {
      name: 'can convert arrows that declare their own arguments binding',
      code: 'const object = { read: () => { const arguments = 42; return arguments } }',
      languageOptions: { sourceType: 'script' },
      options: [{ fix: true }],
      errors: [{ messageId: 'preferMethodSyntax' }],
      output:
        'const object = { read() { const arguments = 42; return arguments } }',
    },
    {
      code: $`
        const config = {
          vite: () => ({
            css: { devSourcemap: true },
          }),
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [{ messageId: 'preferMethodSyntax' }],
      output: $`
        const config = {
          vite() { return ({
            css: { devSourcemap: true },
          }) },
        }
      `,
    },
    {
      code: $`
        const object = {
          'Program:exit': () => {
            cleanup()
          },
          ['quoted']: async function () {},
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
      ],
      output: $`
        const object = {
          'Program:exit'() {
            cleanup()
          },
          async ['quoted']() {},
        }
      `,
    },
    {
      code: $`
        const object = {
          'Program:exit': () => {},
          dispose: () => {},
          1: async function () {},
          [methodName]: async function () {},
        }
      `,
      options: [
        {
          avoidQuotes: true,
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
      ],
      output: $`
        const object = {
          'Program:exit': () => {},
          dispose() {},
          async 1() {},
          async [methodName]() {},
        }
      `,
    },
    {
      code: 'const object = { foo: function () {}, dispose: () => {} }',
      errors: [
        {
          messageId: 'preferMethodSyntax',
          suggestions: [
            {
              messageId: 'convertToMethodUnconstructible',
              output: 'const object = { foo() {}, dispose: () => {} }',
            },
          ],
        },
        {
          messageId: 'preferMethodSyntax',
          suggestions: [
            {
              messageId: 'convertToMethod',
              output: 'const object = { foo: function () {}, dispose() {} }',
            },
          ],
        },
      ],
      output: null,
    },
    {
      code: $`
        const object = {
          asyncTask: async function <T>(value: T): Promise<T> {
            return value
          },
          iterator: function* () {
            yield 1
          },
          stream: async function* () {
            yield 1
          },
          dispose: async force => {
            cleanup(force)
          },
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
      ],
      output: $`
        const object = {
          async asyncTask<T>(value: T): Promise<T> {
            return value
          },
          *iterator() {
            yield 1
          },
          async *stream() {
            yield 1
          },
          async dispose(force) {
            cleanup(force)
          },
        }
      `,
    },
    {
      code: $`
        const name = computed({
          get: () => model.value.name,
          read: () =>
            // Keep this expression comment.
            model.value.name,
          format: (
            value: string,
          ) => value.trim(),
          set: value => {
            model.value = { ...model.value, name: value }
          },
        })
      `,
      options: [
        {
          allowArrowFunctions: 'singleLineOnly',
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
      ],
      output: $`
        const name = computed({
          get: () => model.value.name,
          read() {
            // Keep this expression comment.
            return model.value.name
          },
          format(
            value: string,
          ) { return value.trim() },
          set(value) {
            model.value = { ...model.value, name: value }
          },
        })
      `,
    },
    {
      code: 'const object = { Foo: function () {} }',
      options: [{ fix: true }],
      errors: [
        {
          messageId: 'preferMethodSyntax',
          suggestions: [
            {
              messageId: 'convertToMethodUnconstructible',
              output: 'const object = { Foo() {} }',
            },
          ],
        },
      ],
      output: null,
    },
    {
      code: $`
        class Controller {
          document = document
          create() {
            return {
              dispose: () => {
                this.document.removeEventListener('click', listener)
              },
            }
          }
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [{ messageId: 'preserveLexicalBindings' }],
      output: null,
    },
    {
      code: $`
        function create() {
          return {
            inspect: () => {
              console.log(arguments, new.target)
            },
          }
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [{ messageId: 'preserveLexicalBindings' }],
      output: null,
    },
    {
      code: $`
        const object = {
          inspect: () => {
            return arguments
          },
          evaluate: () => {
            return eval('this')
          },
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preserveLexicalBindings' },
        { messageId: 'preserveLexicalBindings' },
      ],
      output: null,
    },
    {
      code: $`
        class Derived extends Base {
          create() {
            return {
              run: () => {
                super.run()
              },
            }
          }
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [{ messageId: 'preserveLexicalBindings' }],
      output: null,
    },
    {
      code: $`
        const object = {
          factory: () => {
            return function () {
              return this
            }
          },
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [{ messageId: 'preferMethodSyntax' }],
      output: $`
        const object = {
          factory() {
            return function () {
              return this
            }
          },
        }
      `,
    },
    {
      code: $`
        const object = {
          factory: () => {
            return () => this.value
          },
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [{ messageId: 'preserveLexicalBindings' }],
      output: null,
    },
    {
      code: $`
        const object = {
          calculate: value => value * 2,
          recursive: function inner() {
            return inner()
          },
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
      ],
      output: null,
    },
    {
      code: $`
        const object = {
          [methodName]: async function () {},
          ['__proto__']: async function () {},
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
      ],
      output: $`
        const object = {
          async [methodName]() {},
          async ['__proto__']() {},
        }
      `,
    },
    {
      code: $`
        const object = {
          dispose: /* keep this comment */ () => {},
          update: value /* keep this comment too */ => {},
          read: () =>
            result /* keep this trailing comment */,
        }
      `,
      options: [
        {
          fix: true,
        },
      ],
      errors: [
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
        { messageId: 'preferMethodSyntax' },
      ],
      output: null,
    },
  ],
})

it('preserves the instance used by JSX and direct eval at runtime', () => {
  const source = $`
    class Widget {
      id = 42
      Item = () => 'item'
      render() {
        return {
          view: () => { return <this.Item /> },
          read: () => { return eval!('this.id') },
        }
      }
    }
    const api = new Widget().render()
    const result = [api.view(), api.read()]
    result
  `
  const { output, messages } = new Linter().verifyAndFix(
    source,
    {
      files: ['**/*.tsx'],
      languageOptions: { parser: parserTypeScript },
      plugins: { ntnyq: plugin },
      rules: { [`ntnyq/${RULE_NAME}`]: ['error', { fix: true }] },
    },
    { filename: 'widget.tsx' },
  )
  expect(messages.map(message => message.messageId)).toEqual([
    'preserveLexicalBindings',
    'preserveLexicalBindings',
  ])
  const { outputText } = ts.transpileModule(output, {
    fileName: 'widget.tsx',
    compilerOptions: {
      target: ts.ScriptTarget.ESNext,
      jsx: ts.JsxEmit.React,
      jsxFactory: 'render',
    },
  })
  expect(
    runInNewContext(outputText, {
      render: (component: () => string) => component(),
    }),
  ).toEqual(['item', 42])
})

it.each([
  '({\n  enabled: true,\n})',
  '(({\n  enabled: true,\n}))',
  '(\n  first(),\n  second()\n)',
  '(/* keep this comment */\n  value\n)',
  '(// keep this comment\n  value\n)',
])('should preserve parenthesized arrow expressions: %s', expression => {
  const linter = new Linter()
  const config = {
    languageOptions: {
      parser: parserTypeScript,
    },
    plugins: { ntnyq: plugin },
    rules: {
      [`ntnyq/${RULE_NAME}`]: ['error', { fix: true }],
    },
  } satisfies Linter.Config
  const result = linter.verifyAndFix(
    `const config = { vite: () => ${expression} }`,
    config,
  )

  expect(result.fixed).toBe(true)
  expect(result.messages).toEqual([])
  expect(result.output).toBe(
    `const config = { vite() { return ${expression} } }`,
  )
  expect(linter.verifyAndFix(result.output, config)).toEqual({
    fixed: false,
    messages: [],
    output: result.output,
  })
})

it.each([
  $`
    'Program > YAMLPair': (node: unknown) => {
      report(node)
    }
  `,
  $`
    'Program > YAMLPair': function (node: unknown) {
      report(node)
    }
  `,
  $`
    ['Program > YAMLPair']: async function (node: unknown) {
      report(node)
    }
  `,
])('should coexist with object-shorthand avoidQuotes: %s', property => {
  const linter = new Linter()
  const code = `const listeners = { ${property} }`
  const result = linter.verifyAndFix(code, {
    languageOptions: {
      parser: parserTypeScript,
    },
    plugins: { ntnyq: plugin },
    rules: {
      'object-shorthand': ['error', 'always', { avoidQuotes: true }],
      [`ntnyq/${RULE_NAME}`]: [
        'error',
        {
          allowArrowFunctions: 'singleLineOnly',
          avoidQuotes: true,
          fix: true,
        },
      ],
    },
  })

  expect(result.messages).toEqual([])
  expect(result.fixed).toBe(false)
  expect(result.output).toBe(code)
})
