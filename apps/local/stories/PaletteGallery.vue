<script setup lang="ts">
import Parameter from '../../../sheet-kit/common/ui/Parameter.vue'
import ParameterBox from '../../../sheet-kit/common/ui/ParameterBox.vue'
import { paletteProperties, palettes, type PaletteName } from '../src/layouts/sheet-palettes'
import '../src/css/sheet-theme.css'

const names = Object.keys(palettes) as PaletteName[]
const modes = { light: 'ライト', dark: 'ダーク' } as const
const tokens = {
  '--canvas': 'ページ背景',
  '--paper': 'シートの地',
  '--heading': '見出し',
  '--ink': '文字',
  '--accent': '差し色',
  '--status-accent': '状態の強調',
} as const
</script>

<template>
  <main class="gallery">
    <h1>カラーパレット</h1>
    <section v-for="name in names" :key="name" class="palette">
      <h2>{{ name }}</h2>
      <div class="palette__pair">
        <section v-for="(label, mode) in modes" :key="mode" class="sheet-theme sample"
          :data-mode="mode" :style="paletteProperties(name, mode)">
          <h3>{{ label }}</h3>
          <ParameterBox title="ステータス">
            <Parameter title="HP" :col-span="4">34</Parameter>
            <Parameter title="行動値" :col-span="4">6</Parameter>
            <Parameter title="侵蝕率" :col-span="4"><span class="status-value">78%</span></Parameter>
          </ParameterBox>
          <dl class="swatches">
            <div v-for="(value, token) in paletteProperties(name, mode)" :key="token">
              <dt><span class="swatch" :style="{ backgroundColor: value }" aria-hidden="true" />{{ tokens[token] }}</dt>
              <dd><code>{{ value }}</code></dd>
            </div>
          </dl>
        </section>
      </div>
    </section>
  </main>
</template>

<style scoped>
.gallery {
  display: grid;
  max-width: 66rem;
  margin-inline: auto;
  gap: 0.875rem;
  font-family: system-ui, 'Yu Gothic UI', sans-serif;
}

h1, h2, h3 { margin: 0; line-height: 1.25; }
h1 { font-size: 1.375rem; }
h2 { margin-bottom: 0.375rem; font-size: 1rem; }
h3 { border-inline-start: 2px solid var(--accent); padding-inline-start: 0.375rem; font-size: 0.8125rem; }

.palette__pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 0.375rem;
}

.sample {
  display: grid;
  min-width: 0;
  gap: 0.375rem;
  padding: 0.5rem;
  border: 1px solid var(--rule);
  border-radius: 0.375rem;
  background: var(--paper);
  color: var(--ink);
}

.status-value { color: var(--status-accent); }

.swatches {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(4rem, 1fr));
  gap: 0.25rem;
  margin: 0;
  font-size: 0.75rem;
}

.swatches dd { margin: 0; color: var(--muted); }
.swatch {
  display: block;
  height: 0.5rem;
  margin-bottom: 0.125rem;
  border: 1px solid var(--rule);
  border-radius: 0.125rem;
}
</style>
