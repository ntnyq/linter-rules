import type { Comment, Token } from '@oxlint/plugins'
import type { NodeOfType } from 'oxlint-plugin-kit'

/**
 * Function expressions and arrows that can occur as property values or callees.
 */
export type InlineFunction = NodeOfType<
  'ArrowFunctionExpression' | 'FunctionExpression'
>

/**
 * Function implementations that start their own code path.
 */
export type FunctionNode = InlineFunction | NodeOfType<'FunctionDeclaration'>

/**
 * A boundary in the token stream when comments are included.
 */
export type TokenOrComment = Token | Comment
