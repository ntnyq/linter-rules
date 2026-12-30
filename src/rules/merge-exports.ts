import type { ESTree, Range } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import { createDirectiveGuard, getRuleDocsUrl } from '../utils/index.ts'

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
 * Consolidates named exports within each module or namespace.
 */
export default defineTypedRule({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('merge-exports'),
      recommended: false,
      description: 'merge named exports and remove duplicate specifiers',
    },
    fixable: 'code',
    schema: [],
    messages: {
      merge: 'Combine these named exports into one declaration.',
      duplicate: 'Remove duplicate export specifiers.',
      conflict: "Export '{{name}}' refers to different bindings.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode
    const isProtected = createDirectiveGuard(sourceCode)

    /**
     * Collects declarations before fixing so a later conflict protects both
     * bindings, even when they belong to different source modules.
     *
     * @param body - Statements in one lexical scope
     */
    function checkExports(body: readonly ESTree.Node[]) {
      const groups = new Map<string, ESTree.ExportNamedDeclaration[]>()
      const bindings = new Map<string, { key: string; group: string }>()
      const conflicts = new Set<string>()

      for (const node of body) {
        if (node.type !== 'ExportNamedDeclaration' || !node.specifiers.length) {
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
            : node.specifiers.every(item => item.exportKind === 'type')
              ? 'inline'
              : 'value'
        const group = JSON.stringify([source, attributes, kind])
        const declarations = groups.get(group) ?? []
        declarations.push(node)
        groups.set(group, declarations)

        for (const item of node.specifiers) {
          const name = getName(item.exported)
          const isType =
            node.exportKind === 'type' || item.exportKind === 'type'
          const id = JSON.stringify([isType, name])
          const key = JSON.stringify([source, attributes, getName(item.local)])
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

      // Oxlint treats the full span of a multi-edit fix as occupied. Batch
      // interleaved groups so neither one blocks the other's edits.
      const edits: { range: Range; text: string }[] = []
      let target:
        | ESTree.ExportNamedDeclaration
        | ESTree.ExportSpecifier
        | undefined
      let end = 0

      /**
       * Reports one atomic fix for the pending overlapping declarations.
       */
      function reportBatch() {
        if (!target) {
          return
        }
        const batch = edits.splice(0)
        context.report({
          node: target,
          messageId: target.type === 'ExportSpecifier' ? 'duplicate' : 'merge',
          fix: fixer =>
            batch.map(edit => fixer.replaceTextRange(edit.range, edit.text)),
        })
        target = undefined
      }

      for (const [group, declarations] of groups) {
        if (conflicts.has(group)) {
          continue
        }
        const [first, ...rest] = declarations
        const unique = new Map<string, ESTree.ExportSpecifier>()
        let duplicate: ESTree.ExportSpecifier | undefined
        for (const node of declarations) {
          for (const item of node.specifiers) {
            const key = JSON.stringify([
              item.exportKind,
              getName(item.exported),
            ])
            if (unique.has(key)) {
              duplicate ??= item
            } else {
              unique.set(key, item)
            }
          }
        }

        const issue = rest[0] ?? duplicate
        if (!first || !issue) {
          continue
        }

        // Removing a declaration can detach its documentation or change
        // which statement a suppression directive applies to.
        if (
          declarations.some(
            node =>
              isProtected(node.loc.start.line, node.loc.end.line) ||
              sourceCode.getCommentsInside(node).length ||
              (node !== first &&
                (sourceCode.getCommentsBefore(node).length ||
                  sourceCode
                    .getCommentsAfter(node)
                    .some(
                      comment => comment.loc.start.line === node.loc.end.line,
                    ))),
          )
        ) {
          context.report({
            node: issue,
            messageId: rest.length ? 'merge' : 'duplicate',
          })
          continue
        }

        if (first.range[0] >= end) {
          reportBatch()
        }
        target ??= issue
        end = Math.max(end, declarations.at(-1)!.range[1])
        edits.push({
          range: [
            first.specifiers[0]!.range[0],
            first.specifiers.at(-1)!.range[1],
          ],
          text: Array.from(unique.values(), item =>
            sourceCode.getText(item),
          ).join(', '),
        })
        for (const node of rest) {
          const previous = sourceCode.getTokenBefore(node, {
            includeComments: true,
          })!
          const next = sourceCode.getTokenAfter(node, { includeComments: true })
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
            following && /^[([+\-/<`]/u.test(following.value)
          edits.push({
            range: [start, node.range[1]],
            text: needsSeparator ? ';' : '',
          })
        }
      }
      reportBatch()
    }

    return {
      Program: node => checkExports(node.body),
      TSModuleBlock: node => checkExports(node.body),
    }
  },
})
