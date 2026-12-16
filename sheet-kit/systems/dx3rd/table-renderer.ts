import type { Column, TableView } from '../../common/core/contracts'
import ComboTable from './ComboTable.vue'

export interface ComboTableView extends TableView {
  effectSourceKey: string
  conditionColumns: readonly Column[]
}

export function resolveDx3rdTable(node: TableView) {
  return node.effectSourceKey && node.conditionColumns ? ComboTable : undefined
}
