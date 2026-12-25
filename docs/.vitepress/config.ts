import UnoCSS from 'unocss/vite'
import { defineConfig } from 'vitepress'
import pkg from '../../package.json' with { type: 'json' }
import { navigation } from './navigation.ts'

export default defineConfig({
  title: 'Linter Rules',
  description: pkg.description,
  cleanUrls: true,
  vite: {
    plugins: [
      UnoCSS({
        inspector: false,
      }),
    ],
  },
  lastUpdated: true,
  head: [
    [
      'link',
      {
        rel: 'icon',
        href: '/logo.svg',
        type: 'image/svg+xml',
      },
    ],
  ],
  locales: {
    root: { label: 'English', lang: 'en-US' },
    zh: {
      label: '简体中文',
      lang: 'zh-CN',
      description: '在 ESLint 和 Oxlint 中共用 JavaScript 和 TypeScript 规则。',
      themeConfig: {
        ...navigation('zh'),
        docFooter: { prev: '上一页', next: '下一页' },
        lastUpdated: { text: '最后更新于' },
        langMenuLabel: '切换语言',
        navMenuLabel: '主导航',
        mobileMenuLabel: '菜单',
        extraMenuLabel: '更多选项',
        sidebarMenuLabel: '目录',
        returnToTopLabel: '返回顶部',
        skipToContentLabel: '跳转到内容',
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色模式',
        darkModeSwitchTitle: '切换到深色模式',
        notFound: {
          title: '找不到页面',
          quote: '请检查链接，或返回首页查找文档。',
          link: '/zh/',
          linkLabel: '返回首页',
          linkText: '返回首页',
        },
      },
      markdown: {
        container: {
          tipLabel: '提示',
          warningLabel: '注意',
          infoLabel: '说明',
        },
        codeCopyButton: { tooltipText: '复制代码', copiedText: '已复制' },
      },
    },
  },
  themeConfig: {
    ...navigation('en'),
    logo: '/logo.svg',
    search: {
      provider: 'local',
      options: {
        detailedView: true,
        locales: {
          zh: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详细列表',
                backButtonTitle: '返回',
                noResultsText: '未找到相关结果',
                resetButtonTitle: '清除搜索',
                footer: {
                  selectText: '选择',
                  navigateText: '切换',
                  closeText: '关闭',
                },
              },
            },
          },
        },
      },
    },
  },
})
