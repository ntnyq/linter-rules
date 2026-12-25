import { RULE_DOCS_BASE_URL } from '../constants/index.ts'

/**
 * Builds the documentation link reported by a rule.
 *
 * @param name - Rule ID such as `const-naming`, without a prefix or extension
 * @returns GitHub URL used by `meta.docs.url` for the rule's Markdown page
 */
export function getRuleDocsUrl(name: string) {
  return `${RULE_DOCS_BASE_URL}/${name}.md`
}
