<script lang="ts">
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { fade } from 'svelte/transition'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideArrowRight from '$lib/components/icons/lucide/LucideArrowRight.svelte'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()

  let statusFilter = $state<'all' | 'open' | 'done'>('all')
  let collectionFilter = $state('all')
  let query = $state('')
  let comboOpen = $state(false)
  let comboQuery = $state('')
  let comboWrapEl = $state<HTMLElement>()

  const fromParam = $derived.by(() => {
    const raw = page.url.searchParams.get('from') ?? ''
    return raw.startsWith('/docs/') ? raw : null
  })
  const backHref = $derived(fromParam ?? uiStore.lastDocPath)
  const backLabel = $derived(
    fromParam && fromParam !== uiStore.lastDocPath
      ? 'Kembali ke Dokumen'
      : uiStore.lastDocTitle
        ? `Kembali ke ${uiStore.lastDocTitle}`
        : 'Kembali ke Dokumen'
  )

  const selectedCollectionLabel = $derived(
    collectionFilter === 'all'
      ? `Semua Koleksi (${data.collections.length})`
      : (data.collections.find((c) => c.id === collectionFilter)?.title ?? 'Koleksi')
  )

  const filteredCollections = $derived(
    comboQuery.trim()
      ? fuzzyFilter(data.collections, comboQuery, (c) => `${c.title} ${c.id}`)
      : data.collections
  )

  function selectCollection(id: string) {
    collectionFilter = id
    comboOpen = false
    comboQuery = ''
  }

  onClickOutside(
    () => comboWrapEl,
    () => {
      if (comboOpen) {
        comboOpen = false
        comboQuery = ''
      }
    }
  )

  const filteredDocs = $derived.by(() => {
    const q = query.trim().toLowerCase()
    return data.docs
      .filter((d) => collectionFilter === 'all' || d.collectionId === collectionFilter)
      .map((d) => {
        const blocks = d.blocks
          .map((b) => {
            const items = b.items.filter((it) => {
              if (statusFilter === 'open' && it.checked) return false
              if (statusFilter === 'done' && !it.checked) return false
              if (q && !it.text.toLowerCase().includes(q) && !d.title.toLowerCase().includes(q)) {
                return false
              }
              return true
            })
            return { ...b, items }
          })
          .filter((b) => b.items.length > 0)
        return { ...d, blocks }
      })
      .filter((d) => d.blocks.length > 0)
  })
</script>

<svelte:head>
  <title>Dashboard Todo — .docvelt</title>
  <meta
    name="description"
    content="Ringkasan semua daftar tugas ::todo lintas dokumen dan koleksi di .docvelt."
  />
</svelte:head>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && comboOpen) {
      comboOpen = false
      comboQuery = ''
    }
  }}
/>

