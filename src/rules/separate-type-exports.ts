import { defineTypedRule } from 'oxlint-plugin-kit'
import {
  createDirectiveGuard,
  getLineEnding,
  getRuleDocsUrl,
} from '../utils/index.ts'

/**
 * Requires explicit type specifiers to use a separate export declaration.
 */
export default defineTypedRule({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('separate-type-exports'),
      recommended: false,
      description: 'require separate export type declarations',
    },
    fixable: 'code',
    schema: [],
    messages: {
      inlineType:
        'Move inline type exports to a separate export type declaration.',
    },
  },
  create(context) {
    const sourceCode = context.sourceCode
    const isProtected = createDirectiveGuard(sourceCode)
    const newline = getLineEnding(sourceCode.text)

    return {
      ExportNamedDeclaration(node) {
        if (node.exportKind === 'type') {
          return
        }
        const firstType = node.specifiers.find(
          item => item.exportKind === 'type',
        )
        if (!firstType) {
          return
        }

        context.report({
          node: firstType,
          messageId: 'inlineType',
          fix(fixer) {
            if (isProtected(node.loc.start.line, node.loc.end.line)) {
              return null
            }

            if (node.specifiers.every(item => item.exportKind === 'type')) {
              // Runtime import attributes may be invalid on an export type.
              // Check the token because an empty attribute list has no entries.
              if (node.source) {
                const next = sourceCode.getTokenAfter(node.source)
                if (
                  next &&
                  next.range[0] < node.range[1] &&
                  next.value !== ';'
                ) {
                  return null
                }
              }

              // Edit only the markers so comments and line breaks stay in place.
              return [
                fixer.insertTextAfter(sourceCode.getFirstToken(node)!, ' type'),
                ...node.specifiers.map(item => {
                  const marker = sourceCode.getFirstToken(item)!
                  const next = sourceCode.getTokenAfter(marker, {
                    includeComments: true,
                  })!
                  const end =
                    marker.loc.end.line === next.loc.start.line
                      ? next.range[0]
                      : marker.range[1]
                  return fixer.removeRange([marker.range[0], end])
                }),
              ]
            }

            if (sourceCode.getCommentsInside(node).length) {
              return null
            }

            const values: string[] = []
            const types: string[] = []
            for (const item of node.specifiers) {
              if (item.exportKind === 'type') {
                // Start at the local name to keep aliases and quoted names intact.
                types.push(
                  sourceCode.text.slice(item.local.range[0], item.range[1]),
                )
              } else {
                values.push(sourceCode.getText(item))
              }
            }

            const from = node.source
              ? ` from ${sourceCode.getText(node.source)}`
              : ''
            const semi = sourceCode.getLastToken(node)?.value === ';' ? ';' : ''
            const typeExport = `export type { ${types.join(', ')} }${from}${semi}`

            // Keep any import attributes on the runtime re-export only.
            const suffix = node.source
              ? sourceCode.text.slice(node.source.range[1], node.range[1])
              : semi
            const indent = /^\s*/u.exec(
              sourceCode.getLines()[node.loc.start.line - 1]!,
            )![0]
            const valueExport = `export { ${values.join(', ')} }${from}${suffix}`
            return fixer.replaceText(
              node,
              valueExport + newline + indent + typeExport,
            )
          },
        })
      },
    }
  },
})
