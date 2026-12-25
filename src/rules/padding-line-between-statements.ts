import type { ESTree, SourceCode } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import {
  RE_FULL_WHITESPACE,
  RE_LINE_TERMINATOR_GLOBAL,
} from '../constants/index.ts'
import type { TokenOrComment } from '../types/index.ts'
import {
  createDirectiveGuard,
  getLineBreaksBetween,
  getLineEnding,
  getRuleDocsUrl,
  isInlineFunction,
} from '../utils/index.ts'

/**
 * Selectors accepted by the schema for either side of a statement pair.
 */
const STATEMENT_TYPES = [
  '*',
  'block',
  'block-like',
  'break',
  'case',
  'cjs-export',
  'cjs-import',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'directive',
  'do',
  'empty',
  'export',
  'expression',
  'for',
  'function',
  'if',
  'iife',
  'import',
  'let',
  'multiline-block-like',
  'multiline-const',
  'multiline-expression',
  'multiline-let',
  'multiline-var',
  'return',
  'singleline-const',
  'singleline-let',
  'singleline-var',
  'switch',
  'throw',
  'try',
  'var',
  'while',
  'with',
] as const

/**
 * A statement category or the wildcard `*`, which matches any statement.
 */
export type StatementType = (typeof STATEMENT_TYPES)[number]

type StatementScope = 'top-level' | 'nested'

/**
 * A blank line requirement for two adjacent statements in the same list.
 */
export type PaddingConfig = {
  /**
   * Require at least one blank line, forbid blank lines or allow either layout.
   */
  blankLine: 'always' | 'never' | 'any'
  /**
   * Selectors for the preceding statement. Any one match is sufficient.
   */
  prev: StatementType | StatementType[]
  /**
   * Selectors for the following statement. Any one match is sufficient.
   */
  next: StatementType | StatementType[]
  /**
   * Restrict this pattern to the program body or to nested statement lists.
   *
   * @default 'all'
   */
  scope?: 'all' | StatementScope
}

/**
 * Ordered patterns. The last match wins, and unmatched pairs are left alone.
 *
 * @default []
 */
export type Options = PaddingConfig[]

/**
 * The two boundaries of a whitespace span containing at least one blank line.
 */
type PaddingGap = [TokenOrComment, TokenOrComment]

/**
 * Identifies directives such as `'use strict'` in a directive prologue.
 *
 * @param node - The statement being classified
 * @returns Whether the parser marked the expression as a directive
 */
function isDirective(node: ESTree.Node): boolean {
  return (
    node.type === 'ExpressionStatement' &&
    'directive' in node &&
    typeof node.directive === 'string'
  )
}

/**
 * Recognizes immediately invoked functions through unary and chain expressions.
 *
 * @param node - The statement being classified
 * @returns Whether the call directly invokes a function or arrow expression
 */
function isIIFE(node: ESTree.Node): boolean {
  if (node.type !== 'ExpressionStatement') {
    return false
  }

  let expression = node.expression

  if (expression.type === 'ChainExpression') {
    expression = expression.expression
  }

  if (expression.type === 'UnaryExpression') {
    expression = expression.argument
  }

  if (expression.type === 'ChainExpression') {
    expression = expression.expression
  }

  return (
    expression.type === 'CallExpression' && isInlineFunction(expression.callee)
  )
}

/**
 * Matches block endings, block-bodied `do` loops and immediately invoked
 * functions. Object literal braces alone do not qualify.
 *
 * @param node - The statement being classified
 * @param sourceCode - Token access for the current file
 * @param blockEnds - End offsets of visited blocks and switch statements
 * @returns Whether the statement matches the `block-like` selector
 */
