import parser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { plugin } from '../../src'
import { $ } from '../helpers/runRuleTests'

const config = {
  languageOptions: { parser },
  plugins: { ntnyq: plugin },
  rules: { 'ntnyq/no-explicit-void-return-type': 'error' },
} satisfies Linter.Config

function createProgram(
  files: Map<string, string>,
  isolatedDeclarations = false,
) {
  const options: ts.CompilerOptions = {
    declaration: true,
    emitDeclarationOnly: true,
    isolatedDeclarations,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
    types: [],
  }
  const host = ts.createCompilerHost(options)
  const readFile = host.readFile
  host.readFile = file => files.get(file) ?? readFile(file)
  return ts.createProgram([...files.keys()], options, host)
}

it('respects isolatedDeclarations when the parser supplies a program', () => {
  const filename = 'exports.ts'
  const code = 'function run(): void {}\nexport { run }'
  const program = createProgram(new Map([[filename, code]]), true)
  const messages = new Linter().verify(
    code,
    {
      ...config,
      files: ['**/*.ts'],
      languageOptions: { parser, parserOptions: { programs: [program] } },
    },
    filename,
  )
  expect(messages).toMatchObject([
    {
      messageId: 'noExplicitVoidReturnType',
      suggestions: [{ messageId: 'removeReturnType' }],
    },
  ])
  expect(messages[0]?.fix).toBeUndefined()
})

it('preserves valid TypeScript and the emitted return types after fixing', () => {
  const code = $`
    declare function fail(): never
    export const run = ()
      : void => {}
    export function abort(): void { fail() }
    export const terminate = (): void => { fail() }
    export const stop = (): void => { if (true) throw new Error() }
    export const service = { stop(): void { fail() } }
    export const later = async (): Promise<void> => { fail() }
    export const f = ((): void => {}) satisfies () => void | undefined
    const g: typeof f = () => 1
    declare function invoke<T>(arg: () => T | undefined): T
    export const result = invoke((): void => {})
    export const api = { run(): void {} } satisfies { run(): void | undefined }
    export class Service { get x(): void { return } set x(v: number) {} }
  `
  const { output } = new Linter().verifyAndFix(code, config)
  expect(output).toContain('export const run = () => {}')
  expect(output).toContain('export function abort() { fail() }')

  const files = new Map([
    ['before.ts', code],
    ['after.ts', output],
  ])
  const program = createProgram(files)
  expect(ts.getPreEmitDiagnostics(program)).toEqual([])

  const declarations = new Map<string, string>()
  program.emit(undefined, (name, text) => declarations.set(name, text))
  expect(declarations.get('before.d.ts')).toContain('terminate: () => void')
  expect(declarations.get('after.d.ts')).toBe(declarations.get('before.d.ts'))
})
