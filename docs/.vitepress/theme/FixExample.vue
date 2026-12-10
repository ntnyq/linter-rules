<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, shallowRef } from 'vue'

const { lang } = useData()

const zh = computed(() => lang.value === 'zh-CN')

const fixed = shallowRef(false)

const rule = 'no-explicit-void-return-type'
</script>

<template>
  <div class="example">
    <div class="toolbar">
      <span class="file"><b>TS</b> client.ts</span>
      <div class="switch">
        <button
          type="button"
          :aria-pressed="!fixed"
          @click="fixed = false"
        >
          {{ zh ? '修复前' : 'Before' }}
        </button>
        <button
          type="button"
          :aria-pressed="fixed"
          @click="fixed = true"
        >
          {{ zh ? '修复后' : 'After' }}
        </button>
      </div>
    </div>
    <pre
      aria-live="polite"
    ><code><span class="line"><span class="keyword">function</span> <span class="call">disconnect</span>()<span v-if="!fixed" class="annotation">: void</span> {</span>
<span class="line">  socket.<span class="call">close</span>()</span>
<span class="line">  cache.<span class="call">clear</span>()</span>
<span class="line">}</span></code></pre>
    <a :href="withBase((zh ? '/zh' : '') + '/rules/' + rule)">
      <span
        :class="{ fixed }"
        aria-hidden="true"
        >{{ fixed ? '✓' : '!' }}</span
      >
      {{ rule }}
      <span class="vpi-arrow-right" />
    </a>
  </div>
</template>

<style scoped>
.example {
  width: 100%;
  max-width: 30rem;
  overflow: hidden;
  border: 1px solid #393951;
  border-radius: 1rem;
  background: #1e1e32;
  box-shadow: 0 16px 40px -16px rgb(35 27 106 / 35%);
  color: #eae9ff;
  text-align: left;
  font: 0.875rem var(--vp-font-family-mono);
}

.toolbar,
.file,
.switch,
a {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.toolbar {
  justify-content: space-between;
  padding: 0.875rem 1.125rem;
  border-bottom: 1px solid #393951;
}

.file b {
  color: #7ecaff;
}

.switch {
  gap: 0;
  padding: 3px;
  border-radius: 0.5rem;
  background: #131323;
  font: 500 0.8125rem var(--vp-font-family-base);
  color: #c0bfd6;
}

button {
  padding: 0.25rem 0.75rem;
  border-radius: 0.375rem;
}

button[aria-pressed='true'] {
  background: #494868;
  color: white;
}

pre {
  padding: 1.5rem 0;
  font-size: clamp(0.75rem, 1.45vw, 1rem);
  line-height: 2;
  overflow: auto;
  counter-reset: line;
}

.line {
  white-space: pre;
}

.line::before {
  display: inline-block;
  width: 2.8em;
  padding-right: 1.2em;
  text-align: right;
  color: #9492b0;
  counter-increment: line;
  content: counter(line);
}

.keyword {
  color: #d3a6ff;
}

.call {
  color: #8fd3ff;
}

.annotation {
  background: #582f46;
  color: #ffabb8;
  text-decoration: underline wavy #ff889c;
  text-underline-offset: 4px;
}

a {
  padding: 1rem 1.125rem;
  border-top: 1px solid #393951;
  font-size: 0.8125rem;
  color: #d2d1e7;
}

a:hover {
  color: white;
}

a span:first-child {
  width: 1.25rem;
  border-radius: 50%;
  text-align: center;
  font-weight: 700;
  line-height: 1.25rem;
  background: #ffabb8;
  color: #1e1e32;
}

a span.fixed {
  background: #8cffdc;
}

a span:last-child {
  margin-left: auto;
}
</style>
