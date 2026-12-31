import type { ESTree, Range } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import { createDirectiveGuard, getRuleDocsUrl } from '../utils/index.ts'

/**
 * Named and star exports eligible for grouping.
 */
type Declaration = ESTree.ExportNamedDeclaration | ESTree.ExportAllDeclaration

/**
 * A declaration or specifier that receives a diagnostic.
 */
type Issue = Declaration | ESTree.ExportSpecifier

/**
 * Reads the semantic name regardless of quoting or identifier escapes.
 *
 * @param node - Local or public name of an export specifier
 * @returns The name used to compare bindings
 */
function getName(node: ESTree.ExportSpecifier['exported']) {
  return node.type === 'Identifier' ? node.name : node.value
}

/**
 * Finds diagnostics independently of overlap with other groups.
 *
 * @param declarations - Exports with the same syntax, source, attributes and kind
 * @returns The affected nodes and deduplicated named specifiers
 */
function getExportIssues(declarations: Declaration[]) {
  if (declarations[0]?.type === 'ExportAllDeclaration') {
    return {
      issues: declarations.length > 1 ? declarations : [],
      specifiers: [],
    }
  }

  const unique = new Map<string, ESTree.ExportSpecifier>()
  let duplicate: ESTree.ExportSpecifier | undefined
  for (const node of declarations) {
    if (node.type === 'ExportAllDeclaration') {
      continue
    }
    for (const item of node.specifiers) {
      const key = JSON.stringify([item.exportKind, getName(item.exported)])
      if (unique.has(key)) {
        duplicate ??= item
      } else {
        unique.set(key, item)
      }
    }
  }

  const issue = declarations[1] ?? duplicate
  return {
    issues: issue ? [issue] : [],
    specifiers: Array.from(unique.values()),
  }
}

/**
 * Merges named exports and deduplicates star exports in each scope.
 */
