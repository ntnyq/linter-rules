import { expect, it } from 'vitest'
import defaultPlugin, { plugin } from '../src'

it('exposes the same plugin through the default and named exports', () => {
  expect(defaultPlugin).toBe(plugin)
  expect(Object.keys(plugin.rules).toSorted()).toEqual([
    'const-naming',
    'indent-unindent',
    'merge-exports',
    'no-bigint-syntax',
    'no-explicit-void-return-type',
    'no-non-ascii-logic',
    'no-readonly',
    'no-restricted-bindings',
    'no-trivial-type-aliases',
    'no-unnecessary-as-const',
    'object-curly-newline',
    'padding-line-between-statements',
    'prefer-newline-after-file-header',
    'prefer-object-method-syntax',
    'prefer-type-annotation',
    'require-top-level-jsdoc',
    'return-object-multiline',
    'separate-type-exports',
  ])
})
