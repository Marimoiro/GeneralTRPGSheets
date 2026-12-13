import { Quasar } from 'quasar'
import { createApp, h } from 'vue'
import { createRouter, createWebHistory, RouterView } from 'vue-router'
import App from './App.vue'
import './styles.css'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'index', component: App },
    { path: '/systems/:systemId', name: 'system', component: App },
    { path: '/systems/:systemId/sheets/:sheetId', name: 'sheet', component: App },
    { path: '/:pathMatch(.*)*', name: 'missing', component: App },
  ],
})

createApp({ render: () => h(RouterView) }).use(Quasar).use(router).mount('#app')
