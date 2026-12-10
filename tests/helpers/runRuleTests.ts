import type { Options } from '@oxlint/plugins'
import parser from '@typescript-eslint/parser'
import { RuleTester as ESLintTester } from 'eslint'
import { RuleTester as OxlintTester } from 'oxlint/plugins-dev'
import { describe, it } from 'vitest'
import { plugin } from '../../src'

ESLintTester.describe = describe
ESLintTester.it = it
OxlintTester.describe = describe
OxlintTester.it = it

const eslint = new ESLintTester({ languageOptions: { parser } })
const oxlint = new OxlintTester({
  eslintCompat: true,
  languageOptions: { parserOptions: { lang: 'ts' } },
})

interface TestCase {
  code: string
  name?: string
  filename?: string
  languageOptions?: { sourceType: 'script' | 'module' }
  options?: Options
}

interface InvalidTestCase extends TestCase {
  errors: {
    messageId: string
    line?: number
    column?: number
    endLine?: number
    endColumn?: number
    data?: Record<string, string>
    suggestions?: { messageId: string; output: string }[]
  }[]
  output?: string | null
}

export function runRuleTests(
  name: keyof typeof plugin.rules,
  cases: { valid: TestCase[]; invalid: InvalidTestCase[] },
) {
  const rule = plugin.rules[name]
  eslint.run('eslint/' + name, rule, cases)
  oxlint.run('oxlint/' + name, rule, cases)
}

// Remove the indentation shared by lines in a multiline fixture.
export function $([source = '']: TemplateStringsArray) {
  const lines = source.split('\n').slice(1, -1)
  const indent = Math.min(
    ...lines.filter(line => line.trim()).map(line => line.search(/\S/u)),
  )
  return lines.map(line => line.slice(indent)).join('\n')
}