function isBlockLike(
  node: ESTree.Node,
  sourceCode: SourceCode,
  blockEnds: ReadonlySet<number>,
): boolean {
  if (
    (node.type === 'DoWhileStatement' && node.body.type === 'BlockStatement') ||
    isIIFE(node)
  ) {
    return true
  }

  const lastToken = sourceCode.getLastToken(node, token => token.value !== ';')
  return lastToken?.value === '}' && blockEnds.has(lastToken.range[1])
}

/**
 * Measures a statement without a leading semicolon on the next expression.
 *
 * @param node - The statement being classified
 * @param sourceCode - Token access for the current file
 * @returns Whether the statement spans more than one source line
 */
function isMultiline(node: ESTree.Node, sourceCode: SourceCode): boolean {
  const last = getLastStatementToken(node, sourceCode)
  return node.loc.start.line !== (last ?? node).loc.end.line
}

/**
 * Matches the statement beneath any labels against one or more selectors.
 *
 * @param node - One side of an adjacent statement pair
 * @param selector - The corresponding `prev` or `next` selectors
 * @param sourceCode - Tokens and source text used to identify statement forms
 * @param blockEnds - End offsets of visited blocks and switch statements
 * @returns Whether any supplied selector matches the statement
 */
function matchesStatement(
  node: ESTree.Node,
  selector: StatementType | readonly StatementType[],
  sourceCode: SourceCode,
  blockEnds: ReadonlySet<number>,
): boolean {
  if (node.type === 'LabeledStatement') {
    return matchesStatement(node.body, selector, sourceCode, blockEnds)
  }

  if (typeof selector !== 'string') {
    return selector.some(type =>
      matchesStatement(node, type, sourceCode, blockEnds),
    )
  }

  switch (selector) {
    case '*':
      return true
    case 'block':
      return node.type === 'BlockStatement'
    case 'empty':
      return node.type === 'EmptyStatement'
    case 'function':
      return node.type === 'FunctionDeclaration'
    case 'block-like':
      return isBlockLike(node, sourceCode, blockEnds)
    case 'multiline-block-like':
      return (
        isMultiline(node, sourceCode) &&
        isBlockLike(node, sourceCode, blockEnds)
      )
    case 'directive':
      return isDirective(node)
    case 'expression':
    case 'multiline-expression':
      return (
        node.type === 'ExpressionStatement' &&
        !isDirective(node) &&
        (selector === 'expression' || isMultiline(node, sourceCode))
      )
    case 'iife':
      return isIIFE(node)
    case 'cjs-export':
      return (
        node.type === 'ExpressionStatement' &&
        node.expression.type === 'AssignmentExpression' &&
        /^(?:module\s*\.\s*)?exports(?:\s*\.|\s*\[|$)/u.test(
          sourceCode.getText(node.expression.left),
        )
      )
    case 'cjs-import': {
      const first =
        node.type === 'VariableDeclaration' ? node.declarations[0] : undefined

      return Boolean(
        first?.init && sourceCode.getText(first.init).startsWith('require('),
      )
    }
    case 'break':
    case 'case':
    case 'class':
    case 'const':
    case 'continue':
    case 'debugger':
    case 'default':
    case 'do':
    case 'export':
    case 'for':
    case 'if':
    case 'import':
    case 'let':
    case 'return':
    case 'switch':
    case 'throw':
    case 'try':
    case 'var':
    case 'while':
    case 'with':
    case 'multiline-const':
    case 'multiline-let':
    case 'multiline-var':
    case 'singleline-const':
    case 'singleline-let':
    case 'singleline-var': {
      const keyword = sourceCode.getFirstToken(node)?.value

      if (selector.startsWith('multiline-')) {
        return (
          keyword === selector.slice('multiline-'.length) &&
          isMultiline(node, sourceCode)
        )
      }

      if (selector.startsWith('singleline-')) {
        return (
          keyword === selector.slice('singleline-'.length) &&
          !isMultiline(node, sourceCode)
        )
      }

      return keyword === selector
    }
  }
}

/**
 * A leading ASI protection semicolon belongs to the preceding AST statement.
 * Keep it attached to the expression on its own line when changing padding.
 *
 * @param node - The statement whose end determines the start of the gap
 * @param sourceCode - Token access for the current file
 * @returns The last token to count toward the statement, or `null` if absent
 */
function getLastStatementToken(node: ESTree.Node, sourceCode: SourceCode) {
  const last = sourceCode.getLastToken(node)

  if (!last || last.value !== ';') {
    return last
  }

  const before = sourceCode.getTokenBefore(last)
  const after = sourceCode.getTokenAfter(last)

  return before &&
    after &&
    before.range[0] >= node.range[0] &&
    getLineBreaksBetween(before, last) !== 0 &&
    getLineBreaksBetween(last, after) === 0
    ? before
    : last
}

/**
 * Comments separate whitespace gaps; newlines inside comments are not padding.
 *
 * @param previous - The last token or comment before the search begins
 * @param next - The following statement, where the search stops
 * @param sourceCode - Source text and tokens, including intervening comments
 * @returns Blank line gaps, an empty array for no padding, or `null` when the
 *   statements cannot be checked together
 */
function getPaddingGaps(
  previous: TokenOrComment,
  next: ESTree.Node,
  sourceCode: SourceCode,
): PaddingGap[] | null {
  const gaps: PaddingGap[] = []
  let left = previous

  while (left.range[0] < next.range[0]) {
    const right = sourceCode.getTokenAfter(left, { includeComments: true })

    // A parser can merge separate scripts into one Program. Skip both
    // explicit delimiters and source text omitted from the token stream.
    if (
      !right ||
      (right.range[0] < next.range[0] &&
        right.type !== 'Line' &&
        right.type !== 'Block' &&
        right.value !== ';') ||
      !RE_FULL_WHITESPACE.test(
        sourceCode.text.slice(left.range[1], right.range[0]),
      )
    ) {
      return null
    }

    if (getLineBreaksBetween(left, right) > 1) {
      gaps.push([left, right])
    }

    left = right
  }

  return gaps
}

/**
 * Enforces the configured blank lines between adjacent statements.
 */
export default defineTypedRule<Options>()({
  meta: {
    type: 'layout',
    docs: {
      url: getRuleDocsUrl('padding-line-between-statements'),
      recommended: false,
      description: 'require or disallow padding lines between statements',
    },
    fixable: 'whitespace',
    schema: {
      type: 'array',
      definitions: {
        statementType: {
          anyOf: [
            { type: 'string', enum: [...STATEMENT_TYPES] },
            {
              type: 'array',
              items: { type: 'string', enum: [...STATEMENT_TYPES] },
              minItems: 1,
              uniqueItems: true,
            },
          ],
        },
      },
      items: {
        type: 'object',
        properties: {
          blankLine: { type: 'string', enum: ['always', 'never', 'any'] },
          prev: { $ref: '#/definitions/statementType' },
          next: { $ref: '#/definitions/statementType' },
          scope: { type: 'string', enum: ['all', 'top-level', 'nested'] },
        },
        required: ['blankLine', 'prev', 'next'],
        additionalProperties: false,
      },
    },
    defaultOptions: [],
    messages: {
      expectedBlankLine: 'Expected blank line before this statement.',
      unexpectedBlankLine: 'Unexpected blank line before this statement.',
    },
  },
  /**
   * Checks each statement list after its nested blocks have been visited.
   *
   * @param context - The current file and rule options supplied by the linter
   * @returns Exit listeners, or an empty object when no patterns are configured
   *
   * @example
   *
   * ```typescript
   * import { plugin } from '@ntnyq/linter-rules'
   *
   * const rule = plugin.rules['padding-line-between-statements']
   * declare const context: Parameters<typeof rule.create>[0]
   * const listeners = rule.create(context)
   * // With { blankLine: 'always', prev: '*', next: '*' }, Program:exit
   * // reports the missing blank line before bar() in `foo(); bar()`.
   * ```
   */
  create(context) {
    const { options } = context

    if (!options.length) {
      return {}
    }

    const sourceCode = context.sourceCode
    const isProtected = createDirectiveGuard(sourceCode)
    const newline = getLineEnding(sourceCode.text)

    // Check pairs on exit so every nested block is known. Oxlint 1.97's
    // getNodeByRangeIndex can throw inside a TypeScript namespace.
    const blockEnds = new Set<number>()

    /**
     * Applies the last matching pattern to each adjacent pair in source order.
     *
     * @param statements - Sibling statements or clauses from one switch
     * @param scope - Location of the statement list in the program
     */
    function verifyStatements(
      statements: ESTree.Node[],
      scope: StatementScope,
    ) {
      for (let index = 1; index < statements.length; index++) {
        const previous = statements[index - 1]
        const next = statements[index]

        if (!previous || !next) {
          continue
        }

        const config = options.findLast(
          ({ scope: target = 'all', prev, next: nextSelector }) =>
            (target === 'all' || target === scope) &&
            matchesStatement(previous, prev, sourceCode, blockEnds) &&
            matchesStatement(next, nextSelector, sourceCode, blockEnds),
        )

        if (!config || config.blankLine === 'any') {
          continue
        }

        const lastToken = getLastStatementToken(previous, sourceCode)

        if (!lastToken) {
          continue
        }

        const gaps = getPaddingGaps(lastToken, next, sourceCode)
        const shouldInsert = config.blankLine === 'always'

        if (!gaps || shouldInsert === gaps.length > 0) {
          continue
        }

        context.report({
          node: next,
          messageId: shouldInsert ? 'expectedBlankLine' : 'unexpectedBlankLine',
          fix(fixer) {
            if (!shouldInsert) {
              // Preserve comment placement when several gaps surround comments.
              if (gaps.length !== 1 || !gaps[0]) {
                return null
              }

              const [left, right] = gaps[0]
              const start = left.range[1]
              const end = right.range[0]
              const whitespace = sourceCode.text.slice(start, end)
              const linebreaks = [
                ...whitespace.matchAll(RE_LINE_TERMINATOR_GLOBAL),
              ]
              const first = linebreaks[0]
              const last = linebreaks.at(-1)

              if (!first || !last) {
                return null
              }

              const replacement =
                whitespace.slice(0, first.index + first[0].length) +
                whitespace.slice(last.index + last[0].length)

              return fixer.replaceTextRange([start, end], replacement)
            }

            let left: TokenOrComment = lastToken
            let right = sourceCode.getTokenAfter(left, {
              includeComments: true,
            })

            // Keep trailing comments on the same line as their statement.
            while (
              right &&
              right.range[0] < next.range[0] &&
              getLineBreaksBetween(left, right) === 0
            ) {
              left = right
              right = sourceCode.getTokenAfter(left, { includeComments: true })
            }

            const sameLine =
              left.loc.end.line === (right ?? next).loc.start.line
            if (sameLine && isProtected(left.loc.end.line)) {
              return null
            }

            // A blank line needs two breaks. Reuse the existing one, if any.
            return fixer.insertTextAfter(left, newline.repeat(sameLine ? 2 : 1))
          },
        })
      }
    }

    return {
      'Program:exit': node => verifyStatements(node.body, 'top-level'),
      'BlockStatement:exit'(node) {
        blockEnds.add(node.range[1])
        verifyStatements(node.body, 'nested')
      },
      'StaticBlock:exit': node => verifyStatements(node.body, 'nested'),
      'SwitchStatement:exit'(node) {
        blockEnds.add(node.range[1])
        verifyStatements(node.cases, 'nested')
      },
      'SwitchCase:exit': node => verifyStatements(node.consequent, 'nested'),
      'TSModuleBlock:exit': node => verifyStatements(node.body, 'nested'),
    }
  },
})
