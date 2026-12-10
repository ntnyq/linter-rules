import type { ESTree, RuleOptionsSchema, Token } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import {
  createDirectiveGuard,
  getLineBreaksBetween,
  getLineEnding,
  getRuleDocsUrl,
} from '../utils/index.ts'

/**
 * Constructs whose braces enclose properties, named specifiers or members.
 */
type BracedNode =
  | ESTree.ObjectExpression
  | ESTree.ObjectPattern
  | ESTree.ImportDeclaration
  | ESTree.ExportNamedDeclaration
  | ESTree.TSTypeLiteral
  | ESTree.TSInterfaceBody
  | ESTree.TSEnumBody

/**
 * Conditions for placing line breaks inside a pair of braces.
 */
type Conditions = {
  /**
   * Member count that triggers both breaks. Zero includes empty objects.
   *
   * @default Infinity
   */
  minProperties?: number
  /**
   * Require both breaks when members or their comments span multiple lines.
   *
   * @default false
   */
  multiline?: boolean
  /**
   * Allow breaks on both sides or neither when no other condition applies.
   * This defaults to true only when the entire setting is omitted.
   *
   * @default false
   */
  consistent?: boolean
}

/**
 * A fixed brace layout or conditions evaluated for each occurrence.
 */
type Setting = 'always' | 'never' | Conditions

/**
 * Validates a single layout choice or a nonempty set of conditions.
 */
const settingSchema = {
  oneOf: [
    { enum: ['always', 'never'] },
    {
      type: 'object',
      properties: {
        minProperties: { type: 'integer', minimum: 0 },
        multiline: { type: 'boolean' },
        consistent: { type: 'boolean' },
      },
      minProperties: 1,
      additionalProperties: false,
    },
  ],
} satisfies RuleOptionsSchema

/**
 * Configuration keys for constructs that can override the default layout.
 * `ExportDeclaration` applies to named export specifiers.
 */
const nodeSchemas = {
  ObjectExpression: settingSchema,
  ObjectPattern: settingSchema,
  ImportDeclaration: settingSchema,
  ExportDeclaration: settingSchema,
  TSTypeLiteral: settingSchema,
  TSInterfaceBody: settingSchema,
  TSEnumBody: settingSchema,
}

/**
 * Per-construct settings. Omitted constructs keep `{ consistent: true }`.
 */
type NodeSettings = Partial<Record<keyof typeof nodeSchemas, Setting>>

/**
 * One setting for all constructs or individual settings by construct.
 *
 * @default []
 */
export type Options = [(Setting | NodeSettings)?]

/**
 * Distinguishes per-construct settings from shared conditions.
 *
 * @param options - The supplied rule setting
 * @returns Whether any key names a configurable construct
 */
function isNodeSettings(
  options: Setting | NodeSettings,
): options is NodeSettings {
  return (
    typeof options === 'object' &&
    Object.keys(options).some(key => Object.hasOwn(nodeSchemas, key))
  )
}

/**
 * Maps `always` to a zero threshold and `never` to an empty condition set.
 *
 * @param setting - The shared setting or an individual construct's override
 * @returns The specified conditions or `{ consistent: true }` when omitted
 */
function normalize(setting: Setting = { consistent: true }): Conditions {
  if (setting === 'always') {
    return { minProperties: 0 }
  }
  return setting === 'never' ? {} : setting
}

/**
 * Selects a shared setting or looks up overrides by construct.
 *
 * @param options - The optional shared or per-construct setting
 * @returns A lookup for the conditions that apply to each configuration key
 */
function resolveSettings(options: Options[0]) {
  if (options && isNodeSettings(options)) {
    return (key: keyof NodeSettings) => normalize(options[key])
  }
  const setting = normalize(options)
  return () => setting
}

/**
 * Enforces line breaks immediately inside braces for each configured construct.
 */
