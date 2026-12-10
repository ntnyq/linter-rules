import { RULE_DOCS_BASE_URL } from '../constants/index.ts'

/**
 * Builds the documentation link reported by a rule.
 *
 * @param name - Rule ID without the plugin prefix
 * @returns URL of the rule's Markdown page
 */
export function getRuleDocsUrl(name: string) {
  return `${RULE_DOCS_BASE_URL}/${name}.md`
}
