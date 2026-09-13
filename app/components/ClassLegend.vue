<script setup lang="ts">
const forcedOnly = defineModel<boolean>({ required: true })

defineProps<{ forcedCount: number; totalCount: number }>()
</script>

<template>
  <div class="my-6 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
    <h2 class="text-sm font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-400">
      How to read this
    </h2>
    <dl class="mt-2 space-y-1 text-sm">
      <div class="flex gap-2">
        <dt class="w-20 font-mono"><span aria-hidden="true">·</span> shared</dt>
        <dd class="text-neutral-700 dark:text-neutral-300">Substantially the same in every dialect.</dd>
      </div>
      <div class="flex gap-2">
        <dt class="w-20 font-mono"><span aria-hidden="true">▪</span> dialect</dt>
        <dd class="text-neutral-700 dark:text-neutral-300">This dialect's own way of saying the same thing.</dd>
      </div>
      <div class="flex gap-2">
        <dt class="w-20 font-mono"><span aria-hidden="true">█</span> forced</dt>
        <dd class="text-neutral-700 dark:text-neutral-300">Written this way only because the dialect lacked something. This is where the teaching is.</dd>
      </div>
    </dl>

    <label class="mt-4 flex items-center gap-2 text-sm">
      <input
        v-model="forcedOnly"
        type="checkbox"
        class="size-4 rounded border-neutral-400"
      >
      <span>Show only forced lines ({{ forcedCount }} of {{ totalCount }})</span>
    </label>
    <p aria-live="polite" class="sr-only">
      {{ forcedOnly ? `Showing ${forcedCount} forced lines only.` : `Showing all ${totalCount} lines.` }}
    </p>
  </div>
</template>
