<script setup lang="ts">
import type { TrackListing } from '~~/shared/types/track'

const props = defineProps<{ listing: TrackListing; forcedOnly: boolean }>()

const visible = computed(() =>
  props.forcedOnly ? props.listing.lines.filter(l => l.class === 'forced') : props.listing.lines
)

const verifiedLabel = computed(() => ({
  manual: 'Verified against a primary source',
  emulator: 'Verified by running it',
  pending: 'Unverified — no interpreter yet to confirm it'
}[props.listing.verified]))
</script>

<template>
  <section class="mb-16" :aria-labelledby="`dialect-${listing.dialect}`">
    <header class="mb-4">
      <h2 :id="`dialect-${listing.dialect}`" class="text-xl font-bold">
        {{ listing.name }}
        <span class="font-normal text-neutral-600 dark:text-neutral-400">
          · {{ listing.year }} · {{ listing.machine }}
        </span>
      </h2>
      <p class="mt-1 text-neutral-700 dark:text-neutral-300">{{ listing.axis }}</p>
      <p class="mt-1 text-sm italic text-neutral-600 dark:text-neutral-400">{{ listing.note }}</p>
      <p class="mt-2 text-sm" :class="listing.verified === 'pending' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'">
        {{ verifiedLabel }}<template v-if="listing.sources.length">: {{ listing.sources.join('; ') }}</template>
      </p>
    </header>

    <div class="rounded-lg border border-neutral-200 px-4 py-2 dark:border-neutral-800">
      <ListingLine v-for="line in visible" :key="line.index" :line="line" />
      <p v-if="forcedOnly && visible.length === 0" class="py-3 text-sm text-neutral-600 dark:text-neutral-400">
        No forced lines — this dialect expressed every step on its own terms.
      </p>
    </div>
  </section>
</template>
