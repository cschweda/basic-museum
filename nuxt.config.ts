export default defineNuxtConfig({
  compatibilityDate: '2026-09-13',
  devtools: { enabled: true },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],

  // Static generation with SSR on, so routes prerender and their data is
  // baked into _payload.json. Do not set ssr: false — that would ship an
  // empty shell and lose the content from the HTML.
  ssr: true,

  routeRules: {
    // Phase 0 builds exactly one page. Without this the deployed root 404s.
    // Deleted in the phase that builds the real landing timeline (Doc 00 §6).
    '/': { redirect: '/code/number-guess' }
  },

  nitro: {
    prerender: {
      crawlLinks: false,
      routes: ['/code/number-guess']
    }
  }
})
