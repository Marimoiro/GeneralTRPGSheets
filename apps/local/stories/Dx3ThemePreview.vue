<script setup lang="ts">
import { computed, ref } from 'vue'
import Parameter from '../../../sheet-kit/src/ui/Parameter.vue'
import ParameterBox from '../../../sheet-kit/src/ui/ParameterBox.vue'
import ParameterLayout from '../../../sheet-kit/src/ui/ParameterLayout.vue'
import { StatusLabel } from '@general-trpg-sheets/sheet-kit'

import { paletteProperties, palettes, type ColorMode, type PaletteName } from './sheet-palettes'
import './sheet-theme.css'

const palette = ref<PaletteName>('残響')
const mode = ref<ColorMode>('light')
const theme = computed(() => paletteProperties(palette.value, mode.value))
const profileDialog = ref<HTMLDialogElement | null>(null)

const profileDetails = [
  ['年齢', '17歳'], ['性別', '女性'], ['星座', '双子座'],
  ['身長', '163cm'], ['体重', '51kg'], ['血液型', 'B型'],
]

const secondaryStats = [
  ['HP最大値', '34'], ['常備化', '4'], ['財産', '3'],
  ['行動値', '6'], ['戦闘移動', '11m'], ['全力移動', '22m'],
]
const abilities = [['肉体', '6'], ['感覚', '2'], ['精神', '2'], ['社会', '1']]
const combos = [
  { name: '残響', threshold: '100%未満', dice: 6, critical: 8, attack: 14, cost: 5 },
  { name: '残響', threshold: '100%以上', dice: 9, critical: 7, attack: 16, cost: 5 },
]
const lois = [
  { name: '篠宮 葵', positive: '信頼', negative: '不安', state: 'ロイス' },
  { name: '旧市街', positive: '懐旧', negative: '悔悟', state: 'タイタス' },
]
</script>

<template>
  <div class="sheet-theme preview-canvas" :data-mode="mode" :style="theme">
    <div class="theme-preview">
      <div class="theme-controls">
        <label>配色
          <select v-model="palette">
            <option v-for="name in Object.keys(palettes)" :key="name">{{ name }}</option>
          </select>
        </label>
        <label>表示モード
          <select v-model="mode">
            <option value="light">ライト</option>
            <option value="dark">ダーク</option>
          </select>
        </label>
      </div>
      <main class="character-note">
        <header class="character-heading">
          <div>
            <div class="heading-title">
              <h1>雨宮 凪</h1>
              <span class="heading-tab">コードネーム「残響」</span>
            </div>
            <div class="heading-details">
              <p class="heading-meta">ハヌマーン / ブラックドッグ</p>
              <button type="button" class="profile-link" aria-haspopup="dialog"
                @click="profileDialog?.showModal()">プロフィールを開く</button>
            </div>
          </div>
          <ParameterBox class="featured-stat" aria-label="現在の侵蝕率">
            <Parameter title="侵蝕率" :col-span="12"><strong>78<small>%</small></strong></Parameter>
          </ParameterBox>
        </header>

        <ParameterLayout>
          <ParameterBox title="副能力値">
            <Parameter v-for="[label, value] in secondaryStats" :key="label" :title="label" :col-span="2">
              {{ value }}
            </Parameter>
          </ParameterBox>
          <ParameterBox title="能力値">
            <Parameter v-for="[label, value] in abilities" :key="label" :title="label" :col-span="3">
              {{ value }}
            </Parameter>
          </ParameterBox>
        </ParameterLayout>

        <ParameterLayout>
          <div class="table-frame">
            <table>
              <caption>コンボ</caption>
              <thead>
                <tr><th scope="col">名称</th><th scope="col">条件</th><th scope="col">ダイス</th><th scope="col">C値</th><th scope="col">攻撃力</th><th scope="col">侵蝕値</th></tr>
              </thead>
              <tbody>
                <tr v-for="combo in combos" :key="combo.threshold">
                  <th scope="row">{{ combo.name }}</th><td>{{ combo.threshold }}</td><td>{{ combo.dice }}</td>
                  <td>{{ combo.critical }}</td><td>{{ combo.attack }}</td><td>{{ combo.cost }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="table-frame">
            <table>
              <caption>ロイス</caption>
              <thead>
                <tr><th scope="col">対象</th><th scope="col">ポジティブ</th><th scope="col">ネガティブ</th><th scope="col">状態</th></tr>
              </thead>
              <tbody>
                <tr v-for="entry in lois" :key="entry.name">
                  <th scope="row">{{ entry.name }}</th><td>{{ entry.positive }}</td><td>{{ entry.negative }}</td>
                  <td><StatusLabel :accent="entry.state === 'タイタス'">{{ entry.state }}</StatusLabel></td>
                </tr>
              </tbody>
            </table>
          </div>
        </ParameterLayout>
      </main>
    </div>
    <dialog ref="profileDialog" class="profile-sheet" aria-label="雨宮 凪のプロフィール">
      <header class="profile-heading">
        <h2>雨宮 凪のプロフィール</h2>
        <form method="dialog">
          <button type="submit" autofocus>閉じる</button>
        </form>
      </header>
      <ParameterBox class="profile-details" title="基本情報">
        <Parameter v-for="[label, value] in profileDetails" :key="label" :title="label" :col-span="4">
          {{ value }}
        </Parameter>
      </ParameterBox>
      <section>
        <h3>人物像</h3>
        <p>旧市街で暮らす高校生。人前では口数が少ないが、気を許した相手には、街で拾った音の話をよくする。</p>
      </section>
      <section>
        <h3>ストーリー</h3>
        <p>取り壊しが決まった旧駅舎で、止まっていたはずの構内放送を聞いた。その声が行方不明の兄に似ていたことから、夜になると旧市街へ足を運んでいる。</p>
      </section>
    </dialog>
  </div>
</template>

<style scoped>
.preview-canvas {
  box-sizing: border-box;
  min-height: 100vh;
  padding: clamp(0.5rem, 2vw, 1rem);
  background: var(--canvas);
}

.theme-preview {
  --corner-fold: 0.625rem;
  position: relative;
  box-sizing: border-box;
  max-width: 66rem;
  margin: auto;
  padding: clamp(0.625rem, 3vw, 1.5rem);
  background: var(--paper);
  color: var(--ink);
  clip-path: polygon(0 0, calc(100% - var(--corner-fold)) 0, 100% var(--corner-fold), 100% 100%, 0 100%);
  font-family: system-ui, 'Yu Gothic UI', sans-serif;
}

.theme-preview::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: var(--corner-fold);
  height: var(--corner-fold);
  clip-path: polygon(0 0, 100% 100%, 0 100%);
  background: color-mix(in srgb, var(--accent) 24%, var(--paper));
  pointer-events: none;
}

