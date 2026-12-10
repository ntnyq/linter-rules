import { $, runRuleTests } from '../helpers/runRuleTests'

const RULE_NAME = 'no-explicit-void-return-type'

runRuleTests(RULE_NAME, {
  valid: [
    {
      code: $`
        function cleanup() {}
        const dispose = () => {}
        const load = async () => {}
        function getValue(): undefined {
          return undefined
        }
        const loadValue = async (): Promise<undefined> => undefined
      `,
    },
    {
      code: $`
        type Callback = () => void
        type AsyncCallback = () => Promise<void>
        interface Service {
          cleanup(): void
          load(): Promise<void>
        }
        declare function cleanup(): void
        declare function load(): Promise<void>
        abstract class BaseService {
          abstract cleanup(): void
          abstract load(): Promise<void>
        }
      `,
    },
    {
      code: $`
        const load = async (): PromiseLike<void> => Promise.resolve()
        const loadMaybe = async (): Promise<void | undefined> => undefined
        const loadGlobal = async (): globalThis.Promise<void> => undefined
      `,
    },
  ],
  invalid: [
    {
      code: $`
        function cleanup(): void {
          cleanupResource()
        }
        const dispose = function (): void {
          cleanupResource()
          return
        }
        const reset = (): void => {
          if (shouldSkipReset) {
            return
          }
          cleanupResource()
        }
        class Service {
          cleanup(): void {
            cleanupResource()
          }
          async load(): Promise<void> {
            await loadResource()
          }
        }
        const service = {
          cleanup(): void {
            cleanupResource()
            return
          },
          async load(): Promise<void> {
            await loadResource()
          },
        }
        const outer = (): void => {
          const nested = () => {
            return 1
          }
          void nested()
        }
      `,
      errors: Array.from({ length: 8 }, () => ({
        messageId: 'noExplicitVoidReturnType',
      })),
      output: $`
        function cleanup() {
          cleanupResource()
        }
        const dispose = function () {
          cleanupResource()
          return
        }
        const reset = () => {
          if (shouldSkipReset) {
            return
          }
          cleanupResource()
        }
        class Service {
          cleanup() {
            cleanupResource()
          }
          async load() {
            await loadResource()
          }
        }
        const service = {
          cleanup() {
            cleanupResource()
            return
          },
          async load() {
            await loadResource()
          },
        }
        const outer = () => {
          const nested = () => {
            return 1
          }
          void nested()
        }
      `,
    },
    {
      code: 'const run = ()\n  : void => {}',
      errors: [
        {
          messageId: 'noExplicitVoidReturnType',
          line: 2,
          column: 3,
          endLine: 2,
          endColumn: 9,
        },
      ],
      output: 'const run = () => {}',
    },
    {
      code: 'const run = async ()\r\n  : Promise<void> => {}',
      errors: [{ messageId: 'noExplicitVoidReturnType' }],
      output: 'const run = async () => {}',
    },
    ...['\r', '\u2028', '\u2029'].map(newline => ({
      code: `const run = ()${newline}  : void => {}`,
      errors: [{ messageId: 'noExplicitVoidReturnType' }],
      output: 'const run = () => {}',
    })),
    {
      code: 'const run = () /* keep */: void => {}',
      errors: [{ messageId: 'noExplicitVoidReturnType' }],
      output: 'const run = () /* keep */ => {}',
    },
    {
      code: 'export default [{ run(): void {}, task: (): void => {} }]',
      errors: [
        { messageId: 'noExplicitVoidReturnType' },
        { messageId: 'noExplicitVoidReturnType' },
      ],
      output: 'export default [{ run() {}, task: () => {} }]',
    },
    {
      code: 'class Service { task = (): void => {} }',
      errors: [{ messageId: 'noExplicitVoidReturnType' }],
      output: 'class Service { task = () => {} }',
    },
    {
      code: 'const run = ()\n  : void => work()',
      errors: [
        {
          messageId: 'noExplicitVoidReturnType',
          suggestions: [
            {
              messageId: 'removeReturnType',
              output: 'const run = () => work()',
            },
          ],
        },
      ],
      output: null,
    },
    ...[
      'const run = () // keep\n  : void => {}',
      'const run = () /* keep\n  this */: void => work()',
      '// @ts-ignore\nconst run = ()\n  : void => {}',
    ].map(code => ({
      code,
      errors: [{ messageId: 'noExplicitVoidReturnType' }],
      output: null,
    })),
    ...[
      'export const f = ((): void => {}) satisfies () => void | undefined',
      'const f = (function (): void {}) satisfies () => void | undefined',
      'const f = (async (): Promise<void> => {}) satisfies () => Promise<void | undefined>',
      'const f: Callback = (): void => {}',
      'const result = run((): void => {})',
      'run([{ nested: { task(): void {} } }])',
      'const service = { task(): void {} } satisfies Service',
      'class Service { task: Callback = (): void => {} }',
      'class Service { get x(): void { return } set x(v: number) {} }',
      'const service = { get x(): void { return }, set x(v: number) {} }',
      'declare function fail(): never\nexport const stop = (): void => { fail() }',
      'const stop = function (): void { fail() }',
      'const service = { stop(): void { fail() } }',
      'const stop = async (): Promise<void> => { fail() }',
      'const stop = (): void => { if (true) throw new Error() }',
      'const stop = (): void => { const x = (() => { throw 1 })() }',
      'const stop = (): void => { (fail(), 1) }',
      'const stop = (): void => { if (true) for (;;) {} }',
      'const stop = (): void => { const inner = () => { return }; fail() }',
      'const expression = (): void => console.log("done")',
      'const returnsUndefined = (): void => { return undefined }',
      'const throws = (): void => { throw new Error("failed") }',
      'const loops = (): void => { while (true) {} }',
      'const recursive = (): void => recursive()',
      'const promiseFactory = (): Promise<void> => new Promise(resolve => resolve())',
      'const asyncReturnsUndefined = async (): Promise<void> => { return undefined }',
      'const asyncThrows = async (): Promise<void> => { throw new Error("failed") }',
      'const invalidAsync = async (): void => {}',
    ].map(code => ({
      code,
      errors: [
        {
          messageId: 'noExplicitVoidReturnType',
          suggestions: [
            {
              messageId: 'removeReturnType',
              output: code.replace(/: (?:Promise<void>|void)/u, ''),
            },
          ],
        },
      ],
      output: null,
    })),
    {
      code: $`
        const sync = (): /* keep sync contract */ void => {}
        const asyncTask = async (): Promise<
          /* keep async contract */ void
        > => {}
      `,
      errors: [
        { messageId: 'noExplicitVoidReturnType' },
        { messageId: 'noExplicitVoidReturnType' },
      ],
      output: null,
    },
    {
      code: $`
        const outer = (): void => {
          const inner = () => {
            return undefined
          }
          void inner()
        }
      `,
      errors: [{ messageId: 'noExplicitVoidReturnType' }],
      output: $`
        const outer = () => {
          const inner = () => {
            return undefined
          }
          void inner()
        }
      `,
    },
  ],
})
