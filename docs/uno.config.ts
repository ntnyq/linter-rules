import {
  defineConfig,
  presetWind4,
  presetIcons,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss'

export default defineConfig({
  content: {
    filesystem: ['.vitepress/theme/**/*.vue', 'index.md', 'zh/index.md'],
    // Avoid generating utilities from VitePress layout classes such as container.
    pipeline: {
      include: [
        /\.vitepress\/theme\/.*\.vue($|\?)/,
        /\/docs\/(zh\/)?index\.md$/,
      ],
    },
  },
  presets: [
    presetWind4({
      preflights: {
        reset: false,
      },
    }),

    presetIcons({
      autoInstall: true,
      extraProperties: {},
      scale: 1.2,
    }),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
})
