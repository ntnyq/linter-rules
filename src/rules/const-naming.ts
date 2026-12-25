import type { ESTree, Scope, Variable } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import { getCaseConverter } from 'uncase'
import { getRuleDocsUrl } from '../utils/index.ts'

const values = [
  'all',
  'literal',
  'dynamic',
  'string',
  'number',
  'boolean',
  'bigint',
  'null',
  'regexp',
  'array',
  'object',
  'function',
] as const
const formats = [
  'camelCase',
  'PascalCase',
  'snake_case',
  'CONSTANT_CASE',
] as const

type Value = (typeof values)[number]

export interface Convention {
  scope?: 'top-level' | 'nested' | 'all'
  value?: Value | readonly Value[]
  format?: (typeof formats)[number]
  prefix?: string
  suffix?: string
  pattern?: string
  ignorePattern?: string
}

export type Options = [{ conventions?: Convention[]; fix?: boolean }]

const defaults: Convention[] = [{ value: 'literal', format: 'CONSTANT_CASE' }]

/** Classify the initializer without evaluating expressions or inferring types. */
function classify(node: ESTree.Expression): Value {
  switch (node.type) {
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
    case 'TSTypeAssertion':
    case 'TSInstantiationExpression':
      return classify(node.expression)
    case 'Literal':
      if ('regex' in node) {
        return 'regexp'
      }
      if ('bigint' in node) {
        return 'bigint'
      }
      if (typeof node.value === 'number') {
        return 'number'
      }
      if (typeof node.value === 'string') {
        return 'string'
      }
      return node.value === null ? 'null' : 'boolean'
    case 'TemplateLiteral':
      return node.expressions.length ? 'dynamic' : 'string'
    case 'UnaryExpression': {
      if (node.operator === '-' || node.operator === '+') {
        const value = classify(node.argument)
        if (
          value === 'number' ||
          (value === 'bigint' && node.operator === '-')
        ) {
          return value
        }
      }
      return 'dynamic'
    }
    case 'ArrayExpression':
      return 'array'
    case 'ObjectExpression':
      return 'object'
    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
      return 'function'
    default:
      return 'dynamic'
  }
}

function compileConvention({
  scope = 'top-level',
  value = 'all',
  format,
  prefix = '',
  suffix = '',
  pattern,
  ignorePattern,
}: Convention) {
  const types = typeof value === 'string' ? [value] : value
  const required = pattern === undefined ? undefined : new RegExp(pattern, 'u')
  const ignored =
    ignorePattern === undefined ? undefined : new RegExp(ignorePattern, 'u')
  const convert = format && getCaseConverter(format)

  // A word after a camelCase prefix starts with an uppercase letter.
  const capitalizeBase = format === 'camelCase' && /[a-z0-9]$/iu.test(prefix)
  const pascal = capitalizeBase && getCaseConverter('PascalCase')

  function hasPrefix(name: string) {
    // "issue" starts with the letters "is", but has no separate "is" word.
    return (
      name.startsWith(prefix) &&
      (!capitalizeBase || !/^[a-z]/u.test(name.slice(prefix.length)))
    )
  }

  function normalize(name: string) {
    // Strip fixed affixes before conversion, then recognize converted affixes too.
    let base = name
    if (hasPrefix(base)) {
      base = base.slice(prefix.length)
    }
    if (suffix && base.endsWith(suffix)) {
      base = base.slice(0, -suffix.length)
    }
    const converted = convert ? convert(base).output : base
    const body = hasPrefix(converted)
      ? converted.slice(prefix.length)
      : converted
    const result = prefix + (pascal ? pascal(body).output : body)
    return result.endsWith(suffix) ? result : result + suffix
  }

  return {
    matches(depth: 'top-level' | 'nested', type: Value, group: Value) {
      return (
        (scope === 'all' || scope === depth) &&
        (types.includes('all') || types.includes(type) || types.includes(group))
      )
    },
    normalize,
    required,
    ignored,
  }
}

