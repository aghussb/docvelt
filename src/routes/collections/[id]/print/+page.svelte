<script lang="ts">
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideDownload from '$lib/components/icons/lucide/LucideDownload.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { renderExcalidrawDiagrams } from '$lib/utils/excalidraw-render'
  import { renderMermaidDiagrams } from '$lib/utils/mermaid-render'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()
  let bookContainer = $state<HTMLElement | null>(null)

  $effect(() => {
    const el = bookContainer
    const isDark = themeStore.mode === 'dark'
    const _count = data.docs.length
    if (!el) return
    void renderMermaidDiagrams(el, isDark)
    void renderExcalidrawDiagrams(el, isDark)
  })
</script>

<svelte:head>
  <title>Buku PDF: {data.collection.title} — .docvelt</title>
</svelte:head>

<UIContainer class="max-w-4xl py-8">
  <div
    class="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4"
  >
    <a
      href={data.collection.href}
      class="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg"
    >
      <LucideArrowLeft class="size-3.5" />
      <span>Kembali ke {data.collection.title}</span>
    </a>

    <button
      type="button"
      onclick={() => window.print()}
      class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent-strong px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
    >
      <LucideDownload class="size-3.5" />
      <span>Cetak / Simpan Buku PDF</span>
    </button>
  </div>

  <!-- Cover Page -->
  <header class="mb-10 border-b border-border pb-8 print:break-after-page">
    <p class="font-mono text-xs font-semibold tracking-wider text-accent-strong uppercase">
      .docvelt • Buku Dokumentasi
    </p>
    <h1 class="mt-2 text-3xl font-bold tracking-tight text-fg">{data.collection.title}</h1>
    {#if data.collection.description}
      <p class="mt-2 text-base text-fg-muted">{data.collection.description}</p>
    {/if}
    <p class="mt-4 font-mono text-xs text-fg-subtle">
      {data.docs.length} halaman • Diekspor {data.printedAt}
    </p>

    <div class="mt-8">
      <h2 class="mb-2 text-xs font-semibold tracking-wider text-fg-subtle uppercase">Daftar Isi</h2>
      <ol class="space-y-1.5 pl-5 text-sm text-fg">
        {#each data.docs as doc, idx (doc.slug)}
          <li>
            <a href={`#book-${idx}`} class="hover:text-accent-strong hover:underline">
              {doc.title}
            </a>
          </li>
        {/each}
      </ol>
    </div>
  </header>

  <!-- All Pages -->
  <div bind:this={bookContainer} class="space-y-12">
    {#each data.docs as doc, idx (doc.slug)}
      <section id={`book-${idx}`} class="print:break-before-page">
        <div class="mb-4 border-b border-border pb-2">
          <p class="font-mono text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
            Bab {idx + 1} • {doc.slug}
          </p>
          <h2 class="mt-1 text-2xl font-bold text-fg">{doc.title}</h2>
        </div>
        <article class="doc-prose">
          {@html doc.html}
        </article>
      </section>
    {/each}
  </div>
</UIContainer>
