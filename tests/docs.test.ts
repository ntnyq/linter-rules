import { readFileSync, readdirSync } from 'node:fs'
import parser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { assert, expect, it } from 'vitest'
import { groups } from '../docs/.vitepress/navigation'
import { plugin } from '../src'

const names = Object.keys(plugin.rules).toSorted()

it('lists each public rule once in the documentation sidebar', () => {
  expect(groups.flatMap(group => group.rules).toSorted()).toEqual(names)
})

function readExample(page: string) {
  // Each diff demonstrates the last configuration shown before it.
  const diff = /```diff\n([\s\S]+?)\n```/u.exec(page)
  assert(diff?.[1], 'Expected a before-and-after diff')
  const configs = page
    .slice(0, diff.index)
    .matchAll(/```json\n([\s\S]+?)\n```/gu)
  const config = [...configs].at(-1)?.[1]
  assert(config, 'Expected a JSON rules object before the diff')

  const lines = diff[1].split('\n')
  function without(prefix: string) {
    return lines
      .filter(line => !line.startsWith(prefix))
      .map(line => line.slice(1))
      .join('\n')
  }

  return {
    rules: JSON.parse(config) as Linter.RulesRecord,
    before: without('+'),
    after: without('-'),
  }
}

for (const locale of ['', 'zh/']) {
  const directory = new URL(`../docs/${locale}rules/`, import.meta.url)
  const index = readFileSync(new URL('index.md', directory), 'utf8')

  it(`documents every public rule in /${locale}rules/`, () => {
    const pages = readdirSync(directory).filter(file => file !== 'index.md')
    expect(pages.toSorted()).toEqual(names.map(name => `${name}.md`))
    for (const name of names) {
      expect(index).toContain(`[${name}](./${name})`)
    }
  })

  it.each(Object.entries(plugin.rules))(
    `checks the example in /${locale}rules/%s`,
    (name, rule) => {
      const page = readFileSync(new URL(`${name}.md`, directory), 'utf8')
      const id = `ntnyq/${name}`
      const { rules, before, after } = readExample(
        page.replaceAll('\r\n', '\n'),
      )
      expect(page).toContain(`# ${id}`)
      expect(Object.keys(rules)).toEqual([id])

      const linter = new Linter()
      const config = {
        languageOptions: { parser },
        plugins: { ntnyq: plugin },
        rules,
      }
      const messages = linter.verify(before, config)
      expect(messages.map(message => message.ruleId)).toContain(id)
      expect(linter.verify(after, config)).toEqual([])
      expect(linter.verifyAndFix(before, config).output).toBe(
        rule.meta?.fixable ? after : before,
      )
    },
  )
}
