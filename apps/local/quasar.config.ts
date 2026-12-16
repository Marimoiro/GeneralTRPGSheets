import { defineConfig } from '#q-app'

export default defineConfig(() => {
  const publicPath = process.env.VITE_BASE_PATH || '/'

  return {
    css: ['app.css'],
    build: {
      typescript: { strict: true, vueShim: true },
      publicPath,
      // GitHub Pages cannot serve the app for nested paths.
      vueRouterMode: publicPath === '/' ? 'history' : 'hash',
      vitePlugins: [['@tailwindcss/vite', {}]],
    },
    devServer: {
      host: '127.0.0.1',
      port: 5183,
      open: false,
    },
  }
})
