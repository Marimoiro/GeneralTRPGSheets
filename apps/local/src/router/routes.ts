import type { RouteRecordRaw } from 'vue-router'

const catalog = () => import('../pages/CatalogPage.vue')
const sheet = () => import('../pages/SheetPage.vue')

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'index', component: catalog },
  { path: '/settings', name: 'settings', component: () => import('../pages/SettingsPage.vue') },
  { path: '/systems/:systemId', name: 'system', component: catalog },
  { path: '/systems/:systemId/sheets/:sheetId/edit', name: 'sheet-edit', component: sheet },
  { path: '/systems/:systemId/sheets/:sheetId', name: 'sheet', component: sheet },
  { path: '/:pathMatch(.*)*', name: 'missing', component: catalog },
]

export default routes
