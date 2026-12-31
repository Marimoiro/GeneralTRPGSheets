import { systemCatalog, loadSystem } from '@general-trpg-sheets/sheet-kit/systems'
export { createBlankSheet, prepareSheet } from '@general-trpg-sheets/sheet-kit/systems'
export * from '../../../sheet-kit/systems/dx3rd/runtime'
export const systems = await Promise.all(systemCatalog.map(system => loadSystem(system.id)))
