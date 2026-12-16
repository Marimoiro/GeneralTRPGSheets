import type { Component, InjectionKey } from 'vue'
import type { TableView } from '../core/contracts'

export type TableRenderer = (node: TableView) => Component | undefined

export const tableRendererKey: InjectionKey<TableRenderer> = Symbol('sheet table renderer')