export default defineTypedRule<Options>()({
  meta: {
    type: 'layout',
    docs: {
      url: getRuleDocsUrl('object-curly-newline'),
      recommended: false,
      description: 'enforce line breaks inside object braces',
    },
    fixable: 'whitespace',
    schema: [
      {
        oneOf: [
          settingSchema,
          {
            type: 'object',
            properties: nodeSchemas,
            minProperties: 1,
            additionalProperties: false,
          },
        ],
      },
    ],
    defaultOptions: [],
    messages: {
      expectedLinebreakAfterOpeningBrace:
        'Expected a line break after this opening brace.',
      expectedLinebreakBeforeClosingBrace:
        'Expected a line break before this closing brace.',
      unexpectedLinebreakAfterOpeningBrace:
        'Unexpected line break after this opening brace.',
      unexpectedLinebreakBeforeClosingBrace:
        'Unexpected line break before this closing brace.',
    },
  },
  /**
   * Checks each brace independently so a comment can prevent one side's fix.
   *
   * @param context - The current file and rule options supplied by the linter
   * @returns Visitors for the supported JavaScript and TypeScript constructs
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['object-curly-newline']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // With 'always', both braces in `const o = { a }` are reported.
   * ```
   */
  create(context) {
    const { sourceCode } = context
    const isProtected = createDirectiveGuard(sourceCode)
    const getSetting = resolveSettings(context.options[0])
    const newline = getLineEnding(sourceCode.text)

    /**
     * Locates the closing brace of the member list being checked.
     *
     * @param node - The construct containing the list
     * @param open - The opening brace of that list
     * @returns The matching brace before any attributes or type annotation
     */
    function getClosingBrace(node: BracedNode, open: Token) {
      // Import attributes and type annotations can have their own braces.
      if (
        node.type === 'ImportDeclaration' ||
        node.type === 'ExportNamedDeclaration'
      ) {
        return sourceCode.getTokenAfter(open, token => token.value === '}')!
      }
      if (node.type === 'ObjectPattern' && node.typeAnnotation) {
        return sourceCode.getTokenBefore(
          node.typeAnnotation,
          token => token.value === '}',
        )!
      }
      return sourceCode.getLastToken(node, token => token.value === '}')!
    }

    /**
     * Reports missing or unexpected line breaks at the affected braces.
     *
     * @param node - The construct whose braces to inspect
     * @param count - Number of members inside the braces, excluding comments
     */
    function check(node: BracedNode, count: number) {
      const key =
        node.type === 'ExportNamedDeclaration' ? 'ExportDeclaration' : node.type
      const {
        minProperties = Infinity,
        multiline = false,
        consistent = false,
      } = getSetting(key)
      const open = sourceCode.getFirstToken(node, token => token.value === '{')!
      const close = getClosingBrace(node, open)
      const first = sourceCode.getTokenAfter(open)!
      const last = sourceCode.getTokenBefore(close)!
      const hasOpeningBreak = getLineBreaksBetween(open, first) !== 0
      const hasClosingBreak = getLineBreaksBetween(last, close) !== 0

      // Comments contribute to the span, but a trailing line comment on the
      // opening brace still allows the first property to start on the next line.
      const start = sourceCode.getTokenAfter(open, { includeComments: true })!
      const end = sourceCode.getTokenBefore(close, { includeComments: true })!
      const needsBreaks =
        count >= minProperties ||
        (multiline && count > 0 && start.loc.start.line !== end.loc.end.line)

      if (!needsBreaks && consistent && hasOpeningBreak === hasClosingBreak) {
        return
      }

      if (hasOpeningBreak !== needsBreaks) {
        context.report({
          node,
          loc: open.loc,
          messageId: needsBreaks
            ? 'expectedLinebreakAfterOpeningBrace'
            : 'unexpectedLinebreakAfterOpeningBrace',
          fix(fixer) {
            if (
              start.range[0] !== first.range[0] ||
              isProtected(open.loc.end.line, first.loc.start.line)
            ) {
              return null
            }
            return fixer.replaceTextRange(
              [open.range[1], first.range[0]],
              needsBreaks ? newline : '',
            )
          },
        })
      }
      if (hasClosingBreak !== needsBreaks) {
        context.report({
          node,
          loc: close.loc,
          messageId: needsBreaks
            ? 'expectedLinebreakBeforeClosingBrace'
            : 'unexpectedLinebreakBeforeClosingBrace',
          fix(fixer) {
            if (
              end.range[1] !== last.range[1] ||
              isProtected(last.loc.end.line, close.loc.start.line)
            ) {
              return null
            }
            return fixer.replaceTextRange(
              [last.range[1], close.range[0]],
              needsBreaks ? newline : '',
            )
          },
        })
      }
    }

    return {
      ObjectExpression(node) {
        check(node, node.properties.length)
      },
      ObjectPattern(node) {
        check(node, node.properties.length)
      },
      ImportDeclaration(node) {
        const named = node.specifiers.filter(
          specifier => specifier.type === 'ImportSpecifier',
        )
        if (named.length) {
          check(node, named.length)
        }
      },
      ExportNamedDeclaration(node) {
        if (node.specifiers.length) {
          check(node, node.specifiers.length)
        }
      },
      TSTypeLiteral(node) {
        check(node, node.members.length)
      },
      TSInterfaceBody(node) {
        check(node, node.body.length)
      },
      TSEnumBody(node) {
        check(node, node.members.length)
      },
    }
  },
})
