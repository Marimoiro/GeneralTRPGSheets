import { setup } from '@storybook/vue3-vite'
import { Quasar } from 'quasar'
import 'quasar/dist/quasar.css'
import '../src/css/app.css'

setup(app => app.use(Quasar))