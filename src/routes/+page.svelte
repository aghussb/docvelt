<script lang="ts">
  import HomeWorkspaceSection from '$lib/components/pages/home/HomeWorkspaceSection.svelte'

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: '.docvelt',
    description:
      'Dokumentasi lokal modern berbasis SvelteKit 3 dengan editor Markdown split-pane CodeMirror 6.'
  }).replace(/</g, '\\u003c')
</script>

<svelte:head>
  <title>.docvelt — Dokumentasi Lokal & Editor Markdown</title>
  <meta
    name="description"
    content="Aplikasi dokumentasi modern terinspirasi Docus & Nuxt UI Editor, dibangun dengan SvelteKit 3, CodeMirror 6, Tailwind CSS v4, dan penyimpanan file lokal."
  />
  <meta property="og:title" content=".docvelt — Dokumentasi Lokal & Editor Markdown" />
  <meta
    property="og:description"
    content="Dokumentasi berbasis file Markdown di root proyek dengan editor split-pane, syntax highlighting, dan pencarian Pagefind."
  />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="robots" content="index, follow" />
  {@html `<script type="application/ld+json">${jsonLd}<\/script>`}
</svelte:head>

<div>
  <HomeWorkspaceSection />
</div>
