<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, shallowRef } from 'vue'

const { lang } = useData()

const zh = computed(() => lang.value === 'zh-CN')

const fixed = shallowRef(false)

const rule = 'no-explicit-void-return-type'
</script>

<template>
  <div
    class="w-full max-w-[30rem] overflow-hidden rounded-2xl border border-solid border-[#393951] bg-[#1e1e32] text-left [font:0.875rem_var(--vp-font-family-mono)] text-[#eae9ff] shadow-[0_16px_40px_-16px_rgb(35_27_106_/_35%)]"
  >
    <div
      class="flex items-center justify-between gap-2.5 border-b border-b-solid border-[#393951] px-4.5 py-3.5"
    >
      <span class="flex items-center gap-2.5"
        ><b class="text-[#7ecaff]">TS</b> client.ts</span
      >
      <div
        class="flex items-center rounded-lg bg-[#131323] p-[3px] [font:500_0.8125rem_var(--vp-font-family-base)] text-[#c0bfd6]"
      >
        <button
          type="button"
          class="rounded-md px-3 py-1 aria-pressed:bg-[#494868] aria-pressed:text-white"
          :aria-pressed="!fixed"
          @click="fixed = false"
        >
          {{ zh ? '修复前' : 'Before' }}
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-1 aria-pressed:bg-[#494868] aria-pressed:text-white"
          :aria-pressed="fixed"
          @click="fixed = true"
        >
          {{ zh ? '修复后' : 'After' }}
        </button>
      </div>
    </div>
    <pre
      class="overflow-auto whitespace-pre py-6 text-[clamp(0.75rem,1.45vw,1rem)] leading-[2] [counter-reset:line]"
      aria-live="polite"
    ><code><span><span class="text-[#d3a6ff]">function</span> <span class="text-[#8fd3ff]">disconnect</span>()<span v-if="!fixed" class="bg-[#582f46] text-[#ffabb8] underline decoration-wavy decoration-[#ff889c] underline-offset-4">: void</span> {</span>
<span>  socket.<span class="text-[#8fd3ff]">close</span>()</span>
<span>  cache.<span class="text-[#8fd3ff]">clear</span>()</span>
<span>}</span></code></pre>
    <a
      class="flex items-center gap-2.5 border-t border-t-solid border-[#393951] px-4.5 py-4 text-[0.8125rem] text-[#d2d1e7] hover:text-white"
      :href="withBase((zh ? '/zh' : '') + '/rules/' + rule)"
    >
      <span
        class="w-5 rounded-full text-center font-bold leading-5 text-[#1e1e32]"
        :class="fixed ? 'bg-[#8cffdc]' : 'bg-[#ffabb8]'"
        aria-hidden="true"
        >{{ fixed ? '✓' : '!' }}</span
      >
      {{ rule }}
      <span class="vpi-arrow-right ml-auto" />
    </a>
  </div>
</template>

<style scoped>
code > span::before {
  --uno: inline-block w-[2.8em] pr-[1.2em] text-right text-[#9492b0];
  counter-increment: line;
  content: counter(line);
}
</style>