export default defineTypedRule({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('merge-exports'),
      recommended: false,
      description:
        'merge named exports and remove duplicate specifiers and star exports',
    },
    fixable: 'code',
    schema: [],
    messages: {
      merge: 'Combine these named exports into one declaration.',
      duplicateStar: 'This star export is repeated.',
      duplicate: 'Remove duplicate export specifiers.',
      conflict: "Export '{{name}}' refers to different bindings.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode
    const isProtected = createDirectiveGuard(sourceCode)
    const disabledLines = new Set<number>()
    const disabledRanges: Range[] = []

    // A shared fix can edit a suppressed declaration before the linter
    // filters diagnostics. Track only directives that apply to this rule.
    const { directives } = sourceCode.getDisableDirectives()
    for (const { type, node, value } of directives) {
      // ESLint accepts quoted IDs and treats an empty list as all rules.
      const ids = value
        .split(',')
        .map(id => id.trim().replace(/^(['"])(.*)\1$/su, '$2'))
        .filter(Boolean)
      if (ids.length && !ids.includes(context.id)) {
        continue
      }

      const active = disabledRanges.at(-1)
      if (type === 'disable-next-line') {
        disabledLines.add(node.loc.end.line + 1)
      } else if (type === 'disable-line') {
        disabledLines.add(node.loc.start.line)
      } else if (type === 'disable') {
        if (active?.[1] !== Infinity) {
          disabledRanges.push([node.range[1], Infinity])
        }
      } else if (active?.[1] === Infinity) {
        active[1] = node.range[0]
      }
    }
    const hasDisableDirective =
      disabledLines.size > 0 || disabledRanges.length > 0

    /**
     * Checks the export keyword even when a duplicate spans multiple lines.
     *
     * @param node - Declaration to check against source directives
     * @returns Whether a line or block directive covers this declaration
     */
    function isDisabled(node: Declaration) {
      return (
        disabledLines.has(node.loc.start.line) ||
        disabledRanges.some(
          ([start, end]) => start <= node.range[0] && node.range[0] < end,
        )
      )
    }

    /**
     * Collects declarations before fixing so a later conflict protects both
     * bindings, even when they belong to different source modules.
     *
     * @param body - Statements in one lexical scope
     * @returns Conflict-free groups in order of first appearance
     */
    function collectExportGroups(body: readonly ESTree.Node[]) {
      const groups = new Map<string, Declaration[]>()
      const bindings = new Map<string, { key: string; group: string }>()
      const conflicts = new Set<string>()

      for (const node of body) {
        if (
          !(node.type === 'ExportNamedDeclaration' && node.specifiers.length) &&
          node.type !== 'ExportAllDeclaration'
        ) {
          continue
        }

        // Include the attribute clause but ignore the statement terminator.
        const attributes = node.source
          ? sourceCode.text
              .slice(node.source.range[1], node.range[1])
              .replace(/;$/u, '')
              .trim()
          : ''
        const source = node.source?.value ?? null
        // An inline-only statement can be erased by the compiler. Keep it
        // separate so moving a value into it cannot reorder module loading.
        const kind =
          node.exportKind === 'type'
            ? 'type'
            : node.type === 'ExportNamedDeclaration' &&
                node.specifiers.every(item => item.exportKind === 'type')
              ? 'inline'
              : 'value'
        const namespace =
          node.type === 'ExportAllDeclaration' && node.exported
            ? getName(node.exported)
            : null
        const group = JSON.stringify([
          node.type,
          source,
          attributes,
          kind,
          namespace,
        ])
        // Protected named exports still participate in conflict detection.
        // Star exports need every occurrence to identify the first one.
        if (node.type === 'ExportAllDeclaration' || !isDisabled(node)) {
          const declarations = groups.get(group) ?? []
          declarations.push(node)
          groups.set(group, declarations)
        }

        // A namespace export binds one public name, while a bare star has none.
        const items =
          node.type === 'ExportAllDeclaration' ? [node] : node.specifiers
        for (const item of items) {
          if (!item.exported) {
            continue
          }
          const name = getName(item.exported)
          const isType =
            node.exportKind === 'type' || item.exportKind === 'type'
          const id = JSON.stringify([isType, name])
          // A namespace is distinct from every named binding, including '*'.
          const local =
            item.type === 'ExportSpecifier' ? getName(item.local) : null
          const key = JSON.stringify([source, attributes, local])
          const previous = bindings.get(id)
          if (previous && previous.key !== key) {
            conflicts.add(previous.group)
            conflicts.add(group)
            context.report({
              node: item.exported,
              messageId: 'conflict',
              data: { name },
            })
          } else {
            bindings.set(id, { key, group })
          }
        }
      }

      for (const group of conflicts) {
        groups.delete(group)
      }
      return groups.values()
    }

    /**
     * Checks whether edits can preserve comments and directive targets.
     *
     * @param node - Declaration to edit
     * @param index - Zero for the retained declaration, positive for removals
     * @returns Whether the edit preserves comments and directive targets
     */
    function canFixDeclaration(node: Declaration, index: number) {
      return !(
        isProtected(node.loc.start.line, node.loc.end.line) ||
        sourceCode.getCommentsInside(node).length ||
        (index > 0 &&
          (sourceCode.getCommentsBefore(node).length ||
            sourceCode
              .getCommentsAfter(node)
              .some(comment => comment.loc.start.line === node.loc.end.line)))
      )
    }

    /**
     * Removes a redundant declaration while preserving statement boundaries.
     *
     * @param node - Declaration following the retained export
     * @returns The replacement range and any required separator
     */
    function getRemovalEdit(node: Declaration): { range: Range; text: string } {
      const previous = sourceCode.getTokenBefore(node, {
        includeComments: true,
      })!
      // vue-eslint-parser includes the closing tag in the script tokens.
      const after = sourceCode.getTokenAfter(node, { includeComments: true })
      const next = after?.value === '</script>' ? null : after
      // Keep the line break before a statement that follows on the same
      // line, otherwise automatic semicolon insertion can change.
      let start = node.range[0]
      if (previous.loc.end.line === node.loc.start.line) {
        start = previous.range[1]
      } else if (!next || next.loc.start.line !== node.loc.end.line) {
        const gap = sourceCode.text.slice(previous.range[1], start)
        const separator =
          /(?:\r\n|[\r\n\u2028\u2029])[^\S\r\n\u2028\u2029]*$/u.exec(gap)
        start -= separator?.[0].length ?? 0
      }
      // Without a separator, e.g. run() followed by (fn)() becomes
      // a chained call when the intervening export disappears.
      const following = sourceCode.getTokenAfter(node)
      const needsSeparator =
        following &&
        following.value !== '</script>' &&
        /^[([+\-/<`]/u.test(following.value)
      return { range: [start, node.range[1]], text: needsSeparator ? ';' : '' }
    }

    /**
     * Reports every issue and attaches overlapping edits to one diagnostic.
     *
     * @param body - Statements in one lexical scope
     */
    function checkExports(body: readonly ESTree.Node[]) {
      const edits: { range: Range; text: string }[] = []
      const issues: Issue[] = []
      let end = 0

      /**
       * Oxlint treats the full span of a multi-edit fix as occupied.
       * Only the first diagnostic needs to carry the shared fix.
       */
      function reportBatch() {
        const batch = edits.splice(0)
        for (const [index, node] of issues.splice(0).entries()) {
          context.report({
            node,
            messageId:
              node.type === 'ExportAllDeclaration'
                ? 'duplicateStar'
                : node.type === 'ExportSpecifier'
                  ? 'duplicate'
                  : 'merge',
            fix(fixer) {
              if (index !== 0 || !batch.length) {
                return null
              }
              return batch.map(edit =>
                fixer.replaceTextRange(edit.range, edit.text),
              )
            },
          })
        }
      }

      /**
       * Collects edits for one group, preserving the host's suppression checks.
       *
       * @param declarations - Exports to combine or deduplicate
       */
      function queueGroup(declarations: Declaration[]) {
        const [first, ...rest] = declarations
        const { issues: groupIssues, specifiers } =
          getExportIssues(declarations)
        if (!first || !groupIssues.length) {
          return
        }
        if (hasDisableDirective || first.range[0] >= end) {
          reportBatch()
        }
        if (hasDisableDirective && first.type === 'ExportAllDeclaration') {
          // Only the diagnostic on the declaration being removed owns its fix.
          for (const [index, node] of declarations.entries()) {
            context.report({
              node,
              messageId: 'duplicateStar',
              fix(fixer) {
                if (
                  index === 0 ||
                  isDisabled(node) ||
                  !canFixDeclaration(node, index)
                ) {
                  return null
                }
                const { range, text } = getRemovalEdit(node)
                return fixer.replaceTextRange(range, text)
              },
            })
          }
          return
        }
        for (const issue of groupIssues) {
          issues.push(issue)
        }
        if (!declarations.every(canFixDeclaration)) {
          return
        }
        end = Math.max(end, declarations.at(-1)!.range[1])
        if (first.type === 'ExportNamedDeclaration') {
          edits.push({
            range: [
              first.specifiers[0]!.range[0],
              first.specifiers.at(-1)!.range[1],
            ],
            text: specifiers.map(item => sourceCode.getText(item)).join(', '),
          })
        }
        for (const node of rest) {
          edits.push(getRemovalEdit(node))
        }
      }

      for (const group of collectExportGroups(body)) {
        queueGroup(group)
      }
      reportBatch()
    }

    return {
      Program: node => checkExports(node.body),
      TSModuleBlock: node => checkExports(node.body),
    }
  },
})
