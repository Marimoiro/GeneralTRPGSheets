import { defineConfig } from '#q-app'
import { resolve } from 'node:path'
import { localSheetFiles } from './localSheetFiles'

export default defineConfig(() => {
  const publicPath = process.env.VITE_BASE_PATH || '/'

  return {
    css: ['app.css'],
    framework: { iconSet: 'svg-material-icons', lang: 'ja' },
    build: {
      typescript: { strict: true, vueShim: true },
      publicPath,
      // GitHub Pages cannot serve the app for nested paths.
      vueRouterMode: publicPath === '/' ? 'history' : 'hash',
      vitePlugins: [['@tailwindcss/vite', {}]],
      extendViteConf(config) {
        config.plugins ??= []
        config.plugins.push(localSheetFiles(resolve(process.cwd(), '../../saves.local')))
      },
    },
    devServer: {
      host: '127.0.0.1',
      port: 5183,
      open: false,
    },
  }
})
