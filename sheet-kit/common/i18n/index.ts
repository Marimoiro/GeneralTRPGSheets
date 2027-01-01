import { computed, inject, onUnmounted, provide, ref, watch, type InjectionKey } from 'vue'
import { languageOrder } from './order'
import { createI18n } from 'vue-i18n'
import { useQuasar } from 'quasar'
import japanese from 'quasar/lang/ja'
import english from 'quasar/lang/en-US'

export const languages = { ja: '日本語', en: 'English' }
type Language = keyof typeof languages
type Preference = Language | 'auto'
type Dictionary = Record<string, string>
type Loader = () => Promise<Dictionary>
const preferenceKey = 'libsheet.language'
const common = import.meta.glob<Dictionary>('./messages/*.json', { import: 'default' })
const systems = import.meta.glob<Dictionary>('../../systems/*/i18n/*.json', { import: 'default' })

function initialPreference(): Preference {
  try {
    const value = localStorage.getItem(preferenceKey)
    if (value && Object.hasOwn(languages, value)) return value as Language
  } catch { /* Storage is optional. */ }
  return 'auto'
}

export const languagePreference = ref<Preference>(initialPreference())
const browserLanguage = ref(typeof navigator === 'undefined' ? 'ja' : navigator.language)
const order = computed(() => languageOrder(languagePreference.value, browserLanguage.value, languages))
const { global: composer } = createI18n({
  legacy: false, locale: 'ja', fallbackLocale: 'ja', fallbackWarn: false, missingWarn: false,
  // Initial values must be available even on a direct visit before lazy dictionaries load.
  messages: { ja: {}, en: { common: { newSheet: 'New sheet' } } },
})

export const newSheetName = () => text('common.newSheet', '新規シート')

// The original Japanese text stays next to the component or in the blueprint.
export function text(key: string, japaneseText: string) {
  return composer.t(key, japaneseText)
}

const loaded = new Set<string>()
async function load(scope: string, locale: Language, loader?: Loader) {
  const id = scope + '/' + locale
  if (!loader || loaded.has(id)) return
  try {
    const messages = await loader()
    composer.mergeLocaleMessage(locale, { [scope]: messages })
    loaded.add(id)
  } catch {
    console.warn('Could not load translations for ' + id)
  }
}

export function useAppLanguage(service: Partial<Record<Language, Loader>> = {}) {
  const quasar = useQuasar()
  const updateBrowser = () => { browserLanguage.value = navigator.language }
  window.addEventListener('languagechange', updateBrowser)
  onUnmounted(() => window.removeEventListener('languagechange', updateBrowser))
  watch(languagePreference, value => {
    try { localStorage.setItem(preferenceKey, value) } catch { /* Session only. */ }
  })
  watch(order, chain => {
    const [locale, ...fallback] = chain
    composer.fallbackLocale.value = fallback
    composer.locale.value = locale
    for (const lang of chain) {
      void load('common', lang, common['./messages/' + lang + '.json'])
      void load('service', lang, service[lang])
    }
    quasar.lang.set(chain.includes('en') ? english : japanese)
    document.documentElement.lang = locale
  }, { immediate: true })
}

type Translate = (key: string, fallback: string) => string
const systemTextKey: InjectionKey<Translate> = Symbol('systemText')

export function provideSystemText(systemId: () => string) {
  const inherited = inject(systemTextKey, undefined)
  if (inherited) return
  watch([systemId, order], ([id, chain]) => {
    for (const lang of chain) {
      void load('system_' + id, lang, systems['../../systems/' + id + '/i18n/' + lang + '.json'])
    }
  }, { immediate: true })
  provide(systemTextKey, (key, fallback) => text('system_' + systemId() + '.' + key, fallback))
}

export function useSystemText() {
  return inject(systemTextKey, (_key, fallback) => fallback)
}