.theme-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  justify-content: flex-end;
  margin-bottom: 0.75rem;
  font-size: 0.875rem;
}

.theme-controls select {
  margin-inline-start: 0.375rem;
  padding: 0.125rem 0.25rem;
  border: 1px solid var(--rule-strong);
  border-radius: 0.25rem;
  background: var(--surface);
  color: var(--ink);
  font: inherit;
}

.theme-controls select:focus-visible {
  outline: 2px solid var(--sheet-focus);
  outline-offset: 2px;
}

.character-note {
  display: grid;
  gap: 0.875rem;
}

.character-heading {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem;
  align-items: center;
  padding: 0.25rem 0 0.625rem;
  border-bottom: 1px solid var(--rule-light);
}

.character-heading h1 {
  margin: 0;
  font-size: clamp(1.5rem, 4vw, 2.125rem);
  line-height: 1.15;
}

.heading-title {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.625rem;
  align-items: baseline;
}

.heading-tab {
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem 0.25rem 0 0;
  background: var(--heading);
  color: var(--accent);
  font-size: 0.75rem;
}

.heading-meta {
  margin: 0.125rem 0;
  color: var(--muted);
  font-size: 0.8125rem;
}

.heading-details {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.125rem 0.75rem;
}

.profile-link {
  padding: 0.125rem 0;
  border: 0;
  background: none;
  color: var(--accent);
  font: inherit;
  font-size: 0.8125rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.profile-sheet {
  box-sizing: border-box;
  width: min(36rem, calc(100% - 1.5rem));
  max-height: calc(100dvh - 1.5rem);
  margin: clamp(0.75rem, 7vh, 4rem) auto auto;
  padding: clamp(1rem, 3vw, 1.5rem);
  overflow: auto;
  border: 0;
  border-radius: 0.125rem 0.25rem 0.25rem 0.25rem;
  background: var(--overlay-surface);
  color: var(--ink);
  box-shadow: 0 0.625rem 2rem #11101f38;
  font-family: system-ui, 'Yu Gothic UI', sans-serif;
}

.profile-sheet::backdrop { background: #11101f48; }

.profile-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule);
}

.profile-heading h2 { margin: 0; font-size: 1.125rem; }
.profile-heading button {
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--rule-strong);
  border-radius: 0.25rem;
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: pointer;
}

.profile-sheet section { margin-top: 0.875rem; }
.profile-details :deep(.parameter__value) { font-size: 0.875rem; }
.profile-sheet h3 { margin: 0 0 0.25rem; font-size: 0.875rem; }
.profile-sheet p { margin: 0; font-size: 0.875rem; line-height: 1.7; }

.profile-link:focus-visible,
.profile-heading button:focus-visible {
  outline: 2px solid var(--sheet-focus);
  outline-offset: 2px;
}

.featured-stat { min-width: 5.5rem; }
.featured-stat strong { color: var(--status-accent); font-size: 1.625rem; }
.featured-stat small { margin-inline-start: 0.125rem; font-size: 0.875rem; }

.table-frame {
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--rule);
  border-radius: 0.125rem 0.25rem 0.25rem 0.25rem;
  background: var(--surface);
}

table { width: 100%; border-collapse: collapse; font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
caption {
  background: var(--heading);
  border-bottom: 1px solid var(--rule);
  padding: 0.1875rem 0.5rem;
  text-align: left;
  font-size: 0.875rem;
  font-weight: 650;
  line-height: 1.25;
}
th, td {
  border: 1px solid var(--rule-light);
  border-inline-color: var(--rule-strong);
  padding: 0.25rem;
  text-align: center;
}
thead { background: var(--subheading); color: var(--muted); font-size: 0.75rem; }
tbody th { text-align: left; }
tr > :first-child { border-inline-start: 0; }
tr > :last-child { border-inline-end: 0; }
tbody tr:last-child > * { border-bottom: 0; }
</style>
