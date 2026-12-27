import type { ESTree, Scope, SourceCode, Variable } from '@oxlint/plugins'
import { defineTypedRule } from 'oxlint-plugin-kit'
import { getCaseConverter } from 'uncase'
import {
  JS_RESERVED_BINDING_NAMES,
  RE_JS_IDENTIFIER,
} from '../constants/index.ts'
import { getRuleDocsUrl, isTSExpressionWrapper } from '../utils/index.ts'

/**
 * Initializer categories, including the wildcard and the two groups
 * `literal` and `dynamic`.
 */
const VALUE_TYPES = [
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
  'call',
  'new',
  'regexp-constructor',
] as const

/**
 * Case conversions supported by the rule schema.
 */
const NAMING_FORMATS = [
  'camelCase',
  'PascalCase',
  'snake_case',
  'CONSTANT_CASE',
] as const

/**
 * Case applied to the base name before adding fixed affixes.
 */
type Format = (typeof NAMING_FORMATS)[number]

/**
 * A selector for the initializer of a constant.
 */
type Value = (typeof VALUE_TYPES)[number]

/**
 * Naming requirements for declarations matching all supplied selectors.
 * Specify at least one of `format`, `prefix`, `suffix` or `pattern`.
 */
export interface Convention {
  /**
   * Lexical scope where the constant is declared.
   *
   * @default 'top-level'
   */
  scope?: 'top-level' | 'nested' | 'all'
  /**
   * Match any listed initializer category.
   *
   * @default 'all'
   */
  value?: Value | readonly Value[]
  /**
   * Require static or runtime inputs. Unknown inputs match neither.
   */
  static?: boolean
  /**
   * Match the presence or absence of detected writes to the value.
   */
  mutated?: boolean
  /**
   * Unicode regular expression tested against string content.
   */
  valuePattern?: string
  /**
   * Case convention for the base name. Omit to preserve its case.
   */
  format?: Format
  /**
   * Fixed text required at the start of the name.
   *
   * @default ''
   */
  prefix?: string
  /**
   * Fixed text required at the end of the name.
   *
   * @default ''
   */
  suffix?: string
  /**
   * Unicode regular expression tested against the name including affixes.
   * A proposed rename must also match before the rule can apply it.
   */
  pattern?: string
  /**
   * Unicode regular expression that exempts matching names without trying
   * later conventions.
   */
  ignorePattern?: string
}

/**
 * Custom conventions replace the default check for top-level literals.
 * The first matching convention wins. An empty list disables the rule.
 * Set `fix` to `false` to report violations without renaming bindings.
 *
 * @default [{ conventions: DEFAULT_CONVENTIONS, fix: true }]
 */
export type Options = [
  { conventions?: Convention[]; fix?: boolean; analysis?: Analysis },
]

/**
 * Require CONSTANT_CASE for top-level literals when conventions are omitted.
 */
const DEFAULT_CONVENTIONS: Convention[] = [
  { value: 'literal', format: 'CONSTANT_CASE' },
]

/**
 * Optional hints for identifiers without a local initializer and custom APIs.
 */
interface Analysis {
  /**
   * Classification of imports and unresolved names after constantPattern.
   * @default 'unknown'
   */
  unresolved?: 'unknown' | 'dynamic'
  /**
   * Treat matching imports and unresolved names as static inputs.
   */
  constantPattern?: string
  /**
   * Additional method names treated as writes to the receiver.
   * @default []
   */
  additionalMutators?: readonly string[]
}

/**
 * Methods that modify arrays, maps or sets in place.
 */
const MUTATORS = [
  'add',
  'clear',
  'copyWithin',
  'delete',
  'fill',
  'pop',
  'push',
  'reverse',
  'set',
  'shift',
  'sort',
  'splice',
  'unshift',
]

/**
 * Remove type-only syntax before inspecting a receiver or callee.
 * @param node - Possibly wrapped expression
 * @returns The underlying runtime node
 */
function unwrap(node: ESTree.Node): ESTree.Node {
  while (isTSExpressionWrapper(node)) {
    node = node.expression
  }
  return node
}

/**
 * Read a method name without evaluating a computed key.
 * @param node - Member access
 * @returns The known property name, if available
 */
function memberName(node: ESTree.MemberExpression) {
  if (!node.computed) {
    return node.property.name
  }
  const key = unwrap(node.property)
  if (key.type === 'Literal' && typeof key.value === 'string') {
    return key.value
  }
  if (key.type === 'TemplateLiteral' && !key.expressions.length) {
    return key.quasis[0]?.value.cooked
  }
  return undefined
}

