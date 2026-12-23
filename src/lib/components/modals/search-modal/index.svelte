<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/state'
  import { Debounced, onClickOutside } from 'runed'
  import { fade, scale } from 'svelte/transition'
  import { apiSearchDocs } from '$lib/api/docs'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocListItem } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  interface PagefindResultItem {
    url: string
    excerpt: string
    meta?: { title?: string }
  }

  interface PagefindInstance {
    init?: () => Promise<void>
    search: (query: string) => Promise<{
      results: Array<{ data: () => Promise<PagefindResultItem> }>
    }>
  }

  let panelRef = $state<HTMLElement>()
  let inputRef = $state<HTMLInputElement>()
  let query = $state('')
  const debouncedQuery = new Debounced(() => query, 220)

  let results = $state<DocListItem[]>([])
  let selectedTag = $state<string | null>(null)
  let loading = $state(false)

  const availableTags = $derived(
    Array.from(new Set(results.flatMap((item) => item.tags ?? []))).sort()
  )
  const visibleResults = $derived(
    selectedTag ? results.filter((item) => (item.tags ?? []).includes(selectedTag!)) : results
  )
  let sourceLabel = $state<'pagefind' | 'live'>('live')
  const readOnly = $derived(Boolean(page.data.readOnly))
  let activeIndex = $state(0)
  let pagefindApi: PagefindInstance | null = null
  let pagefindChecked = false

  onClickOutside(
    () => panelRef,
    () => {
      if (uiStore.searchOpen) uiStore.closeSearch()
    }
  )

  async function tryLoadPagefind(): Promise<PagefindInstance | null> {
    if (pagefindChecked) return pagefindApi
    pagefindChecked = true
    try {
      const path = '/pagefind/pagefind.js'
      const mod = (await import(/* @vite-ignore */ path)) as PagefindInstance
      if (typeof mod?.search === 'function') {
        if (typeof mod.init === 'function') await mod.init()
        pagefindApi = mod
        return mod
      }
    } catch {
      // Pagefind index not built yet (e.g. dev mode) -> fallback to live API search
    }
    return null
  }

  function stripHtml(text: string): string {
    return text.replace(/<[^>]+>/g, '').trim()
  }

  function urlToSlug(url: string): string {
    const cleaned = url
      .replace(/^\/docs\/?/, '')
      .replace(/\/$/, '')
      .replace(/\.html$/, '')
    return cleaned || 'index'
  }

  $effect(() => {
    if (uiStore.searchOpen) {
      queueMicrotask(() => inputRef?.focus())
    } else {
      query = ''
      selectedTag = null
      activeIndex = 0
    }
  })

  $effect(() => {
    if (!uiStore.searchOpen) return
    const q = debouncedQuery.current.trim()
    const controller = new AbortController()
    let cancelled = false

    loading = true

    ;(async () => {
      try {
        if (q.length > 0) {
          const pf = await tryLoadPagefind()
          if (pf && !cancelled) {
            const pfRes = await pf.search(q)
            const items = await Promise.all(pfRes.results.slice(0, 15).map((r) => r.data()))
            if (!cancelled) {
              results = items.map((item) => ({
                slug: urlToSlug(item.url),
                title: item.meta?.title ?? urlToSlug(item.url),
                description: '',
                excerpt: stripHtml(item.excerpt)
              }))
              sourceLabel = 'pagefind'
              activeIndex = 0
              loading = false
              return
            }
          }
        }

        if (readOnly) {
          if (!cancelled) {
            results = []
            sourceLabel = 'pagefind'
            activeIndex = 0
            loading = false
          }
          return
        }

        const res = await apiSearchDocs(q, controller.signal)
        if (!cancelled && res.success) {
          let nextResults = res.data
          // Fuzzy fallback if exact server substring search returned nothing
          if (q.length > 0 && nextResults.length === 0) {
            const allRes = await apiSearchDocs('', controller.signal)
            if (!cancelled && allRes.success) {
              nextResults = fuzzyFilter(
                allRes.data,
                q,
                (item) => `${item.title} ${item.slug} ${item.description} ${item.excerpt}`
              )
            }
          } else if (q.length > 0) {
            nextResults = fuzzyFilter(
              nextResults,
              q,
              (item) => `${item.title} ${item.slug} ${item.description}`
            )
          }
          results = nextResults
          sourceLabel = 'live'
          activeIndex = 0
        }
      } catch {
        // Ignore aborted requests
      } finally {
        if (!cancelled) loading = false
      }
    })()

    return () => {
      cancelled = true
      controller.abort()
    }
  })

  function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }

  function splitHighlightParts(
    text: string,
    rawQuery: string
  ): Array<{ text: string; match: boolean }> {
    const tokens = Array.from(
      new Set(
        rawQuery
          .trim()
          .split(/\s+/)
          .filter((t) => t.length > 0)
      )
    )
    if (tokens.length === 0) return [{ text, match: false }]

    const regex = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi')
    const parts: Array<{ text: string; match: boolean }> = []
    let lastIndex = 0

    for (const m of text.matchAll(regex)) {
      if (m.index === undefined) continue
      if (m.index > lastIndex) {
        parts.push({ text: text.slice(lastIndex, m.index), match: false })
      }
      parts.push({ text: m[0], match: true })
      lastIndex = m.index + m[0].length
    }

    if (lastIndex < text.length) {
      parts.push({ text: text.slice(lastIndex), match: false })
    }
    return parts
  }

  function selectResult(item: DocListItem) {
    const q = query.trim()
    uiStore.closeSearch()
    const base = item.slug === 'index' ? '/docs/index' : `/docs/${item.slug}`
    const target = q ? `${base}?highlight=${encodeURIComponent(q)}` : base
    goto(target)
  }

  function handleInputKeydown(event: KeyboardEvent) {
    if (visibleResults.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      activeIndex = (activeIndex + 1) % visibleResults.length
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      activeIndex = (activeIndex - 1 + visibleResults.length) % visibleResults.length
    } else if (event.key === 'Enter' && visibleResults[activeIndex]) {
      event.preventDefault()
      selectResult(visibleResults[activeIndex])
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (uiStore.searchOpen) {
        uiStore.closeSearch()
      } else {
        uiStore.openSearch()
      }
    } else if (uiStore.searchOpen && e.key === 'Escape') {
      uiStore.closeSearch()
    }
  }}
