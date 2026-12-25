import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import FixExample from './FixExample.vue'
import './style.css'
import 'uno.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'home-hero-info-before': () =>
        h('img', {
          class: 'hero-logo',
          src: '/logo.svg',
          alt: '',
          width: 80,
          height: 80,
        }),
      'home-hero-image': () => h(FixExample),
    })
  },
} satisfies Theme