/**
 * Follow only the receiver side of a member chain, including optional calls.
 * @param node - Reference to the binding
 * @param mutators - Methods known to change their receiver
 * @param regexp - Ignore writes to a regular expression's matching cursor
 * @returns Whether the reference writes to the value
 */
function writesValue(
  node: ESTree.Node,
  mutators: Set<string>,
  regexp: boolean,
) {
  let member: ESTree.MemberExpression | undefined
  while (node.parent) {
    const parent = node.parent
    if (parent.type === 'MemberExpression' && parent.object === node) {
      member = parent
    } else if (
      !isTSExpressionWrapper(parent) &&
      parent.type !== 'ChainExpression'
    ) {
      if (!member) {
        return false
      }
      const key = memberName(member)
      if (parent.type === 'CallExpression') {
        return parent.callee === node && key != null && mutators.has(key)
      }
      return (
        !(regexp && key === 'lastIndex') &&
        ((parent.type === 'AssignmentExpression' && parent.left === node) ||
          parent.type === 'UpdateExpression' ||
          (parent.type === 'UnaryExpression' && parent.operator === 'delete'))
      )
    }
    node = parent
  }
  return false
}

/**
 * A missing fixed flag denotes an unresolved input or a cycle.
 * Keep known text separate from partial fragments to avoid matching across gaps.
 */
interface Result {
  /**
   * Whether all inputs are static, when known.
   */
  fixed?: boolean
  /**
   * Exact primitive available for interpolation or concatenation.
   */
  value?: string | number | boolean | bigint | null
  /**
   * Known portions of a string with unresolved substitutions.
   */
  fragments?: string[]
  /**
   * Primitive array elements available for a bounded join.
   */
  elements?: string[]
}

/**
 * Bound text expansion for repeated strings and chains of doubled constants.
 */
const MAX_TEXT_LENGTH = 65536

/**
 * Combine dependencies, giving a known runtime input priority over unknowns.
 * @param inputs - Operands, properties or arguments
 * @returns Classification without an inferred value
 */
function combine(inputs: Result[]): Result {
  if (inputs.some(input => input.fixed === false)) {
    return { fixed: false }
  }
  return inputs.every(input => input.fixed) ? { fixed: true } : {}
}

/**
 * Assemble exact text when possible and retain independent known parts otherwise.
 * @param parts - Template components or string operands
 * @returns Classification and bounded string content
 */
function concatenate(parts: Result[]): Result {
  const result = combine(parts)
  const fragments: string[] = []
  let length = 0
  for (const part of parts) {
    const chunks =
      part.value === undefined ? (part.fragments ?? []) : [String(part.value)]
    for (const chunk of chunks) {
      length += chunk.length
      if (length > MAX_TEXT_LENGTH) {
        return result
      }
      if (chunk) {
        fragments.push(chunk)
      }
    }
  }
  return parts.every(part => part.value !== undefined)
    ? { ...result, value: fragments.join('') }
    : { ...result, fragments }
}

/**
 * Resolve lexical bindings and cache their analysis for one file.
 * @param sourceCode - Scope lookup supplied by the linter
 * @param trackText - Collect string content only for valuePattern selectors
 * @param options - External name and mutation hints
 * @returns Independent expression, constructor and write checks
 */
