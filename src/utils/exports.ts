import type { ESTree, SourceCode } from '@oxlint/plugins'

/**
 * Checks direct exports and separate exports of the same local binding.
 *
 * @param sourceCode - Source file providing resolved references
 * @param node - Type alias or variable declarator introducing the binding
 * @returns Whether the binding is exported, including under another name
 */
export function isExported(
  sourceCode: SourceCode,
  node: ESTree.TSTypeAliasDeclaration | ESTree.VariableDeclarator,
) {
  const declaration = node.type === 'VariableDeclarator' ? node.parent : node
  return (
    declaration.parent?.type === 'ExportNamedDeclaration' ||
    sourceCode
      .getDeclaredVariables(node)
      .some(variable =>
        variable.references.some(
          ({ identifier }) =>
            identifier.parent.type === 'ExportSpecifier' ||
            identifier.parent.type === 'ExportDefaultDeclaration' ||
            identifier.parent.type === 'TSExportAssignment',
        ),
      )
  )
}