<UIContainer class="py-8">
  <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-fg">Dashboard Todo</h1>
      <p class="mt-1 text-sm text-fg-muted">
        Ringkasan semua blok <code class="rounded bg-bg-muted px-1.5 py-0.5 font-mono text-xs">
          ::todo
        </code> lintas dokumen dan koleksi.
      </p>
    </div>

    <div class="flex flex-col items-start gap-2 sm:items-end">
      {#if backHref}
        <a
          href={backHref}
          class="inline-flex h-8 max-w-full items-center gap-1.5 rounded-lg border border-border bg-bg-elevated px-2.5 text-xs font-medium text-fg-muted transition-colors hover:border-border-strong hover:bg-bg-muted hover:text-fg"
        >
          <LucideArrowLeft class="size-3.5 shrink-0" />
          <span class="truncate">{backLabel}</span>
        </a>
      {/if}

      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span
          class="rounded-lg border border-border bg-bg-elevated px-3 py-1.5 font-medium text-fg"
        >
          {data.stats.totalDone}/{data.stats.totalTasks} selesai ({data.stats.percent}%)
        </span>
        <span
          class="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-medium text-amber-500"
        >
          {data.stats.totalOpen} belum selesai
        </span>
      </div>
    </div>
  </div>

  <!-- Overall Progress Bar -->
  <div class="mb-6 overflow-hidden rounded-full bg-bg-muted">
    <div
      class={cn(
        'h-2 rounded-full transition-all duration-500 ease-out',
        data.stats.percent === 100 ? 'bg-emerald-500' : 'bg-accent-strong'
      )}
      style={`width: ${data.stats.percent}%`}
    ></div>
  </div>

  <!-- Filters -->
  <div class="mb-6 flex flex-wrap items-center gap-3">
    <div class="relative min-w-52 flex-1">
      <LucideSearch
        class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle"
      />
      <input
        type="text"
        bind:value={query}
        placeholder="Cari tugas atau judul dokumen..."
        class="h-9 w-full rounded-lg border border-border bg-bg-elevated pr-3 pl-9 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
      />
    </div>

    <div class="inline-flex rounded-lg border border-border bg-bg-muted p-0.5">
      {#each [{ id: 'all', label: 'Semua' }, { id: 'open', label: 'Belum' }, { id: 'done', label: 'Selesai' }] as tab (tab.id)}
        <button
          type="button"
          onclick={() => (statusFilter = tab.id as 'all' | 'open' | 'done')}
          class={cn(
            'cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors',
            statusFilter === tab.id ? 'bg-bg text-fg shadow-xs' : 'text-fg-muted hover:text-fg'
          )}
        >
          {tab.label}
        </button>
      {/each}
    </div>

    {#if data.collections.length > 1}
      <div class="relative" bind:this={comboWrapEl}>
        <button
          type="button"
          onclick={() => {
            comboOpen = !comboOpen
            if (!comboOpen) comboQuery = ''
          }}
          aria-haspopup="listbox"
          aria-expanded={comboOpen}
          aria-label="Filter koleksi"
          class={cn(
            'inline-flex h-9 max-w-60 cursor-pointer items-center justify-between gap-2 rounded-lg border bg-bg-elevated px-3 text-xs font-medium text-fg transition-colors hover:border-border-strong',
            comboOpen ? 'border-accent-strong' : 'border-border'
          )}
        >
          <span class="flex min-w-0 items-center gap-1.5">
            <LucideFolder class="size-3.5 shrink-0 text-emerald-500" />
            <span class="truncate">{selectedCollectionLabel}</span>
          </span>
          <LucideChevronDown
            class={cn(
              'size-3.5 shrink-0 text-fg-subtle transition-transform duration-150',
              comboOpen && 'rotate-180'
            )}
          />
        </button>

        {#if comboOpen}
          <div
            transition:fade={{ duration: 120 }}
            role="listbox"
            aria-label="Pilih koleksi dokumen"
            class="absolute top-full right-0 z-50 mt-1.5 w-64 overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-xl backdrop-blur-md"
          >
            <div class="relative flex items-center border-b border-border/70 px-2.5 py-2">
              <LucideSearch class="pointer-events-none absolute left-4 size-3.5 text-fg-subtle" />
              <input
                type="text"
                bind:value={comboQuery}
                placeholder="Cari koleksi..."
                aria-label="Cari koleksi dokumen"
                class="h-7 w-full rounded-md border border-border bg-bg pr-7 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
              />
              {#if comboQuery}
                <button
                  type="button"
                  onclick={() => (comboQuery = '')}
                  aria-label="Hapus pencarian koleksi"
                  class="absolute right-4 cursor-pointer rounded p-0.5 text-fg-subtle hover:bg-bg-muted hover:text-fg"
                >
                  <LucideX class="size-3" />
                </button>
              {/if}
            </div>

            <div class="max-h-60 p-1">
              <UIScrollArea class="max-h-56">
                {#if !comboQuery.trim()}
                  <button
                    type="button"
                    role="option"
                    aria-selected={collectionFilter === 'all'}
                    onclick={() => selectCollection('all')}
                    class={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                      collectionFilter === 'all'
                        ? 'bg-emerald-500/12 font-semibold text-emerald-500'
                        : 'text-fg hover:bg-bg-muted'
                    )}
                  >
                    <span>Semua Koleksi ({data.collections.length})</span>
                    {#if collectionFilter === 'all'}
                      <LucideCheck class="size-3.5 shrink-0" />
                    {/if}
                  </button>
                {/if}

                {#if filteredCollections.length === 0}
                  <p class="px-3 py-4 text-center text-[11px] text-fg-subtle">
                    Koleksi tidak ditemukan
                  </p>
                {:else}
                  {#each filteredCollections as col (col.id)}
                    <button
                      type="button"
                      role="option"
                      aria-selected={collectionFilter === col.id}
                      onclick={() => selectCollection(col.id)}
                      class={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                        collectionFilter === col.id
                          ? 'bg-emerald-500/12 font-semibold text-emerald-500'
                          : 'text-fg hover:bg-bg-muted'
                      )}
                    >
                      <span class="truncate">{col.title}</span>
                      {#if collectionFilter === col.id}
                        <LucideCheck class="size-3.5 shrink-0" />
                      {/if}
                    </button>
                  {/each}
                {/if}
              </UIScrollArea>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  </div>

  {#if filteredDocs.length === 0}
    <div class="rounded-2xl border border-dashed border-border bg-bg-elevated p-10 text-center">
      <p class="text-sm font-medium text-fg">Tidak ada daftar todo yang cocok</p>
      <p class="mt-1 text-xs text-fg-muted">
        Tambahkan blok <code class="font-mono">::todo&#123;title="..."&#125;</code> di dokumen untuk menampilkannya
        di sini.
      </p>
    </div>
  {:else}
    <div class="grid gap-4 md:grid-cols-2">
      {#each filteredDocs as doc (doc.slug)}
        <section
          class="flex flex-col rounded-2xl border border-border bg-bg-elevated p-4 transition-colors hover:border-border-strong"
        >
          <div class="mb-3 flex items-start justify-between gap-3">
            <div class="min-w-0">
              <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                {doc.collectionName}
              </span>
              <h2 class="truncate text-sm font-semibold text-fg">{doc.title}</h2>
            </div>
            <a
              href={`/docs/${doc.slug}`}
              class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-bg-muted/60 px-2.5 py-1 text-[11px] font-medium text-fg transition-colors hover:bg-bg-muted"
            >
              <span>Buka</span>
              <LucideArrowRight class="size-3" />
            </a>
          </div>

          <div class="mb-3 flex items-center gap-2">
            <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-bg-muted">
              <div
                class={cn(
                  'h-full rounded-full transition-all duration-300',
                  doc.total > 0 && doc.done === doc.total ? 'bg-emerald-500' : 'bg-accent-strong'
                )}
                style={`width: ${doc.total > 0 ? Math.round((doc.done / doc.total) * 100) : 0}%`}
              ></div>
            </div>
            <span class="font-mono text-[11px] text-fg-subtle">{doc.done}/{doc.total}</span>
          </div>

          <div class="space-y-3">
            {#each doc.blocks as block (block.title)}
              <div class="rounded-xl border border-border/80 bg-bg/60 p-3">
                <p class="mb-2 text-xs font-semibold text-fg">{block.title}</p>
                <ul class="space-y-1.5">
                  {#each block.items as item (item.text)}
                    <li class="flex items-start gap-2 text-xs">
                      <span
                        class={cn(
                          'mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded border',
                          item.checked
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-border-strong bg-bg'
                        )}
                      >
                        {#if item.checked}
                          <LucideCheck class="size-3" />
                        {/if}
                      </span>
                      <span class={cn(item.checked ? 'text-fg-subtle line-through' : 'text-fg')}>
                        {item.text}
                      </span>
                    </li>
                  {/each}
                </ul>
              </div>
            {/each}
          </div>
        </section>
      {/each}
    </div>
  {/if}
</UIContainer>
