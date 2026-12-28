import { inject, provide, type InjectionKey, type Ref } from 'vue'
import type { Sheet } from './core/contracts'

export type SheetSession =
  | { kind: 'anonymous' }
  | { kind: 'authenticated'; userId: string }

export interface SheetAuthentication {
  session: Readonly<Ref<SheetSession>>
  signIn?(): Promise<void>
  signOut?(): Promise<void>
}

export interface SheetTarget {
  systemId: string
  version: number
  id: string
}

export type SheetOperation =
  | { action: 'list' }
  | { action: 'create'; systemId: string }
  | { action: 'read' | 'write'; target: SheetTarget }

export interface SheetAuthorization {
  /** Controls available UI actions. A remote service must also authorize its own requests. */
  allows(session: SheetSession, operation: SheetOperation): boolean
}

export interface SheetRecord {
  id: string
  sheet: Sheet
  sizeBytes?: number
}

export interface SheetSummary {
  id: string
  systemId: string
  blueprintVersion: number
  name: string
  playerName?: string
  sizeBytes?: number
  createdAt?: string
}

export interface SheetStorage {
  label: string
  list(): Promise<SheetRecord[]>
  load(target: SheetTarget): Promise<Sheet | null>
  save(target: SheetTarget, sheet: Sheet): Promise<void>
}

export interface SheetRuntime {
  authentication: SheetAuthentication
  authorization: SheetAuthorization
  storage: SheetStorage
  resolveParticipant?(url: string, signal: AbortSignal): Promise<{ characterName: string; playerName: string } | null>
}

const runtimeKey: InjectionKey<SheetRuntime> = Symbol('sheet-runtime')

export function provideSheetRuntime(runtime: SheetRuntime) {
  provide(runtimeKey, runtime)
}

export function useSheetRuntime() {
  const runtime = inject(runtimeKey)
  if (!runtime) throw new Error('SheetRuntime has not been provided.')
  return runtime
}
