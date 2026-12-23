import { shallowRef } from 'vue'
import type { SheetRuntime, SheetSession } from '@general-trpg-sheets/sheet-kit'
import { listLocalSheets, localSheetRepository, usesFileStorage } from './localSheetRepository'

export const localSheetRuntime: SheetRuntime = {
  authentication: { session: shallowRef<SheetSession>({ kind: 'anonymous' }) },
  authorization: { allows: session => session.kind === 'anonymous' },
  storage: {
    label: usesFileStorage ? 'saves.local/' : 'このブラウザ',
    list: listLocalSheets,
    load: ({ systemId, version, id }) => localSheetRepository(systemId, version, id).load(),
    save: ({ systemId, version, id }, sheet) => localSheetRepository(systemId, version, id).save(sheet),
  },
}