function createAnalysis(
  sourceCode: SourceCode,
  trackText: boolean,
  options: Analysis = {},
) {
  const constants =
    options.constantPattern === undefined
      ? undefined
      : new RegExp(options.constantPattern, 'u')
  const mutators = new Set([...MUTATORS, ...(options.additionalMutators ?? [])])
  const cache = new Map<Variable, Result>()
  const mutations = new Map<Variable, boolean>()

  function resolve(node: Extract<ESTree.Node, { type: 'Identifier' }>) {
    let scope: Scope | null = sourceCode.getScope(node)
    while (scope) {
      const variable = scope.set.get(node.name)
      if (variable) {
        return variable
      }
      scope = scope.upper
    }
    return undefined
  }

  function builtin(node: ESTree.Node, name: string) {
    return (
      node.type === 'Identifier' &&
      node.name === name &&
      !resolve(node)?.defs.length
    )
  }

  function isRegExp(node: ESTree.Node) {
    node = unwrap(node)
    return (
      (node.type === 'CallExpression' || node.type === 'NewExpression') &&
      builtin(unwrap(node.callee), 'RegExp')
    )
  }

  function mutated(variable: Variable, init: ESTree.Node) {
    let changed = mutations.get(variable)
    if (changed === undefined) {
      const node = unwrap(init)
      const regexp =
        (node.type === 'Literal' && 'regex' in node) || isRegExp(node)
      changed = variable.references.some(ref =>
        writesValue(ref.identifier, mutators, regexp),
      )
      mutations.set(variable, changed)
    }
    return changed
  }

  function identifier(
    node: Extract<ESTree.Node, { type: 'Identifier' }>,
  ): Result {
    const variable = resolve(node)
    const definition = variable?.defs[0]
    if (!variable || !definition || definition.type === 'ImportBinding') {
      if (
        (!definition && node.name === 'undefined') ||
        constants?.test(node.name)
      ) {
        return { fixed: true }
      }
      return options.unresolved === 'dynamic' ? { fixed: false } : {}
    }
    const declaration = definition.node
    if (
      declaration.type !== 'VariableDeclarator' ||
      definition.parent?.type !== 'VariableDeclaration' ||
      definition.parent.kind !== 'const' ||
      declaration.id.type !== 'Identifier' ||
      !declaration.init
    ) {
      return { fixed: false }
    }
    const cached = cache.get(variable)
    if (cached) {
      return cached
    }
    // A recursive reference sees an unknown value until analysis completes.
    cache.set(variable, {})
    const result = mutated(variable, declaration.init)
      ? { fixed: false }
      : evaluate(declaration.init)
    cache.set(variable, result)
    return result
  }

  function call(node: ESTree.CallExpression | ESTree.NewExpression): Result {
    const callee = unwrap(node.callee)
    if (isRegExp(node)) {
      return combine(node.arguments.map(evaluate))
    }
    if (node.type === 'CallExpression' && callee.type === 'MemberExpression') {
      const method = memberName(callee)
      const receiver = unwrap(callee.object)
      if (method === 'freeze' && builtin(receiver, 'Object')) {
        return combine(node.arguments.map(evaluate))
      }
      if (method === 'join' || method === 'repeat') {
        const base = evaluate(receiver)
        const args = node.arguments.map(evaluate)
        const result = combine([base, ...args])
        if (!trackText) {
          return result
        }
        const argument = args[0]?.value
        if (
          method === 'join' &&
          base.elements &&
          (!args.length || argument !== undefined)
        ) {
          const separator = args.length ? String(argument) : ','
          const size = base.elements.reduce((sum, item) => sum + item.length, 0)
          if (
            size + separator.length * (base.elements.length - 1) <=
            MAX_TEXT_LENGTH
          ) {
            result.value = base.elements.join(separator)
          }
        }
        const count = argument
        if (
          method === 'repeat' &&
          typeof base.value === 'string' &&
          typeof count === 'number' &&
          Number.isSafeInteger(count) &&
          count >= 0 &&
          count <= MAX_TEXT_LENGTH &&
          base.value.length * count <= MAX_TEXT_LENGTH
        ) {
          result.value = base.value.repeat(count)
        }
        return result
      }
    }
    return { fixed: false }
  }

  // Stop after 256 nested expressions to bound stack use on forward references.
  let depth = 0
  function evaluate(expression: ESTree.Node): Result {
    if (depth >= 256) {
      return {}
    }
    depth++
    const result = evaluateNode(expression)
    depth--
    return result
  }

  function evaluateNode(expression: ESTree.Node): Result {
    const node = unwrap(expression)
    switch (node.type) {
      case 'Literal':
        return !trackText || 'regex' in node
          ? { fixed: true }
          : { fixed: true, value: node.value }
      case 'Identifier':
        return identifier(node)
      case 'SpreadElement':
        return evaluate(node.argument)
      case 'UnaryExpression': {
        const input = evaluate(node.argument)
        if (
          typeof input.value === 'number' &&
          (node.operator === '-' || node.operator === '+')
        ) {
          return {
            fixed: true,
            value: node.operator === '-' ? -input.value : input.value,
          }
        }
        return combine([input])
      }
      case 'BinaryExpression':
      case 'LogicalExpression': {
        const left = evaluate(node.left)
        const right = evaluate(node.right)
        if (typeof left.value === 'number' && typeof right.value === 'number') {
          const a = left.value
          const b = right.value
          switch (node.operator) {
            case '+':
              return { fixed: true, value: a + b }
            case '-':
              return { fixed: true, value: a - b }
            case '*':
              return { fixed: true, value: a * b }
            case '/':
              return { fixed: true, value: a / b }
            case '%':
              return { fixed: true, value: a % b }
            case '**':
              return { fixed: true, value: a ** b }
          }
        }
        if (
          node.operator === '+' &&
          (typeof left.value === 'string' ||
            typeof right.value === 'string' ||
            left.fragments ||
            right.fragments)
        ) {
          return concatenate([left, right])
        }
        return combine([left, right])
      }
      case 'ConditionalExpression':
        return combine(
          [node.test, node.consequent, node.alternate].map(evaluate),
        )
      case 'TemplateLiteral': {
        const parts: Result[] = []
        for (const [index, quasi] of node.quasis.entries()) {
          parts.push({ fixed: true, value: quasi.value.cooked })
          const substitution = node.expressions[index]
          if (substitution) {
            parts.push(evaluate(substitution))
          }
        }
        return trackText ? concatenate(parts) : combine(parts)
      }
      case 'ArrayExpression': {
        const items = node.elements.map(item =>
          item ? evaluate(item) : { fixed: true, value: null },
        )
        const result = combine(items)
        if (
          trackText &&
          items.every(item => item.value !== undefined) &&
          !node.elements.some(item => item?.type === 'SpreadElement')
        ) {
          result.elements = items.map(item => String(item.value ?? ''))
        }
        return result
      }
      case 'ObjectExpression':
        return combine(
          node.properties.map(item => {
            if (item.type === 'SpreadElement') {
              return evaluate(item.argument)
            }
            const value = evaluate(item.value)
            return item.computed ? combine([evaluate(item.key), value]) : value
          }),
        )
      case 'NewExpression':
      case 'CallExpression':
        return call(node)
      default:
        return { fixed: false }
    }
  }

  return { evaluate, isRegExp, mutated }
}