/>

{#if uiStore.searchOpen}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh] backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian dokumentasi"
      class="flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-2xl"
    >
      <div class="flex items-center gap-3 border-b border-border px-4 py-3">
        <LucideSearch class="size-4 shrink-0 text-fg-subtle" />
        <input
          bind:this={inputRef}
          bind:value={query}
          onkeydown={handleInputKeydown}
          type="text"
          placeholder="Cari judul atau isi dokumentasi..."
          class="w-full bg-transparent text-sm text-fg placeholder:text-fg-subtle focus:outline-none"
        />
        {#if loading}
          <LucideLoaderCircle class="size-4 shrink-0 text-fg-subtle motion-safe:animate-spin" />
        {/if}
        <button
          type="button"
          onclick={() => uiStore.closeSearch()}
          aria-label="Tutup pencarian"
          class="cursor-pointer rounded-md p-1 text-fg-subtle transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      {#if availableTags.length > 0}
        <div
          class="flex flex-wrap items-center gap-1.5 border-b border-border bg-bg-muted/30 px-4 py-2"
        >
          <LucideTag class="size-3 shrink-0 text-fg-subtle" />
          {#each availableTags as tag (tag)}
            <button
              type="button"
              onclick={() => {
                selectedTag = selectedTag === tag ? null : tag
                activeIndex = 0
              }}
              class={cn(
                'cursor-pointer rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors motion-reduce:transition-none',
                selectedTag === tag
                  ? 'border-accent-strong bg-accent-soft text-accent-strong'
                  : 'border-border bg-bg text-fg-muted hover:text-fg'
              )}
            >
              {tag}
            </button>
          {/each}
          {#if selectedTag}
            <button
              type="button"
              onclick={() => (selectedTag = null)}
              class="ml-auto cursor-pointer text-[11px] text-fg-subtle hover:text-fg"
            >
              Reset
            </button>
          {/if}
        </div>
      {/if}

      <UIScrollArea class="max-h-[50vh] flex-1 p-2">
        {#if visibleResults.length === 0 && !loading}
          <div class="px-4 py-10 text-center text-sm text-fg-subtle">
            Tidak ada dokumen yang cocok dengan "{query}".
          </div>
        {:else}
          <ul class="space-y-1">
            {#each visibleResults as item, index (item.slug)}
              <li>
                <button
                  type="button"
                  onclick={() => selectResult(item)}
                  onmouseenter={() => (activeIndex = index)}
                  class={cn(
                    'flex w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors motion-reduce:transition-none',
                    activeIndex === index
                      ? 'bg-accent-soft text-accent-strong'
                      : 'text-fg hover:bg-bg-muted'
                  )}
                >
                  <LucideFileText class="mt-0.5 size-4 shrink-0 opacity-75" />
                  <div class="min-w-0 flex-1">
                    <div class="truncate text-sm font-medium">
                      {#each splitHighlightParts(item.title, query) as part, pi (pi)}
                        {#if part.match}
                          <mark
                            class="rounded bg-yellow-300 px-0.5 font-semibold text-zinc-950 dark:bg-yellow-400 dark:text-zinc-950"
                          >
                            {part.text}
                          </mark>
                        {:else}{part.text}{/if}
                      {/each}
                    </div>
                    {#if item.excerpt}
                      <p class="mt-0.5 line-clamp-2 text-xs text-fg-muted">
                        {#each splitHighlightParts(item.excerpt, query) as part, pi (pi)}
                          {#if part.match}
                            <mark
                              class="rounded bg-yellow-300 px-0.5 font-semibold text-zinc-950 dark:bg-yellow-400 dark:text-zinc-950"
                            >
                              {part.text}
                            </mark>
                          {:else}{part.text}{/if}
                        {/each}
                      </p>
                    {/if}
                  </div>
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </UIScrollArea>

      <div
        class="flex items-center justify-between border-t border-border bg-bg-muted/50 px-4 py-2 text-[11px] text-fg-subtle"
      >
        <div class="flex items-center gap-3">
          <span>↑↓ Navigasi</span>
          <span>↵ Buka</span>
          <span>Esc Tutup</span>
        </div>
        <span class="rounded bg-bg px-1.5 py-0.5 font-mono text-[10px] border border-border">
          {sourceLabel === 'pagefind' ? 'Pagefind Index' : 'Live Search'}
        </span>
      </div>
    </div>
  </div>
{/if}
