import tailwindcss from '@tailwindcss/vite'
import type { StorybookConfig } from '@storybook/vue3-vite'

const config: StorybookConfig = {
  framework: '@storybook/vue3-vite',
  stories: ['../stories/**/*.stories.ts'],
  viteFinal(config) {
    // SystemSheet loads the sheet definition with top-level await.
    config.build = { ...config.build, target: 'es2022' }
    config.plugins = [...(config.plugins ?? []), tailwindcss()]
    return config
  },
  addons: ['@storybook/addon-docs'],
}

export default config