/**
 * Classify the initializer without evaluating expressions or inferring types.
 *
 * @param node - Initializer, possibly wrapped in TypeScript syntax
 * @returns The specific category or `dynamic` for unrecognized expressions
 */
function classifyInitializer(node: ESTree.Expression): Value {
  if (isTSExpressionWrapper(node)) {
    return classifyInitializer(node.expression)
  }
  switch (node.type) {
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
        // Unary minus accepts BigInt, while unary plus throws for BigInt.
        const value = classifyInitializer(node.argument)
        if (
          value === 'number' ||
          (value === 'bigint' && node.operator === '-')
        ) {
          return value
        }
      }
      return 'dynamic'
    }
    case 'CallExpression':
      return 'call'
    case 'NewExpression':
      return 'new'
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

/**
 * Compiles the patterns and case converters once per convention per file.
 *
 * @param convention - Selectors and naming requirements for one entry
 * @returns A declaration matcher, a name formatter and optional patterns
 */
function compileNamingConvention({
  scope = 'top-level',
  value = 'all',
  static: fixed,
  mutated,
  valuePattern,
  format,
  prefix = '',
  suffix = '',
  pattern,
  ignorePattern,
}: Convention) {
  const types = typeof value === 'string' ? [value] : value
  const requiredPattern =
    pattern === undefined ? undefined : new RegExp(pattern, 'u')
  const ignoredPattern =
    ignorePattern === undefined ? undefined : new RegExp(ignorePattern, 'u')
  const convert = format && getCaseConverter(format)

  // A word after a camelCase prefix starts with an uppercase letter.
  const capitalizeBase = format === 'camelCase' && /[a-z0-9]$/iu.test(prefix)
  const pascal = capitalizeBase && getCaseConverter('PascalCase')

  /**
   * Checks the word boundary after an alphanumeric camelCase prefix.
   *
   * @param name - Original or converted name
   * @returns Whether the prefix can be removed before formatting the base
   */
  function hasRequiredPrefix(name: string) {
    // "issue" starts with the letters "is", but has no separate "is" word.
    return (
      name.startsWith(prefix) &&
      (!capitalizeBase || !/^[a-z]/u.test(name.slice(prefix.length)))
    )
  }

  /**
   * Applies the configured case and affixes without duplicating a prefix
   * introduced by conversion, such as `RE_` in `reLineBreak` → `RE_LINE_BREAK`.
   *
   * @param name - Binding name to format
   * @returns The proposed name before pattern and conflict checks
   */
  function formatConstantName(name: string) {
    // Strip fixed affixes before conversion, then recognize converted affixes too.
    let base = name
    if (hasRequiredPrefix(base)) {
      base = base.slice(prefix.length)
    }
    if (suffix && base.endsWith(suffix)) {
      base = base.slice(0, -suffix.length)
    }
    const converted = convert ? convert(base).output : base
    const body = hasRequiredPrefix(converted)
      ? converted.slice(prefix.length)
      : converted
    const result = prefix + (pascal ? pascal(body).output : body)
    return result.endsWith(suffix) ? result : result + suffix
  }

  return {
    /**
     * Matches both specific categories and their broader groups.
     *
     * @param depth - Lexical scope of the declaration
     * @param type - Initializer category, such as `regexp`
     * @param group - Corresponding `literal` or `dynamic` group
     * @param constructor - Whether a RegExp constructor was requested and found
     * @returns Whether the scope and initializer selectors match
     */
    matchesDeclaration(
      depth: 'top-level' | 'nested',
      type: Value,
      group: Value,
      constructor: boolean,
    ) {
      return (
        (scope === 'all' || scope === depth) &&
        (constructor ||
          types.includes('all') ||
          types.includes(type) ||
          types.includes(group))
      )
    },
    fixed,
    mutated,
    constructorSelector: types.includes('regexp-constructor'),
    content:
      valuePattern === undefined ? undefined : new RegExp(valuePattern, 'u'),
    formatConstantName,
    requiredPattern,
    ignoredPattern,
  }
}

