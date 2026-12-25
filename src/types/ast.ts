import type { Comment, Token } from '@oxlint/plugins'
import type { NodeOfType } from 'oxlint-plugin-kit'

/**
 * Function expressions and arrows that can occur as property values or callees.
 */
export type InlineFunction = NodeOfType<
  'ArrowFunctionExpression' | 'FunctionExpression'
>

/**
 * Function implementations that start their own code path. Type signatures and
 * ambient declarations have no body to analyze.
 */
export type FunctionNode = InlineFunction | NodeOfType<'FunctionDeclaration'>

/**
 * A token or comment marking one side of a gap in the source text. An
 * intervening comment divides the space between statements into two gaps.
 */
export type TokenOrComment = Token | Comment

/**
 * TypeScript nodes that wrap an expression with type-only syntax. Each layer
 * exposes its runtime operand through `expression`.
 */
export type TSExpressionWrapper = NodeOfType<
  | 'TSAsExpression'
  | 'TSSatisfiesExpression'
  | 'TSNonNullExpression'
  | 'TSTypeAssertion'
  | 'TSInstantiationExpression'
>
