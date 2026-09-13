<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <main class="p-8">
    <h1 class="text-2xl font-bold">Track: {{ route.params.track }}</h1>
  </main>
</template>
