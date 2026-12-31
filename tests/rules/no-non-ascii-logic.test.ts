import type { Options } from '@oxlint/plugins'
import { $, runRuleTests } from '../helpers/runRuleTests'

function invalid(
  code: string,
  token: string,
  messageId: string,
  options: Options = [],
) {
  const column = code.indexOf(token) + 1
  return {
    code,
    options,
    errors: [{ messageId, line: 1, column, endColumn: column + token.length }],
    output: null,
  }
}

runRuleTests('no-non-ascii-logic', {
  valid: [
    ...[
      "const items = [{label: '已完成', value: 'completed'}]",
      "throw new Error('模板不存在') // 错误提示",
      "const PREFIX = '耳畔样式集'; code.startsWith(PREFIX)",
      "const 名称 = '模板'; obj[名称] === 名称; ({[名称]: true})",
      "status === 'done' && 'qrCode' in flags && flags?.qrCode",
      "switch (x) { case 'ok': break; default: break }",
      "value + '模板'; value === /模板/u",
      'value === `模板${id}`; obj[`名称${id}`]',
      "map.get('名称'); set.has('模板'); obj.other('名称')",
      "Object.hasOwn('名称', 'key'); flags.hasOwnProperty('key', '名称')",
      "function check(Object) { return Object.hasOwn(data, '中文') }",
      "const Object = api; Object.hasOwn(data, '中文')",
      "import Object from 'api'; Object.hasOwn(data, '中文')",
      "Object.hasOwn(...[obj, 'key'], '中文')",
      "Object.hasOwn(...[], '中文', 'key')",
      "Object.prototype.hasOwnProperty.call(...args, '中文')",
      "value[method]('模板'); other.hasOwn(obj, '模板')",
      "type Result = { label: '中文' }",
    ].map(code => ({ code })),
    {
      code: "x === '完成'; switch(x) {case '完成': break}",
      options: [{ comparisons: false }],
    },
    { code: "s.includes('完成')", options: [{ stringMethods: false }] },
    { code: 'const {名称} = {名称: 1}', options: [{ propertyKeys: false }] },
    { code: "obj.名称; obj?.['名称']", options: [{ propertyAccess: false }] },
    {
      code: "'名称' in obj; Object.hasOwn(obj, '名称'); obj.hasOwnProperty('名称')",
      options: [{ propertyChecks: false }],
    },
    {
      code: 'interface X {名称: string; 获取(): void}',
      options: [{ typeProperties: false }],
    },
    {
      code: "obj.名称 === '\\u540d称'; obj.includes(`名称`); ({名称: 1})",
      options: [{ allow: ['名称'] }],
    },
    { code: "map.set('key', '名称')", options: [{ collectionMethods: true }] },
  ],
  invalid: [
    {
      code: "'成功' === '失败'",
      errors: [
        { messageId: 'nonAsciiComparison', line: 1, column: 1, endColumn: 5 },
        { messageId: 'nonAsciiComparison', line: 1, column: 10, endColumn: 14 },
      ],
      output: null,
    },
    {
      code: "flags.二维码 === '显示'",
      errors: [
        {
          messageId: 'nonAsciiPropertyAccess',
          line: 1,
          column: 7,
          endColumn: 10,
        },
        { messageId: 'nonAsciiComparison', line: 1, column: 15, endColumn: 19 },
      ],
      output: null,
    },
    {
      code: $`
        const options = {
          名称: '模板',
          图标: '二维码',
        }
      `,
      errors: [
        { messageId: 'nonAsciiPropertyKey', line: 2, column: 3, endColumn: 5 },
        { messageId: 'nonAsciiPropertyKey', line: 3, column: 3, endColumn: 5 },
      ],
      output: null,
    },
    invalid("flags.二维码 === '显示'", "'显示'", 'nonAsciiComparison', [
      { propertyAccess: false, comparisons: true },
    ]),
    invalid("(s?.includes)('中文')", "'中文'", 'nonAsciiStringMethod'),
    invalid("(s?.includes)?.('中文')", "'中文'", 'nonAsciiStringMethod'),
    invalid("(map?.get)?.('中文')", "'中文'", 'nonAsciiStringMethod', [
      { collectionMethods: true, stringMethods: false },
    ]),
    invalid(
      "(Object?.hasOwn)?.(obj, '中文')",
      "'中文'",
      'nonAsciiPropertyCheck',
    ),
    invalid(
      "(flags?.hasOwnProperty)?.call(flags, '中文')",
      "'中文'",
      'nonAsciiPropertyCheck',
    ),
    invalid(
      "Object.hasOwn(obj, '中文', ...args)",
      "'中文'",
      'nonAsciiPropertyCheck',
    ),
    ...['==', '===', '!=', '!==', '<', '<=', '>', '>='].map(op =>
      invalid(
        'x ' + op + " 'status_完成'",
        "'status_完成'",
        'nonAsciiComparison',
      ),
    ),
    invalid("'café' !== name", "'café'", 'nonAsciiComparison'),
    invalid("x === '\\u4e2d\\u6587'", "'\\u4e2d\\u6587'", 'nonAsciiComparison'),
    invalid('switch(x) {case `完了`: break}', '`完了`', 'nonAsciiComparison'),
    invalid(
      "s.startsWith('耳畔样式集')",
      "'耳畔样式集'",
      'nonAsciiStringMethod',
    ),
    invalid("s?.endsWith?.('！')", "'！'", 'nonAsciiStringMethod'),
    invalid("s['includes'](`한글`)", '`한글`', 'nonAsciiStringMethod'),
    invalid("'名称' in flags", "'名称'", 'nonAsciiPropertyCheck'),
    invalid("Object.hasOwn(flags, '名称')", "'名称'", 'nonAsciiPropertyCheck'),
    ...[
      "type Object = {}; Object.hasOwn(obj, '中文')",
      "interface Object { foo: string } Object.hasOwn(obj, '中文')",
      "function check<Object>() { return Object.hasOwn(obj, '中文') }",
      "function check(x = Object.hasOwn(obj, '中文')) { const Object = api }",
    ].map(code => invalid(code, "'中文'", 'nonAsciiPropertyCheck')),
    invalid("flags.hasOwnProperty('名称')", "'名称'", 'nonAsciiPropertyCheck'),
    invalid(
      "Object.prototype.hasOwnProperty.call(flags, '名称')",
      "'名称'",
      'nonAsciiPropertyCheck',
    ),
    invalid('const obj = {二维码: true}', '二维码', 'nonAsciiPropertyKey'),
    invalid("const obj = {'模板': true}", "'模板'", 'nonAsciiPropertyKey'),
    invalid("const obj = {['模板']: true}", "'模板'", 'nonAsciiPropertyKey'),
    invalid('const {二维码: qr} = obj', '二维码', 'nonAsciiPropertyKey'),
    invalid('obj?.二维码', '二维码', 'nonAsciiPropertyAccess'),
    invalid("obj['🚀']", "'🚀'", 'nonAsciiPropertyAccess'),
    invalid('obj[`模板`]', '`模板`', 'nonAsciiPropertyAccess'),
    invalid('interface X {名称: string}', '名称', 'nonAsciiPropertyKey'),
    invalid("type X = {'名称'?: string}", "'名称'", 'nonAsciiPropertyKey'),
    invalid('type X = {获取(): void}', '获取', 'nonAsciiPropertyKey'),
    invalid("x === '名称2'", "'名称2'", 'nonAsciiComparison', [
      { allow: ['名称'] },
    ]),
    ...['get', 'set', 'has', 'delete', 'add'].map(method =>
      invalid(
        `collection.${method}('名称')`,
        "'名称'",
        'nonAsciiStringMethod',
        [{ collectionMethods: true }],
      ),
    ),
  ],
})
