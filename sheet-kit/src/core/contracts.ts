export type Cell = string | number | null
export type TableRow = Record<string, Cell>
export interface SheetTableColumn {
  key: string
  label: string
  align?: 'start' | 'center' | 'end'
}
export interface SheetTableRow {
  id: string
  cells: TableRow
  detail?: string
  /** detail スロットで詳細を描画する行に指定します。 */
  hasDetail?: boolean
  emphasized?: boolean
  emphasizedCells?: readonly string[]
}
export interface SheetTableGroup {
  id: string
  label?: string
  rows: readonly SheetTableRow[]
}
export type SheetData = Record<string, Cell | TableRow[]>
export interface Sheet {
  systemId: string
  blueprintVersion: number
  data: SheetData
}
export interface SheetRepository {
  load(): Promise<Sheet | null>
  save(sheet: Sheet): Promise<void>
}
export interface AssetRepository {
  save(file: Blob): Promise<string>
  resolve(assetId: string): Promise<string | null>
}
export type Input = 'text' | 'number' | 'textarea'
export interface Column extends SheetTableColumn {
  input: Exclude<Input, 'textarea'>
  suggestions?: readonly string[]
  statusAccentValues?: readonly string[]
}
export interface ParameterField {
  key: string
  label: string
  input: Input
  colSpan: number
  unit?: string
}
export interface TableView {
  type: 'table'
  key: string
  label: string
  columns: readonly Column[]
  presentation?: 'sheet'
  groupKey?: string
  detailKey?: string
}
export type ViewNode =
  | { type: 'section'; title: string; children: readonly ViewNode[] }
  | { type: 'row' | 'col' | 'layout'; children: readonly ViewNode[] }
  | { type: 'profile'; title: string; children: readonly ViewNode[] }
  | { type: 'field'; key: string; label: string; input: Input }
  | { type: 'parameters'; title?: string; fields: readonly ParameterField[] }
  | TableView
export interface Blueprint {
  id: string
  name: string
  version: number
  schema: object
  editView: readonly ViewNode[]
  displayView: readonly ViewNode[]
  initialData: SheetData
}
