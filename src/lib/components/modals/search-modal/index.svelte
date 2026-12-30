<script lang="ts">
  import { goto } from '$app/navigation'
  import { Debounced, onClickOutside } from 'runed'
  import { fade, scale } from 'svelte/transition'
  import { apiSearchDocs } from '$lib/api/docs'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { recentDocsStore } from '$lib/stores/recent.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocListItem } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'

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
  const debouncedQuery = new Debounced(() => query, 120)

  const TAG_PREVIEW_LIMIT = 6
  let results = $state<DocListItem[]>([])
  let allDocsCache = $state<DocListItem[]>([])
  let lastMatchedQuery = $state('')
  let selectedTag = $state<string | null>(null)
  let selectedCollection = $state<string | null>(null)
  let showAllTags = $state(false)
  let loading = $state(false)

  const availableCollections = $derived(
    Array.from(new Set(allDocsCache.map((item) => item.slug.split('/')[0]).filter(Boolean))).sort()
  )
  const availableTags = $derived.by(() => {
    const counts = new Map<string, number>()
    for (const item of allDocsCache) {
      for (const tag of item.tags ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag)
  })
  const visibleTags = $derived.by(() => {
    if (showAllTags || availableTags.length <= TAG_PREVIEW_LIMIT) return availableTags
    const top = availableTags.slice(0, TAG_PREVIEW_LIMIT)
    if (selectedTag && !top.includes(selectedTag))
      return [selectedTag, ...top.slice(0, TAG_PREVIEW_LIMIT - 1)]
    return top
  })
  const hiddenTagCount = $derived(Math.max(0, availableTags.length - visibleTags.length))
  const visibleResults = $derived(
    results.filter((item) => {
      if (selectedTag && !(item.tags ?? []).includes(selectedTag)) return false
      if (selectedCollection && item.slug.split('/')[0] !== selectedCollection) return false
      return true
    })
  )
  let sourceLabel = $state<'pagefind' | 'live'>('live')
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

  function strictFilterDocs(pool: DocListItem[], rawQuery: string): DocListItem[] {
    const tokens = rawQuery.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (tokens.length === 0) return pool
    return pool
      .map((item) => {
        const title = item.title.toLowerCase()
        const slug = item.slug.toLowerCase()
        const tags = (item.tags ?? []).join(' ').toLowerCase()
        const desc = item.description.toLowerCase()
        const excerpt = item.excerpt.toLowerCase()
        const haystack = `${title} ${slug} ${tags} ${desc} ${excerpt}`
        if (!tokens.every((t) => haystack.includes(t))) return null
        let score = 0
        for (const t of tokens) {
          if (title === t) score += 100
          else if (title.startsWith(t)) score += 60
          else if (title.includes(t)) score += 40
          else if (slug.includes(t)) score += 25
          else if (tags.includes(t)) score += 20
          else if (desc.includes(t)) score += 10
          else score += 5
        }
        return { item, score }
      })
      .filter((entry): entry is { item: DocListItem; score: number } => entry !== null)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item)
  }

  function filterCachedDocs(rawQuery: string): DocListItem[] {
    return strictFilterDocs(allDocsCache, rawQuery)
  }

  $effect(() => {
    if (uiStore.searchOpen) {
      queueMicrotask(() => inputRef?.focus())
      // Preload lightweight full index once on open for 0ms instant filtering
      void apiSearchDocs('').then((res) => {
        if (res.success && uiStore.searchOpen) {
          allDocsCache = res.data
          if (!query.trim()) {
            results = res.data
            lastMatchedQuery = ''
          } else if (lastMatchedQuery !== query.trim()) {
            results = filterCachedDocs(query)
            activeIndex = 0
          }
        }
      })
    } else {
      query = ''
      lastMatchedQuery = ''
      selectedTag = null
      selectedCollection = null
      showAllTags = false
      activeIndex = 0
    }
  })

  // When modal opens, preload full lightweight index once (0ms instant filtering, zero flicker)
  $effect(() => {
    if (!uiStore.searchOpen) return
    const liveQ = query.trim()
    if (allDocsCache.length > 0) {
      loading = false
      if (!liveQ) {
        results = allDocsCache
        lastMatchedQuery = ''
      } else {
        results = filterCachedDocs(liveQ)
        lastMatchedQuery = liveQ
      }
      activeIndex = 0
      return
    }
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
            if (!cancelled && query.trim() === q) {
              results = items.map((item) => ({
                slug: urlToSlug(item.url),
                title: item.meta?.title ?? urlToSlug(item.url),
                description: '',
                excerpt: stripHtml(item.excerpt)
              }))
              lastMatchedQuery = q
              sourceLabel = 'pagefind'
              activeIndex = 0
              return
            }
          }
        }

        const res = await apiSearchDocs('', controller.signal)
        if (!cancelled && res.success) {
          allDocsCache = res.data
          const currentQ = query.trim()
          results = currentQ ? strictFilterDocs(res.data, currentQ) : res.data
          lastMatchedQuery = currentQ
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

  async function handleInputKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' && visibleResults.length > 0) {
      event.preventDefault()
      activeIndex = (activeIndex + 1) % visibleResults.length
    } else if (event.key === 'ArrowUp' && visibleResults.length > 0) {
      event.preventDefault()
      activeIndex = (activeIndex - 1 + visibleResults.length) % visibleResults.length
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const liveQ = query.trim()
      // If user typed fast and pressed Enter before async search finished, resolve against latest query!
      if (liveQ && lastMatchedQuery !== liveQ) {
        if (allDocsCache.length > 0) {
          const instant = filterCachedDocs(liveQ).filter((item) => {
            if (selectedTag && !(item.tags ?? []).includes(selectedTag)) return false
            if (selectedCollection && item.slug.split('/')[0] !== selectedCollection) return false
            return true
          })
          if (instant[0]) {
            selectResult(instant[0])
            return
          }
        }
        const res = await apiSearchDocs(liveQ)
        if (res.success && res.data.length > 0) {
          const ranked = strictFilterDocs(res.data, liveQ)
          if (ranked[0]) {
            selectResult(ranked[0])
            return
          }
        }
        // Keep modal open on 0 matches — never jump to an unrelated doc
        results = []
        lastMatchedQuery = liveQ
        return
      }
      if (visibleResults[activeIndex]) {
        selectResult(visibleResults[activeIndex])
      }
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

      {#if availableCollections.length > 1 || availableTags.length > 0}
        <div
          class="flex flex-wrap items-center gap-1.5 border-b border-border bg-bg-muted/30 px-4 py-2"
        >
          {#if availableCollections.length > 1}
            {#each availableCollections as col (col)}
              <button
                type="button"
                onclick={() => {
                  selectedCollection = selectedCollection === col ? null : col
                  activeIndex = 0
                }}
                class={cn(
                  'cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors motion-reduce:transition-none',
                  selectedCollection === col
                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-400'
                    : 'border-border bg-bg text-fg-muted hover:text-fg'
                )}
              >
                {col}/
              </button>
            {/each}
          {/if}
          {#if availableTags.length > 0}
            <LucideTag class="ml-1 size-3 shrink-0 text-fg-subtle" />
            {#each visibleTags as tag (tag)}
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
            {#if availableTags.length > TAG_PREVIEW_LIMIT}
              <button
                type="button"
                onclick={() => (showAllTags = !showAllTags)}
                class="cursor-pointer rounded-full border border-dashed border-border-strong px-2 py-0.5 text-[11px] font-medium text-fg-subtle transition-colors hover:border-accent-strong hover:text-accent-strong motion-reduce:transition-none"
              >
                {showAllTags ? 'Lebih sedikit' : `+${hiddenTagCount} lainnya`}
              </button>
            {/if}
          {/if}
          {#if selectedTag || selectedCollection}
            <button
              type="button"
              onclick={() => {
                selectedTag = null
                selectedCollection = null
              }}
              class="ml-auto cursor-pointer text-[11px] text-fg-subtle hover:text-fg"
            >
              Reset
            </button>
          {/if}
        </div>
      {/if}

      <UIScrollArea class="max-h-[50vh] flex-1 p-2">
        {#if !query.trim() && recentDocsStore.items.length > 0}
          <div class="mb-2 border-b border-border pb-2">
            <div class="flex items-center justify-between px-3 py-1">
              <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                Terakhir Dibaca
              </span>
              <button
                type="button"
                onclick={() => recentDocsStore.clear()}
                class="cursor-pointer text-[10px] text-fg-subtle hover:text-fg"
              >
                Hapus
              </button>
            </div>
            <ul class="space-y-0.5">
              {#each recentDocsStore.items as rec (rec.slug)}
                <li>
                  <button
                    type="button"
                    onclick={() => {
                      uiStore.closeSearch()
                      void goto(`/docs/${rec.slug}`)
                    }}
                    class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-xs text-fg transition-colors hover:bg-bg-muted"
                  >
                    <span class="truncate font-medium">{rec.title}</span>
                    <span class="shrink-0 font-mono text-[10px] text-fg-subtle">{rec.slug}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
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