/**
 * TypeScript removes assertions before evaluating a direct call to eval.
 *
 * @param identifier - Reference recorded by the scope manager
 * @returns Whether the reference could call `eval` directly in local scope
 */
function isDirectEvalCallee(identifier: ESTree.Node) {
  if (identifier.type !== 'Identifier' || identifier.name !== 'eval') {
    return false
  }
  let node: ESTree.Node = identifier
  while (node.parent && isTSExpressionWrapper(node.parent)) {
    node = node.parent
  }
  return (
    node.parent?.type === 'CallExpression' &&
    node.parent.callee === node &&
    !node.parent.optional
  )
}

/**
 * A direct eval can access bindings in every enclosing lexical scope.
 *
 * @param scopes - All scopes in the file
 * @returns Scopes where a rename could break references in evaluated code
 */
function collectScopesExposedToEval(scopes: Scope[]) {
  const affected = new Set<Scope>()
  for (const scope of scopes) {
    if (scope.references.some(ref => isDirectEvalCallee(ref.identifier))) {
      let current: Scope | null = scope
      while (current && !affected.has(current)) {
        affected.add(current)
        current = current.upper
      }
    }
  }
  return affected
}

/**
 * Checks for conflicting declarations, including catch parameters and
 * hoisted variables recorded outside the block.
 *
 * @param scope - Scope containing the constant
 * @param target - Proposed binding name
 * @returns `true` for a conflict, `false` or `undefined` otherwise
 */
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
 *
 * @param variable - Binding whose declaration and references would change
 * @param target - Proposed binding name
 * @param reservedNamesByScope - Names reserved by fixes in this pass
 * @returns Whether the reservation succeeded. Failure leaves the map intact.
 */
