import type { Blueprint, ViewNode } from '../src/core/contracts'

const modules = import.meta.glob('./*/*.json', { eager: true, import: 'default' })
export const systems: Blueprint[] = Object.keys(modules)
  .filter(path => path.endsWith('/system.json'))
  .sort()
  .map(path => {
    const dir = path.slice(0, -'system.json'.length)
    const meta = modules[path] as Pick<Blueprint, 'id' | 'name' | 'version' | 'initialData'>
    const schema = modules[dir + 'schema.json']
    const editView = modules[dir + 'edit.view.json']
    const displayView = modules[dir + 'display.view.json']
    if (!schema || typeof schema !== 'object' || !Array.isArray(editView) || !Array.isArray(displayView)) {
      throw new Error(`Blueprint が揃っていません: ${dir}`)
    }
    return { ...meta, schema, editView: editView as ViewNode[], displayView: displayView as ViewNode[] }
  })