// A converter or user-supplied affix can produce an invalid binding.
const reserved = new Set(
  'arguments await break case catch class const continue debugger default delete do else enum eval export extends false finally for function if implements import in instanceof interface let new null package private protected public return static super switch this throw true try typeof var void while with yield'.split(
    ' ',
  ),
)

// TypeScript removes assertions before evaluating a direct call to eval.
function isDirectEval(identifier: ESTree.Node) {
  if (identifier.type !== 'Identifier' || identifier.name !== 'eval') {
    return false
  }
  let node: ESTree.Node = identifier
  while (
    node.parent &&
    (node.parent.type === 'TSAsExpression' ||
      node.parent.type === 'TSSatisfiesExpression' ||
      node.parent.type === 'TSTypeAssertion' ||
      node.parent.type === 'TSNonNullExpression' ||
      node.parent.type === 'TSInstantiationExpression')
  ) {
    node = node.parent
  }
  return (
    node.parent?.type === 'CallExpression' &&
    node.parent.callee === node &&
    !node.parent.optional
  )
}

/** A direct eval can access bindings in every enclosing lexical scope. */
function findEvalScopes(scopes: Scope[]) {
  const affected = new Set<Scope>()
  for (const scope of scopes) {
    if (scope.references.some(ref => isDirectEval(ref.identifier))) {
      let current: Scope | null = scope
      while (current && !affected.has(current)) {
        affected.add(current)
        current = current.upper
      }
    }
  }
  return affected
}

function hasDeclarationConflict(scope: Scope, target: string) {
  if (
    scope.set.has(target) ||
    (scope.upper?.type === 'catch' && scope.upper.set.has(target))
  ) {
    return true
  }
  // A var declared inside this block is recorded in its enclosing function.
  const [start, end] = scope.block.range
  return scope.variableScope.set
    .get(target)
    ?.defs.some(
      ({ name, parent }) =>
        parent?.type === 'VariableDeclaration' &&
        parent.kind === 'var' &&
        start <= name.range[0] &&
        name.range[1] <= end,
    )
}

/**
 * Reserve the binding and every intervening scope before issuing a fix.
 * Two non-overlapping edits in the same pass can otherwise capture a reference.
 */
