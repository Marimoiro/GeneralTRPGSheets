export type Cell = string | number | null
export type TableRow = Record<string, Cell>
type TableRowSurface = 'highlight' | 'inactive' | 'accent'
export interface SheetTableColumn {
  key: string
  label: string
  shortLabel?: string
  align?: 'start' | 'center' | 'end'
  fill?: boolean
  sticky?: boolean
}
export interface SheetTableRow {
  id: string
  cells: TableRow
  detail?: string
  /** detail スロットで詳細を描画する行に指定します。 */
  hasDetail?: boolean
  emphasized?: boolean
  emphasizedCells?: readonly string[]
  surface?: TableRowSurface
  pinned?: boolean
}
export interface SheetTableGroup {
  id: string
  label?: string
  rows: readonly SheetTableRow[]
}
export type SheetData = Record<string, Cell | TableRow[]>
export interface SheetImage {
  name: string
  src: string
}
export interface SheetProfile {
  title?: string
  playerName?: string
}
export interface Sheet {
  systemId: string
  blueprintVersion: number
  data: SheetData
  profile?: SheetProfile
  /** 先頭の画像をプロフィールのメイン画像として表示する。 */
  images?: SheetImage[]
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
  fillOnEdit?: boolean
  toggle?: boolean
  width?: string
  caption?: string
  plain?: boolean
  valueLabels?: Readonly<Record<string, string>>
  input: Input
  defaultValue?: Cell
  suggestions?: readonly string[]
  /** A sheet field or table.column to include in the editable suggestions. */
  suggestionsFrom?: readonly string[]
  suggestionsByCell?: { key: string; values: Readonly<Record<string, readonly string[]>> }
  /** Combine this column with a bonus column in read-only mode. */
  bonusKey?: string
  selectOptions?: readonly string[]
  statusAccentValues?: readonly string[]
  emphasizeWhen?: { key: string; value: Cell }
  enabledWhen?: { key: string; values: readonly Cell[] }
}
export interface ParameterField {
  shortLabel?: string
  tooltip?: string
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
  toggle?: boolean
  suggestions?: readonly string[]
  editableWhen?: { key: string; value: Cell }
}
export interface TableView {
  type: 'table'
  key: string
  label: string
  columns: readonly Column[]
  presentation?: 'sheet'
  compact?: boolean
  denseColumns?: boolean
  compactView?: 'hide' | 'totals'
  embedded?: boolean
  striped?: boolean
  rowActionMenu?: boolean
  subtotals?: {
    keys: readonly string[]
    activeKey?: string
    includeInactive?: readonly string[]
    includeTable?: string
    label?: string
    prominent?: boolean
  }
  rowLabelKey?: string
  pinnedRowKey?: string
  rowSurface?: { key: string; values: Readonly<Record<string, TableRowSurface>> }
  groupKey?: string
  detailKey?: string
  detailLabel?: string
  detailInput?: 'autogrow'
  effectSourceKey?: string
  addLabel?: string
  maxRows?: number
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
  | { type: 'section'; title: string; help?: string; collapsible?: boolean; collapseInCompact?: boolean; density?: SectionDensity; imageGallery?: boolean; children: readonly ViewNode[] }
  | { type: 'row' | 'col' | 'layout'; children: readonly ViewNode[] }
  | { type: 'profile'; title: string; children: readonly ViewNode[] }
  | { type: 'field'; key: string; label: string; input: Input }
  | { type: 'noteSections'; key: string }
  | { type: 'slot'; key: string; columns?: readonly Column[] }
  | { type: 'parameters'; title?: string; presentation?: 'form'; inSectionTitle?: boolean; visibleWhen?: { key: string; value: Cell }; fields: readonly ParameterField[] }
  | { type: 'fieldRow'; label: string; labelValueKey?: string; selection?: Omit<ParameterField, 'colSpan'>; fields: readonly ParameterField[]; summary?: boolean; exclusive?: boolean }
  | { type: 'fieldRowHeader'; columns: readonly { label: string; colSpan: number }[] }
  | { type: 'fieldRows'; children: readonly ViewNode[]; columns?: 4 }
  | SkillGridView
  | TableView
export interface Blueprint {
  category?: 'F.E.A.R.' | 'BRP系' | '開発用' | 'その他'
  id: string
  name: string
  version: number
  schema: object
  editView: readonly ViewNode[]
  displayView: readonly ViewNode[]
  initialData: SheetData
}
