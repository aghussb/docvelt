<script lang="ts">
  import { page } from '$app/state'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
</script>

<svelte:head>
  <title>{page.status} — docvelt</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div>
  <UIContainer
    el="section"
    class="flex min-h-[65vh] flex-col items-center justify-center py-20 text-center"
  >
    <p class="font-mono text-sm font-semibold text-accent-strong">Error {page.status}</p>
    <h1 class="mt-2 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
      {page.status === 404 ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'}
    </h1>
    <p class="mt-3 max-w-md text-sm text-fg-muted">
      {page.error?.message || 'Halaman dokumentasi yang Anda cari tidak tersedia.'}
    </p>
    <a
      href="/docs/index"
      class="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-accent-strong px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 motion-reduce:transition-none dark:bg-accent dark:text-white"
    >
      <LucideArrowLeft class="size-4" />
      <span>Kembali ke Dokumentasi</span>
    </a>
  </UIContainer>
</div>