function reserveRename(
  variable: Variable,
  target: string,
  planned: Map<Scope, Set<string>>,
) {
  const { scope } = variable
  if (
    variable.defs.length !== 1 ||
    reserved.has(target) ||
    !/^[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u.test(target) ||
    hasDeclarationConflict(scope, target) ||
    planned.get(scope)?.has(target) ||
    scope.through.some(ref => ref.identifier.name === target)
  ) {
    return false
  }
  const affected = new Set([scope])
  for (const reference of variable.references) {
    const { from, identifier } = reference
    if (
      (reference.isWrite() && !reference.init) ||
      identifier.type !== 'Identifier' ||
      identifier.parent.type === 'ExportSpecifier'
    ) {
      return false
    }
    let current: Scope | null = from
    while (current && !affected.has(current)) {
      if (
        current.type === 'with' ||
        current.set.has(target) ||
        planned.get(current)?.has(target)
      ) {
        return false
      }
      affected.add(current)
      current = current.upper
    }
    if (!current) {
      return false
    }
  }
  for (const item of affected) {
    const targets = planned.get(item) ?? new Set<string>()
    targets.add(target)
    planned.set(item, targets)
  }
  return true
}

export default defineTypedRule<Options>()({
  meta: {
    type: 'suggestion',
    docs: {
      url: getRuleDocsUrl('const-naming'),
      recommended: false,
      description: 'enforce const naming conventions by scope and initializer',
    },
    fixable: 'code',
    schema: [
      {
        type: 'object',
        properties: {
          fix: { type: 'boolean' },
          conventions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                scope: { enum: ['top-level', 'nested', 'all'] },
                value: {
                  anyOf: [
                    { enum: [...values] },
                    {
                      type: 'array',
                      items: { enum: [...values] },
                      minItems: 1,
                      uniqueItems: true,
                    },
                  ],
                },
                format: { enum: [...formats] },
                prefix: { type: 'string', minLength: 1 },
                suffix: { type: 'string', minLength: 1 },
                pattern: { type: 'string' },
                ignorePattern: { type: 'string' },
              },
              anyOf: [
                { required: ['format'] },
                { required: ['prefix'] },
                { required: ['suffix'] },
                { required: ['pattern'] },
              ],
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
    messages: {
      unexpectedName:
        "Expected constant '{{name}}' to be named '{{expected}}'.",
      patternMismatch: "Constant '{{name}}' must match /{{pattern}}/u.",
    },
  },
  create(context) {
    const { sourceCode } = context
    const { conventions = defaults, fix = true } = context.options[0] ?? {}
    // Ambient constants may have literal initializers but no runtime binding.
    if (!conventions.length || /\.d\.[cm]?ts$/iu.test(context.filename)) {
      return {}
    }
    const rules = conventions.map(compileConvention)
    let ambientDepth = 0
    const planned = new Map<Scope, Set<string>>()
    let evalScopes: Set<Scope> | undefined
    // Vue template references can be absent from the script scope manager.
    const canFix =
      fix &&
      !/\.vue$/iu.test(context.filename) &&
      !sourceCode.parserServices['getDocumentFragment']

    return {
      TSModuleDeclaration(node) {
        if (node.declare) {
          ambientDepth++
        }
      },
      'TSModuleDeclaration:exit'(node) {
        if (node.declare) {
          ambientDepth--
        }
      },
      VariableDeclarator(node) {
        if (
          node.parent.type !== 'VariableDeclaration' ||
          node.parent.kind !== 'const' ||
          node.parent.declare ||
          ambientDepth > 0 ||
          node.id.type !== 'Identifier' ||
          !node.init
        ) {
          return
        }
        const { name } = node.id
        const scope = sourceCode.getScope(node)
        const depth = scope.block.type === 'Program' ? 'top-level' : 'nested'
        const type = classify(node.init)
        const group = ['array', 'object', 'function', 'dynamic'].includes(type)
          ? 'dynamic'
          : 'literal'
        const rule = rules.find(item => item.matches(depth, type, group))
        if (!rule || rule.ignored?.test(name)) {
          return
        }
        const expected = rule.normalize(name)
        const token = sourceCode.getFirstToken(node.id)
        if (
          rule.required &&
          !rule.required.test(name) &&
          !rule.required.test(expected)
        ) {
          context.report({
            node: token ?? node.id,
            messageId: 'patternMismatch',
            data: { name, pattern: rule.required.source },
          })
          return
        }
        if (name === expected) {
          return
        }
        context.report({
          node: token ?? node.id,
          messageId: 'unexpectedName',
          data: { name, expected },
          fix(fixer) {
            if (
              !canFix ||
              (rule.required && !rule.required.test(expected)) ||
              !token ||
              node.parent.parent?.type === 'ExportNamedDeclaration' ||
              rule.normalize(expected) !== expected ||
              !sourceCode.scopeManager
            ) {
              return null
            }
            evalScopes ??= findEvalScopes(sourceCode.scopeManager.scopes)
            const variable = scope.set.get(name)
            if (
              !variable ||
              evalScopes.has(scope) ||
              !reserveRename(variable, expected, planned)
            ) {
              return null
            }
            const edits = [fixer.replaceText(token, expected)]
            for (const { identifier } of variable.references) {
              if (identifier.range[0] === token.range[0]) {
                continue
              }
              const { parent } = identifier
              const shorthand = parent.type === 'Property' && parent.shorthand
              // A colon after a bare __proto__ sets the object's prototype.
              const key = name === '__proto__' ? "['__proto__']" : name
              edits.push(
                fixer.replaceText(
                  identifier,
                  shorthand ? key + ': ' + expected : expected,
                ),
              )
            }
            return edits
          },
        })
      },
    }
  },
})
