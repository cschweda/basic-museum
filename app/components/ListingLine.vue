<script setup lang="ts">
import type { TrackLine } from '~~/shared/types/track'

const props = defineProps<{ line: TrackLine }>()

// shared recedes by weight, never by dropping below 4.5:1 contrast.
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
        class="select-none text-neutral-400 dark:text-neutral-500"
        :title="`${line.class} line`"
        aria-hidden="true"
      >{{ marker }}</span>
      <code :class="weight" class="whitespace-pre">{{ line.text }}</code>
    </div>
    <p class="mt-1 text-sm text-neutral-700 md:mt-0 dark:text-neutral-300">
      <span class="sr-only">{{ line.class }} line. </span>{{ line.note }}
    </p>
  </div>
</template>