function tryReserveRename(
  variable: Variable,
  target: string,
  reservedNamesByScope: Map<Scope, Set<string>>,
) {
  const { scope } = variable
  if (
    variable.defs.length !== 1 ||
    JS_RESERVED_BINDING_NAMES.has(target) ||
    !RE_JS_IDENTIFIER.test(target) ||
    hasDeclarationConflict(scope, target) ||
    reservedNamesByScope.get(scope)?.has(target) ||
    // The new binding would capture references to an outer or global name.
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
    // A shadowing declaration or a dynamic lookup inside `with` could
    // redirect a renamed reference before it reaches the original binding.
    let current: Scope | null = from
    while (current && !affected.has(current)) {
      if (
        current.type === 'with' ||
        current.set.has(target) ||
        reservedNamesByScope.get(current)?.has(target)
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
  // Commit reservations only after every reference passes the checks.
  for (const item of affected) {
    const targets = reservedNamesByScope.get(item) ?? new Set<string>()
    targets.add(target)
    reservedNamesByScope.set(item, targets)
  }
  return true
}

/**
 * Enforces naming conventions for simple `const` bindings with initializers.
 */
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
          analysis: {
            type: 'object',
            properties: {
              unresolved: { enum: ['unknown', 'dynamic'] },
              constantPattern: { type: 'string' },
              additionalMutators: {
                type: 'array',
                items: { type: 'string', minLength: 1 },
                uniqueItems: true,
              },
            },
            additionalProperties: false,
          },
          conventions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                scope: { enum: ['top-level', 'nested', 'all'] },
                value: {
                  anyOf: [
                    { enum: [...VALUE_TYPES] },
                    {
                      type: 'array',
                      items: { enum: [...VALUE_TYPES] },
                      minItems: 1,
                      uniqueItems: true,
                    },
                  ],
                },
                static: { type: 'boolean' },
                mutated: { type: 'boolean' },
                valuePattern: { type: 'string' },
                format: { enum: [...NAMING_FORMATS] },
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
    const {
      conventions = DEFAULT_CONVENTIONS,
      fix = true,
      analysis,
    } = context.options[0] ?? {}
    // Ambient constants may have literal initializers but no runtime binding.
    if (!conventions.length || /\.d\.[cm]?ts$/iu.test(context.filename)) {
      return {}
    }
    const rules = conventions.map(compileNamingConvention)
    // Legacy selectors only inspect syntax and need no reference analysis.
    let analyzer: ReturnType<typeof createAnalysis> | undefined
    function getAnalysis() {
      return (analyzer ??= createAnalysis(
        sourceCode,
        rules.some(rule => rule.content),
        analysis,
      ))
    }
    // Nested declarations inherit the ambient context of a declared module.
    let ambientDepth = 0
    const reservedNamesByScope = new Map<Scope, Set<string>>()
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
        const { init } = node
        const scope = sourceCode.getScope(node)
        const depth = scope.block.type === 'Program' ? 'top-level' : 'nested'
        const type = classifyInitializer(init)
        const group = [
          'array',
          'object',
          'function',
          'dynamic',
          'call',
          'new',
        ].includes(type)
          ? 'dynamic'
          : 'literal'
        let result: Result | undefined
        const rule = rules.find(item => {
          const constructor =
            item.constructorSelector &&
            (type === 'call' || type === 'new') &&
            getAnalysis().isRegExp(init)
          if (!item.matchesDeclaration(depth, type, group, constructor)) {
            return false
          }
          if (item.mutated !== undefined) {
            const variable = scope.set.get(name)
            if (
              !variable ||
              getAnalysis().mutated(variable, init) !== item.mutated
            ) {
              return false
            }
          }
          if (item.fixed === undefined && !item.content) {
            return true
          }
          result ??= getAnalysis().evaluate(init)
          if (item.fixed !== undefined && item.fixed !== result.fixed) {
            return false
          }
          const pattern = item.content
          return (
            !pattern ||
            (typeof result.value === 'string'
              ? pattern.test(result.value)
              : result.fragments?.some(part => pattern.test(part)))
          )
        })
        if (!rule || rule.ignoredPattern?.test(name)) {
          return
        }
        const expected = rule.formatConstantName(name)
        // The identifier range can include a TypeScript type annotation.
        // Replacing only the first token preserves that annotation.
        const token = sourceCode.getFirstToken(node.id)
        // Report a pattern violation when formatting cannot resolve it.
        if (
          rule.requiredPattern &&
          !rule.requiredPattern.test(name) &&
          !rule.requiredPattern.test(expected)
        ) {
          context.report({
            node: token ?? node.id,
            messageId: 'patternMismatch',
            data: { name, pattern: rule.requiredPattern.source },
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
              (rule.requiredPattern && !rule.requiredPattern.test(expected)) ||
              !token ||
              node.parent.parent?.type === 'ExportNamedDeclaration' ||
              // A second pass must leave the proposed name unchanged.
              rule.formatConstantName(expected) !== expected ||
              !sourceCode.scopeManager
            ) {
              return null
            }
            // Scan the file once, only when a rename is otherwise possible.
            evalScopes ??= collectScopesExposedToEval(
              sourceCode.scopeManager.scopes,
            )
            const variable = scope.set.get(name)
            if (
              !variable ||
              evalScopes.has(scope) ||
              !tryReserveRename(variable, expected, reservedNamesByScope)
            ) {
              return null
            }
            const edits = [fixer.replaceText(token, expected)]
            for (const { identifier } of variable.references) {
              // The initialization write shares the declaration's token.
              if (identifier.range[0] === token.range[0]) {
                continue
              }
              const { parent } = identifier
              // Expand shorthand so the public property key stays unchanged.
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
