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
  width?: string
  input: Exclude<Input, 'textarea'>
  suggestions?: readonly string[]
  statusAccentValues?: readonly string[]
}
export interface ParameterField {
  optionColors?: readonly ('green' | 'red')[]
  key: string
  label: string
  input: Input
  colSpan: number
  colStart?: number
  unit?: string
  options?: readonly string[]
  selectOptions?: readonly string[]
  readonly?: boolean
  defaultValue?: Cell
  placeholder?: string
  caption?: string
  adjustmentKey?: string
  baseKey?: string
  floatingLabel?: boolean
}
export interface TableView {
  type: 'table'
  key: string
  label: string
  columns: readonly Column[]
  presentation?: 'sheet'
  embedded?: boolean
  rowActionMenu?: boolean
  groupKey?: string
  detailKey?: string
  detailLabel?: string
  detailInput?: 'autogrow'
  effectSourceKey?: string
  addLabel?: string
  detailColumns?: readonly Column[]
  conditionColumns?: readonly Column[]
}
export interface SkillGridView {
  type: 'skillGrid'
  key: string
  groups: readonly { ability: string; abilityKey: string; fixed: readonly string[]; prefix: string }[]
}
export type SectionDensity = 'normal' | 'compact'
export type ViewNode =
  | { type: 'section'; title: string; collapsible?: boolean; density?: SectionDensity; children: readonly ViewNode[] }
  | { type: 'row' | 'col' | 'layout'; children: readonly ViewNode[] }
  | { type: 'profile'; title: string; children: readonly ViewNode[] }
  | { type: 'field'; key: string; label: string; input: Input }
  | { type: 'parameters'; title?: string; presentation?: 'form'; fields: readonly ParameterField[] }
  | { type: 'fieldRow'; label: string; labelValueKey?: string; selection?: Omit<ParameterField, 'colSpan'>; fields: readonly ParameterField[]; summary?: boolean; exclusive?: boolean }
  | { type: 'fieldRowHeader'; columns: readonly { label: string; colSpan: number }[] }
  | { type: 'fieldRows'; children: readonly ViewNode[]; columns?: 4 }
  | SkillGridView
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
