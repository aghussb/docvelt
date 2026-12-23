<script lang="ts">
  import LucideAlertTriangle from '$lib/components/icons/lucide/LucideAlertTriangle.svelte'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideLink from '$lib/components/icons/lucide/LucideLink.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const report = $derived(data.report)

  let activeTab = $state<'broken' | 'orphan'>('broken')
</script>

<svelte:head>
  <title>Kesehatan Docs — .docvelt</title>
</svelte:head>

<UIContainer class="max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
  <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
    <div>
      <a
        href="/"
        class="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-fg-subtle hover:text-fg"
      >
        <LucideArrowLeft class="size-3.5" />
        <span>Kembali ke Beranda</span>
      </a>
      <h1 class="text-2xl font-bold tracking-tight text-fg">Kesehatan Dokumentasi</h1>
      <p class="mt-1 text-sm text-fg-muted">
        Deteksi otomatis link rusak (<code>[[wiki-link]]</code> / relatif) dan halaman tanpa rujukan masuk.
      </p>
    </div>
  </div>

  <!-- Summary Cards -->
  <div class="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
    <div class="rounded-xl border border-border bg-bg-elevated p-4">
      <p class="text-[11px] font-medium text-fg-subtle uppercase">Total Halaman</p>
      <p class="mt-1 text-2xl font-bold text-fg">{report.totalDocs}</p>
    </div>
    <div class="rounded-xl border border-border bg-bg-elevated p-4">
      <p class="text-[11px] font-medium text-fg-subtle uppercase">Total Tautan</p>
      <p class="mt-1 text-2xl font-bold text-fg">{report.totalLinks}</p>
    </div>
    <div class="rounded-xl border border-border bg-bg-elevated p-4">
      <p class="text-[11px] font-medium text-fg-subtle uppercase">Broken Links</p>
      <p
        class={report.brokenLinks.length > 0
          ? 'mt-1 text-2xl font-bold text-amber-500'
          : 'mt-1 text-2xl font-bold text-emerald-500'}
      >
        {report.brokenLinks.length}
      </p>
    </div>
    <div class="rounded-xl border border-border bg-bg-elevated p-4">
      <p class="text-[11px] font-medium text-fg-subtle uppercase">Orphan Docs</p>
      <p class="mt-1 text-2xl font-bold text-fg">{report.orphanDocs.length}</p>
    </div>
  </div>

  <!-- Tabs -->
  <div class="mb-4 flex items-center gap-2 border-b border-border pb-3">
    <button
      type="button"
      onclick={() => (activeTab = 'broken')}
      class={activeTab === 'broken'
        ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-strong'
        : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-fg'}
    >
      <LucideAlertTriangle class="size-3.5" />
      <span>Link Rusak ({report.brokenLinks.length})</span>
    </button>
    <button
      type="button"
      onclick={() => (activeTab = 'orphan')}
      class={activeTab === 'orphan'
        ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-strong'
        : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-fg'}
    >
      <LucideFileText class="size-3.5" />
      <span>Orphan Docs ({report.orphanDocs.length})</span>
    </button>
  </div>

  {#if activeTab === 'broken'}
    {#if report.brokenLinks.length === 0}
      <div
        class="flex flex-col items-center justify-center rounded-2xl border border-border bg-bg-elevated px-6 py-14 text-center"
      >
        <div
          class="mb-3 flex size-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500"
        >
          <LucideCheck class="size-5" />
        </div>
        <p class="text-sm font-semibold text-fg">Semua tautan sehat!</p>
        <p class="mt-1 text-xs text-fg-muted">
          Tidak ditemukan broken wiki-link atau tautan relatif di seluruh koleksi.
        </p>
      </div>
    {:else}
      <div class="space-y-2">
        {#each report.brokenLinks as item, idx (`${item.sourceSlug}-${item.target}-${idx}`)}
          <div
            class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated p-4"
          >
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <a
                  href={`/docs/${item.sourceSlug}`}
                  class="truncate text-sm font-semibold text-fg hover:text-accent-strong"
                >
                  {item.sourceTitle}
                </a>
                <span
                  class="rounded border border-border bg-bg-muted px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle uppercase"
                >
                  {item.kind}
                </span>
              </div>
              <p class="mt-1 flex items-center gap-1.5 font-mono text-xs text-amber-500">
                <LucideLink class="size-3 shrink-0" />
                <span class="truncate">Target tidak ditemukan: {item.target}</span>
              </p>
            </div>

            {#if !data.readOnly}
              <a
                href={`/edit/${item.sourceSlug}`}
                class="shrink-0 rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-medium text-fg transition-colors hover:border-accent-strong hover:text-accent-strong"
              >
                Perbaiki
              </a>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  {:else if report.orphanDocs.length === 0}
    <div
      class="flex flex-col items-center justify-center rounded-2xl border border-border bg-bg-elevated px-6 py-14 text-center"
    >
      <LucideCheck class="mb-2 size-6 text-emerald-500" />
      <p class="text-sm font-semibold text-fg">Tidak ada dokumen yatim!</p>
    </div>
  {:else}
    <div class="grid gap-2 sm:grid-cols-2">
      {#each report.orphanDocs as doc (doc.slug)}
        <a
          href={doc.href}
          class="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated p-3.5 transition-colors hover:border-accent-strong/50 hover:bg-bg-muted/40"
        >
          <div class="min-w-0">
            <div class="truncate text-sm font-semibold text-fg">{doc.title}</div>
            <div class="truncate font-mono text-[11px] text-fg-subtle">content/{doc.slug}.md</div>
          </div>
          <span
            class="shrink-0 rounded-full border border-border bg-bg px-2 py-0.5 text-[10px] text-fg-subtle"
          >
            {doc.collection}
          </span>
        </a>
      {/each}
    </div>
  {/if}
</UIContainer>
