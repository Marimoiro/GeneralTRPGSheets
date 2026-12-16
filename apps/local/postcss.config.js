// Keep Quasar's reset and utilities in their existing cascade position.
const quasarLayer = {
  postcssPlugin: 'quasar-cascade-layer',
  Once(root, { AtRule }) {
    const from = root.source?.input.file?.replaceAll('\\', '/')
    if (!from?.endsWith('/quasar/dist/quasar.css')) return

    const layer = new AtRule({ name: 'layer', params: 'quasar' })
    layer.append([...root.nodes])
    root.append(
      new AtRule({ name: 'layer', params: 'theme, base, quasar, sheet-base, components, utilities' }),
      layer,
    )
  },
}

export default { plugins: [quasarLayer] }
