import type { DefaultTheme } from 'vitepress'
import pkg from '../../package.json' with { type: 'json' }

const repository = 'https://github.com/ntnyq/linter-rules'

export const groups = [
  {
    en: 'Objects and methods',
    zh: '对象与方法',
    rules: [
      'object-curly-newline',
      'return-object-multiline',
      'prefer-object-method-syntax',
    ],
  },
  {
    en: 'Names and types',
    zh: '命名与类型',
    rules: [
      'const-naming',
      'no-restricted-bindings',
      'no-explicit-void-return-type',
      'no-non-ascii-logic',
      'no-readonly',
      'no-trivial-type-aliases',
      'no-unnecessary-as-const',
      'prefer-type-annotation',
      'no-bigint-syntax',
      'separate-type-exports',
      'merge-exports',
    ],
  },
  {
    en: 'Comments and layout',
    zh: '注释与排版',
    rules: [
      'require-top-level-jsdoc',
      'prefer-newline-after-file-header',
      'padding-line-between-statements',
      'indent-unindent',
    ],
  },
]

export function navigation(locale: 'en' | 'zh'): DefaultTheme.Config {
  const zh = locale === 'zh'
  const base = zh ? '/zh' : ''
  const guide = zh ? '指南' : 'Guide'
  const rules = zh ? '规则' : 'Rules'

  return {
    nav: [
      { text: zh ? '首页' : 'Home', link: `${base}/` },
      { text: guide, link: `${base}/guide/`, activeMatch: `^${base}/guide/` },
      { text: rules, link: `${base}/rules/`, activeMatch: `^${base}/rules/` },
      {
        text: `v${pkg.version}`,
        items: [
          {
            text: zh ? '更新日志' : 'Releases',
            link: `${repository}/releases`,
          },
          { text: zh ? '反馈问题' : 'Report an issue', link: pkg.bugs.url },
        ],
      },
    ],
    sidebar: [
      {
        text: guide,
        items: [
          { text: zh ? '快速开始' : 'Getting started', link: `${base}/guide/` },
          {
            text: zh ? '配置与规则组合' : 'Configuration',
            link: `${base}/guide/configuration`,
          },
          {
            text: zh ? '常见问题' : 'Troubleshooting',
            link: `${base}/guide/troubleshooting`,
          },
          {
            text: zh ? '参与开发' : 'Contributing',
            link: `${base}/guide/contributing`,
          },
        ],
      },
      {
        text: rules,
        items: [
          { text: zh ? '规则概览' : 'Overview', link: `${base}/rules/` },
          ...groups.map(group => ({
            text: group[locale],
            collapsed: false,
            items: group.rules.map(name => ({
              text: name,
              link: `${base}/rules/${name}`,
            })),
          })),
        ],
      },
    ],
    editLink: {
      pattern: `${repository}/edit/main/docs/:path`,
      text: zh ? '在 GitHub 上编辑此页' : 'Edit this page on GitHub',
    },
    socialLinks: [
      {
        icon: 'github',
        link: repository,
      },
    ],
    outline: {
      label: zh ? '本页内容' : 'On this page',
      level: 'deep',
    },
  }
}
