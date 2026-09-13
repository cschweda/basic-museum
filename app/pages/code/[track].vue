<script setup lang="ts">
import type { TrackPayload } from '~~/shared/types/track'

const route = useRoute()
const track = route.params.track as string

const { data } = await useAsyncData<TrackPayload>(
  `track-${track}`,
  () => $fetch(`/api/track/${track}`)
)

const forcedOnly = ref(false)

const totalCount = computed(() =>
  data.value?.listings.reduce((n, l) => n + l.lines.length, 0) ?? 0
)
const forcedCount = computed(() =>
  data.value?.listings.reduce((n, l) => n + l.lines.filter(x => x.class === 'forced').length, 0) ?? 0
)

useHead({ title: 'Number Guess — one program, five dialects' })
</script>

<template>
  <main class="mx-auto max-w-5xl px-4 py-10">
    <h1 class="text-3xl font-bold">Number Guess</h1>
    <p class="mt-2 text-lg text-neutral-700 dark:text-neutral-300">
      One program, five dialects, fifteen years. The target is set rather than drawn at random,
      so every listing plays out the same exchange in the same order. What differs is how each
      machine presents it — where the prompt goes, how numbers are spaced, whether the machine
      had lower case to print at all — and every one of those differences is itself a dialect
      fact, annotated below.
    </p>

    <ClassLegend v-model="forcedOnly" :forced-count="forcedCount" :total-count="totalCount" />

    <ListingPanel
      v-for="listing in data?.listings"
      :key="listing.dialect"
      :listing="listing"
      :forced-only="forcedOnly"
    />
  </main>
</template>
