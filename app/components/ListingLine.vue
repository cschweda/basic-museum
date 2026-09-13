<script setup lang="ts">
import type { TrackLine } from '~~/shared/types/track'

const props = defineProps<{ line: TrackLine }>()

// What actually separates the three classes, measured rather than assumed:
// `font-normal` (400) and `font-medium` (500) render BYTE-IDENTICAL in this
// monospace stack -- Menlo/SF Mono ship no Medium face, so the browser
// collapses 500 onto 400. `shared` therefore does NOT recede from `dialect`
// by weight; that boundary is carried by colour and by the marker glyph
// below, which makes the marker load-bearing for WCAG 1.4.1 (Use of Colour)
// rather than decorative. Do not remove it as redundant.
// Weight does real work at exactly one boundary, `dialect` vs `forced`
// (500 -> 600 is a +34% ink jump), where the two share a colour.
// Every class stays above 4.5:1 in both themes regardless.
const weight = computed(() => ({
  shared: 'font-normal text-neutral-600 dark:text-neutral-400',
  dialect: 'font-medium text-neutral-900 dark:text-neutral-100',
  forced: 'font-semibold text-neutral-900 dark:text-neutral-100'
}[props.line.class]))

const marker = computed(() => ({ shared: '·', dialect: '▪', forced: '█' }[props.line.class]))
</script>

<template>
  <div class="grid gap-x-6 border-t border-neutral-200 py-1.5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] dark:border-neutral-800">
    <div class="flex gap-3 font-mono text-sm">
      <span
        class="select-none text-neutral-500 dark:text-neutral-400"
        aria-hidden="true"
      >{{ marker }}</span>
      <code :class="weight" class="whitespace-pre">{{ line.text }}</code>
    </div>
    <p class="mt-1 text-sm text-neutral-700 md:mt-0 dark:text-neutral-300">
      <span class="sr-only">{{ line.class }} line. </span>{{ line.note }}
    </p>
  </div>
</template>
