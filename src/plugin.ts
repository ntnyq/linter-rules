import type { RuleDefinition } from '@eslint/core'
import { eslintCompatPlugin } from '@oxlint/plugins'
import { rules } from './rules/index.ts'

/**
 * Shared ESLint and Oxlint plugin, available as both the default export and
 * the named export `plugin`. Both hosts call the same `create` methods with
 * their own rule contexts.
 *
 * @example
 *
 * ```typescript
 * import { Linter } from 'eslint'
 * import { plugin } from '@ntnyq/linter-rules'
 *
 * const result = new Linter().verifyAndFix('const read = () => ({ id })', {
 *   plugins: { ntnyq: plugin },
 *   rules: { 'ntnyq/return-object-multiline': 'error' },
 * })
 * console.log(result.output) // => 'const read = () => ({\nid\n})'
 * ```
 */
export const plugin = eslintCompatPlugin({
  meta: {
    name: 'ntnyq',
  },
  rules,
}) as {
  /**
   * Plugin identity reported to the linter.
   */
  meta: {
    /**
     * The plugin name, `ntnyq`.
     */
    name: string
  }
  /**
   * Rule definitions keyed by their IDs without the plugin prefix.
   */
  rules: {
    [Name in keyof typeof rules]: (typeof rules)[Name] & RuleDefinition
  }
}
