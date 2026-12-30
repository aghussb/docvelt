<script lang="ts">
  import { untrack } from 'svelte'
  import { goto } from '$app/navigation'
  import { page } from '$app/state'
  import { toast } from 'svelte-sonner'
  import { fade, fly, slide } from 'svelte/transition'
  import BiMarkdown from '$lib/components/icons/bi/BiMarkdown.svelte'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideBookmark from '$lib/components/icons/lucide/LucideBookmark.svelte'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideChevronRight from '$lib/components/icons/lucide/LucideChevronRight.svelte'
  import LucideCopy from '$lib/components/icons/lucide/LucideCopy.svelte'
  import LucideDownload from '$lib/components/icons/lucide/LucideDownload.svelte'
  import LucideEllipsisVertical from '$lib/components/icons/lucide/LucideEllipsisVertical.svelte'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideInfo from '$lib/components/icons/lucide/LucideInfo.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideMenu from '$lib/components/icons/lucide/LucideMenu.svelte'
  import LucidePencil from '$lib/components/icons/lucide/LucidePencil.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucidePresentation from '$lib/components/icons/lucide/LucidePresentation.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { bookmarksStore } from '$lib/stores/bookmarks.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocCollection, DocDocument, DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  let { doc }: { doc: DocDocument } = $props()

  type SheetMode = 'nav' | 'toc' | 'actions' | 'info' | null

  let openSheet = $state<SheetMode>(null)
  let tabDirection = $state<1 | -1>(1)
  let activeHeadingId = $state('')
  let scrollDirection = $state<'down' | 'up'>('down')
  let copiedMd = $state(false)
  let exportingDocx = $state(false)
  let expandedFolders = $state<Record<string, boolean>>({})
  let comboOpen = $state(false)
  let comboQuery = $state('')

  const collections = $derived((page.data.collections ?? []) as DocCollection[])
  const activeCollectionId = $derived((page.data.activeCollection ?? '') as string)
  const activeCollection = $derived(
    collections.find((c) => c.id === activeCollectionId) ?? collections[0]
  )
  const tree = $derived((page.data.collectionTree ?? page.data.tree ?? []) as DocNode[])

  const filteredCollections = $derived(
    collections.length > 3 && comboQuery.trim()
      ? fuzzyFilter(collections, comboQuery, (c) => `${c.title} ${c.id} ${c.description}`)
      : collections
  )

  function isFolderOpen(folderSlug: string): boolean {
    if (folderSlug in expandedFolders) return expandedFolders[folderSlug]
    // Expand only the folder containing the active doc by default
    return doc.slug === folderSlug || doc.slug.startsWith(`${folderSlug}/`)
  }

  function toggleFolder(folderSlug: string) {
    expandedFolders = { ...expandedFolders, [folderSlug]: !isFolderOpen(folderSlug) }
  }

  function selectCollection(col: DocCollection) {
    comboOpen = false
    comboQuery = ''
    openSheet = null
    void goto(col.href)
  }

  const headings = $derived(doc.headings)
  const baseDepth = $derived(headings.length > 0 ? Math.min(...headings.map((h) => h.depth)) : 2)
  const activeHeadingText = $derived(
    headings.find((h) => h.id === activeHeadingId)?.text ?? doc.meta.title
  )
  const isFavorited = $derived(bookmarksStore.isFavorite(doc.slug))
  const docTags = $derived(doc.meta.tags ?? [])
  const wordCount = $derived(
    doc.body
      .replace(/```[\s\S]*?```/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length
  )
  const readMinutes = $derived(Math.max(1, Math.ceil(wordCount / 200)))
  const formattedDate = $derived(
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(doc.updatedAt))
  )

  $effect(() => {
    const list = headings
    if (list.length === 0) {
      untrack(() => {
        if (activeHeadingId !== '') activeHeadingId = ''
      })
      return
    }
    untrack(() => {
      activeHeadingId = list[0].id
    })

    let scrollEl: HTMLElement | null = null
    let debounceTimer: ReturnType<typeof setTimeout> | null = null

    const computeActive = () => {
      if (!scrollEl) return
      const containerTop = scrollEl.getBoundingClientRect().top
      const threshold = containerTop + 120
      let nextId = list[0].id
      for (const h of list) {
        const el = document.getElementById(h.id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= threshold) {
          nextId = h.id
        } else {
          break
        }
      }
      untrack(() => {
        if (nextId !== activeHeadingId) {
          const prevIdx = list.findIndex((h) => h.id === activeHeadingId)
          const nextIdx = list.findIndex((h) => h.id === nextId)
          scrollDirection = nextIdx >= prevIdx ? 'down' : 'up'
          activeHeadingId = nextId
        }
      })
    }

    const onScroll = () => {
      if (debounceTimer) clearTimeout(debounceTimer)
      debounceTimer = setTimeout(computeActive, 260)
    }

    const bind = () => {
      scrollEl = document.querySelector<HTMLElement>('[data-doc-scroll] .simplebar-content-wrapper')
      if (!scrollEl) return false
      computeActive()
      scrollEl.addEventListener('scroll', onScroll, { passive: true })
      return true
    }

    let timer: ReturnType<typeof setTimeout> | undefined
    if (!bind()) {
      timer = setTimeout(bind, 120)
    }

    return () => {
      if (timer) clearTimeout(timer)
      if (debounceTimer) clearTimeout(debounceTimer)
      scrollEl?.removeEventListener('scroll', onScroll)
    }
  })

  const TAB_ORDER: Record<Exclude<SheetMode, null>, number> = {
    nav: 0,
    toc: 1,
    actions: 2,
    info: 3
  }

  function closeSheet() {
    openSheet = null
    comboOpen = false
    comboQuery = ''
  }

  function toggleSheet(mode: Exclude<SheetMode, null>) {
    comboOpen = false
    comboQuery = ''
    if (openSheet && openSheet !== mode) {
      tabDirection = TAB_ORDER[mode] >= TAB_ORDER[openSheet] ? 1 : -1
    }
    openSheet = openSheet === mode ? null : mode
  }

  function scrollToHeading(id: string) {
    const targetEl = document.getElementById(id)
    openSheet = null
    if (id !== activeHeadingId) {
      const prevIdx = headings.findIndex((h) => h.id === activeHeadingId)
      const nextIdx = headings.findIndex((h) => h.id === id)
      scrollDirection = nextIdx >= prevIdx ? 'down' : 'up'
    }
    activeHeadingId = id
    if (!targetEl) return
    window.history.replaceState(null, '', `${window.location.pathname}#${id}`)
    const scrollContainer = document.querySelector<HTMLElement>(
      '[data-doc-scroll] .simplebar-content-wrapper'
    )
    if (scrollContainer) {
      const top =
        targetEl.getBoundingClientRect().top -
        scrollContainer.getBoundingClientRect().top +
        scrollContainer.scrollTop -
        24
      scrollContainer.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    } else {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function toggleBookmark() {
    const added = bookmarksStore.toggleFavorite(doc.slug, doc.meta.title)
    toast.success(added ? 'Ditambahkan ke Favorit' : 'Dihapus dari Favorit')
  }

  function openPresentation() {
    openSheet = null
    uiStore.openPresentation({
      title: doc.meta.title,
      body: doc.body,
      filePath: doc.filePath
    })
  }

  async function exportDocx() {
    if (exportingDocx) return
    exportingDocx = true
    try {
      const res = await fetch(`/api/docs/export-docx?slug=${encodeURIComponent(doc.slug)}`)
      if (!res.ok) {
        const msg = await res.text()
        throw new Error(msg || 'Gagal mengekspor ke DOCX')
      }
      const blob = await res.blob()
      const disposition = res.headers.get('content-disposition') ?? ''
      const match = disposition.match(/filename="([^"]+)"/)
      const filename = match?.[1] ?? `${doc.slug.split('/').pop() || 'dokumen'}.docx`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success(`Berhasil mengekspor ${filename}`)
      closeSheet()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor dokumen ke DOCX')
    } finally {
      exportingDocx = false
    }
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(doc.raw)
      copiedMd = true
      toast.success('Isi Markdown disalin ke clipboard')
      setTimeout(() => {
        copiedMd = false
      }, 1800)
    } catch {
      toast.error('Gagal menyalin Markdown')
    }
  }

  function exportMarkdown() {
    const blob = new Blob([doc.raw], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = doc.filePath.split('/').pop() || `${doc.slug}.md`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success(`Berhasil mengunduh ${link.download}`)
    openSheet = null
  }

  function copyFilePath() {
    void navigator.clipboard.writeText(`content/${doc.filePath}`).then(() => {
      toast.success('Path file disalin')
    })
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && openSheet) closeSheet()
  }}
/>

<!-- Backdrop (always below Sidebar drawer z-[60]) -->
{#if openSheet}
  <button
    type="button"
    aria-label="Tutup panel bawah"
    transition:fade={{ duration: 150 }}
    onclick={closeSheet}
    class="fixed inset-0 z-30 cursor-default border-0 bg-black/50 p-0 backdrop-blur-[1px] lg:hidden"
  ></button>
{/if}

<!-- Unified Expandable Bottom Navigation Bar (slides upward as ONE surface) -->
<nav
  aria-label="Navigasi dokumen mobile"
  class={cn(
    'fixed inset-x-0 bottom-0 z-40 flex flex-col border-t border-border bg-bg-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-[border-radius,box-shadow] duration-250 motion-reduce:transition-none lg:hidden',
    openSheet ? 'rounded-t-2xl shadow-2xl' : 'rounded-t-none shadow-none'
  )}
>
  <!-- Control Bar Row (sits at bottom when closed; slides UP when panel opens below it) -->
  <div class="flex h-14 shrink-0 items-center gap-2 px-2.5">
    <!-- Left: Docs Navigation Sheet Toggle -->
    <button
      type="button"
      aria-label="Buka navigasi dokumen"
      aria-expanded={openSheet === 'nav'}
      onclick={() => toggleSheet('nav')}
      class={cn(
        'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors motion-reduce:transition-none',
        openSheet === 'nav'
          ? 'border-accent-strong/50 bg-accent-soft text-accent-strong'
          : 'border-border bg-bg text-fg hover:bg-bg-muted'
      )}
    >
      <LucideMenu class="size-4" />
    </button>

    <!-- Center: Active Heading with DaisyUI-style vertical text-rotate + debounce (left-aligned) -->
    <button
      type="button"
      onclick={() => toggleSheet('toc')}
      aria-expanded={openSheet === 'toc'}
      class={cn(
        'relative flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-start overflow-hidden rounded-lg px-2 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-strong/50 motion-reduce:transition-none',
        openSheet === 'toc' ? 'bg-accent-soft text-accent-strong' : 'hover:bg-bg-muted/60'
      )}
    >
      {#key activeHeadingText}
        <span
          in:fly={{ y: scrollDirection === 'down' ? 14 : -14, duration: 240 }}
          out:fly={{ y: scrollDirection === 'down' ? -14 : 14, duration: 180 }}
          class="absolute inset-0 flex items-center justify-start px-2"
        >
          <span class="line-clamp-2 text-[11px] leading-tight font-medium">
            {activeHeadingText}
          </span>
        </span>
      {/key}
    </button>

    <!-- Right: Quick Edit Button (pencil) next to Vertical Ellipsis (⋮) -->
    <a
      href="/edit/{doc.slug}"
      aria-label="Edit halaman"
      title="Edit halaman"
      class="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-bg text-fg transition-colors hover:bg-bg-muted hover:text-accent-strong motion-reduce:transition-none"
    >
      <LucidePencil class="size-4" />
    </a>

    <!-- Right: Vertical Ellipsis (⋮) -> Slides this bar UP to reveal actions below -->
    <button
      type="button"
      aria-label="Buka aksi dokumen"
      aria-expanded={openSheet === 'actions' || openSheet === 'info'}
      onclick={() => toggleSheet('actions')}
      class={cn(
        'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors motion-reduce:transition-none',
        openSheet === 'actions' || openSheet === 'info'
          ? 'border-accent-strong/50 bg-accent-soft text-accent-strong'
          : 'border-border bg-bg text-fg hover:bg-bg-muted'
      )}
    >
      <LucideEllipsisVertical class="size-4" />
    </button>
  </div>

  <!-- Expandable Panel Area (reveals BELOW the control bar row as the bar slides upward) -->
  {#if openSheet}
    <div
      transition:slide={{ duration: 300 }}
      role="dialog"
      aria-modal="true"
      aria-label={openSheet === 'nav'
        ? 'Navigasi dokumen'
        : openSheet === 'toc'
          ? 'Daftar isi halaman'
          : openSheet === 'info'
            ? 'Informasi dokumen'
            : 'Aksi dokumen'}
      class="flex h-[52dvh] flex-col overflow-hidden border-t border-border/80"
    >
      <!-- Sheet Header -->
      <div class="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-2">
        <div class="flex items-center gap-2">
          {#if openSheet === 'info'}
            <button
              type="button"
              onclick={() => (openSheet = 'actions')}
              class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-bg px-2 py-0.5 text-[11px] font-medium text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
            >
              <LucideArrowLeft class="size-3 shrink-0" />
              <span>Kembali</span>
            </button>
          {/if}
          <p class="text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
            {openSheet === 'nav'
              ? 'Navigasi Docs'
              : openSheet === 'toc'
                ? 'On this page'
                : openSheet === 'info'
                  ? 'Informasi Dokumen'
                  : 'Aksi Dokumen'}
          </p>
        </div>
        <button
          type="button"
          onclick={closeSheet}
          aria-label="Tutup"
          class="cursor-pointer rounded-md p-1 text-fg-subtle hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-3.5" />
        </button>
      </div>

      <!-- Compact Collection Combobox (shows fuzzy search only when collections > 3) -->
      {#if openSheet === 'nav'}
        <div class="relative shrink-0 border-b border-border/60 bg-bg-muted/25 px-3 py-2">
          <div class="flex items-center gap-2">
            <button
              type="button"
              onclick={() => (comboOpen = !comboOpen)}
              aria-haspopup="listbox"
              aria-expanded={comboOpen}
              class="flex h-8 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-bg px-2.5 text-left text-xs font-medium text-fg transition-colors hover:border-border-strong motion-reduce:transition-none"
            >
              <span class="flex min-w-0 items-center gap-2">
                {#if activeCollection?.icon?.startsWith('lucide:')}
                  <span
                    class={cn('size-3.5 shrink-0', !activeCollection.color && 'text-accent-strong')}
                    style={`background-color:${activeCollection.color || 'currentColor'};-webkit-mask-image:url('/api/icons/lucide/${activeCollection.icon.slice(7)}');mask-image:url('/api/icons/lucide/${activeCollection.icon.slice(7)}');-webkit-mask-position:center;mask-position:center;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:contain;mask-size:contain;`}
                    aria-hidden="true"
                  ></span>
                {:else if activeCollection?.icon?.startsWith('devicon:')}
                  <img
                    src={`/api/icons/devicon/${activeCollection.icon.slice(8)}`}
                    alt=""
                    width="14"
                    height="14"
                    class="size-3.5 shrink-0 object-contain"
                  />
                {:else}
                  <LucideFolder
                    class={cn(
                      'size-3.5 shrink-0',
                      !activeCollection?.color && 'text-accent-strong'
                    )}
                    style={activeCollection?.color
                      ? `color: ${activeCollection.color};`
                      : undefined}
                  />
                {/if}
                <span class="truncate">
                  {activeCollection?.title ?? 'Pilih Koleksi'}
                </span>
              </span>
              <LucideChevronDown
                class={cn(
                  'size-3.5 shrink-0 text-fg-subtle transition-transform duration-200 motion-reduce:transition-none',
                  comboOpen && 'rotate-180'
                )}
              />
            </button>

            <button
              type="button"
              aria-label="Tambah halaman baru"
              onclick={() => {
                closeSheet()
                uiStore.openCreateModal()
              }}
              class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-bg text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
            >
              <LucidePlus class="size-4" />
            </button>
          </div>

          {#if comboOpen}
            <div
              transition:slide={{ duration: 200 }}
              role="listbox"
              aria-label="Pilih koleksi dokumen"
              class="mt-2 overflow-hidden rounded-xl border border-border bg-bg shadow-lg"
            >
              {#if collections.length > 3}
                <div class="relative flex items-center border-b border-border/70 px-2.5 py-2">
                  <LucideSearch
                    class="pointer-events-none absolute left-4 size-3.5 text-fg-subtle"
                  />
                  <input
                    type="text"
                    bind:value={comboQuery}
                    placeholder="Cari koleksi..."
                    aria-label="Cari koleksi dokumen"
                    class="h-7 w-full rounded-md border border-border bg-bg-muted/50 pr-7 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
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
              {/if}

              <div class="max-h-40 p-1">
                <UIScrollArea class="max-h-36">
                  {#if filteredCollections.length === 0}
                    <p class="px-3 py-3 text-center text-[11px] text-fg-subtle">
                      Tidak ada koleksi yang cocok.
                    </p>
                  {:else}
                    {#each filteredCollections as col (col.id)}
                      <button
                        type="button"
                        role="option"
                        aria-selected={col.id === activeCollectionId}
                        onclick={() => selectCollection(col)}
                        class={cn(
                          'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors motion-reduce:transition-none',
                          col.id === activeCollectionId
                            ? 'bg-accent-soft text-accent-strong'
                            : 'text-fg hover:bg-bg-muted'
                        )}
                      >
                        <div class="min-w-0">
                          <div class="truncate text-xs font-medium">{col.title}</div>
                          <div class="truncate font-mono text-[10px] opacity-70">
                            content/{col.id}/ • {col.pageCount} hal
                          </div>
                        </div>
                        {#if col.id === activeCollectionId}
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

      <!-- Sheet Body (smooth overlapping grid crossfade+slide, zero layout jump) -->
      <UIScrollArea class="min-h-0 flex-1 px-3 py-3">
        <div class={cn('grid grid-cols-1', openSheet !== 'nav' && 'overflow-x-hidden')}>
          {#key openSheet}
            <div
              in:fly={{ x: tabDirection * 18, duration: 240 }}
              out:fly={{ x: tabDirection * -18, duration: 180 }}
              class={cn(
                'col-start-1 row-start-1',
                openSheet === 'nav' ? 'w-max min-w-full pr-4' : 'min-w-0'
              )}
            >
              {#if openSheet === 'nav'}
                {#if tree.length === 0}
                  <p class="px-2 py-6 text-center text-xs text-fg-subtle">
                    Belum ada halaman di koleksi ini.
                  </p>
                {:else}
                  <ul class="space-y-0.5">
                    {#each tree as node (node.slug)}
                      {@render renderMobileNavNode(node, 0)}
                    {/each}
                  </ul>
                {/if}
              {:else if openSheet === 'toc'}
                {#if headings.length === 0}
                  <p class="px-2 py-4 text-center text-xs text-fg-subtle">
                    Tidak ada sub-judul pada halaman ini.
                  </p>
                {:else}
                  <ul class="space-y-0.5">
                    {#each headings as h (h.id)}
                      <li>
                        <button
                          type="button"
                          onclick={() => scrollToHeading(h.id)}
                          class={cn(
                            'flex w-full cursor-pointer items-center rounded-lg py-2 pr-3 text-left text-xs leading-snug transition-colors motion-reduce:transition-none',
                            activeHeadingId === h.id
                              ? 'bg-accent-soft font-semibold text-accent-strong'
                              : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
                          )}
                          style={`padding-left: ${Math.max(0, Math.min(2, h.depth - baseDepth)) * 12 + 12}px;`}
                        >
                          <span class="line-clamp-2">{h.text}</span>
                        </button>
                      </li>
                    {/each}
                  </ul>
                {/if}
              {:else if openSheet === 'actions'}
                <div class="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={exportingDocx}
                    onclick={() => void exportDocx()}
                    class="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-border bg-bg px-2 py-3 text-[11px] font-medium text-fg-muted transition-colors hover:text-fg disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none"
                  >
                    {#if exportingDocx}
                      <LucideLoaderCircle class="size-4 animate-spin motion-reduce:animate-none" />
                    {:else}
                      <LucideFileText class="size-4" />
                    {/if}
                    <span>DOCX</span>
                  </button>

                  <button
                    type="button"
                    onclick={() => {
                      closeSheet()
                      window.setTimeout(() => window.print(), 120)
                    }}
                    class="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-border bg-bg px-2 py-3 text-[11px] font-medium text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none"
                  >
                    <LucideDownload class="size-4" />
                    <span>PDF</span>
                  </button>

                  <button
                    type="button"
                    onclick={toggleBookmark}
                    class={cn(
                      'flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[11px] font-medium transition-colors motion-reduce:transition-none',
                      isFavorited
                        ? 'border-amber-500/50 bg-amber-500/12 text-amber-500'
                        : 'border-border bg-bg text-fg-muted hover:text-fg'
                    )}
                  >
                    <LucideBookmark class="size-4" filled={isFavorited} />
                    <span>{isFavorited ? 'Favorit' : 'Simpan'}</span>
                  </button>

                  <button
                    type="button"
                    onclick={openPresentation}
                    class="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-border bg-bg px-2 py-3 text-[11px] font-medium text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none"
                  >
                    <LucidePresentation class="size-4" />
                    <span>Slide</span>
                  </button>

                  <a
                    href={`/raw/${doc.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onclick={closeSheet}
                    class="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-bg px-2 py-3 text-[11px] font-medium text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none"
                  >
                    <BiMarkdown class="size-4" />
                    <span>Raw</span>
                  </a>

                  <button
                    type="button"
                    onclick={() => void copyMarkdown()}
                    class="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-border bg-bg px-2 py-3 text-[11px] font-medium text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none"
                  >
                    {#if copiedMd}
                      <LucideCheck class="size-4 text-emerald-500" />
                    {:else}
                      <LucideCopy class="size-4" />
                    {/if}
                    <span>{copiedMd ? 'Tersalin' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    onclick={exportMarkdown}
                    class="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-border bg-bg px-2 py-3 text-[11px] font-medium text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none"
                  >
                    <LucideDownload class="size-4" />
                    <span>Download</span>
                  </button>

                  <button
                    type="button"
                    onclick={() => (openSheet = 'info')}
                    class="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-border bg-bg px-2 py-3 text-[11px] font-medium text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none"
                  >
                    <LucideInfo class="size-4" />
                    <span>Info</span>
                  </button>
                </div>
              {:else if openSheet === 'info'}
                <dl class="space-y-3 px-1 text-xs">
                  <div>
                    <dt class="text-[10px] font-medium text-fg-subtle uppercase">Judul</dt>
                    <dd class="mt-0.5 font-medium text-fg">{doc.meta.title}</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] font-medium text-fg-subtle uppercase">Path File</dt>
                    <dd class="mt-0.5 flex items-center justify-between gap-2">
                      <code
                        class="truncate rounded bg-bg-muted px-1.5 py-0.5 font-mono text-[11px] text-fg"
                      >
                        content/{doc.filePath}
                      </code>
                      <button
                        type="button"
                        onclick={copyFilePath}
                        aria-label="Salin path file"
                        class="shrink-0 cursor-pointer rounded p-1 text-fg-subtle hover:bg-bg-muted hover:text-fg"
                      >
                        <LucideCopy class="size-3.5" />
                      </button>
                    </dd>
                  </div>
                  {#if doc.meta.description}
                    <div>
                      <dt class="text-[10px] font-medium text-fg-subtle uppercase">Deskripsi</dt>
                      <dd class="mt-0.5 leading-relaxed text-fg-muted">{doc.meta.description}</dd>
                    </div>
                  {/if}
                  {#if docTags.length > 0}
                    <div>
                      <dt class="text-[10px] font-medium text-fg-subtle uppercase">
                        Tags ({docTags.length})
                      </dt>
                      <dd class="mt-1 flex flex-wrap gap-1.5">
                        {#each docTags as tag (tag)}
                          <span
                            class="inline-flex items-center gap-1 rounded-full border border-border bg-bg-muted/70 px-2 py-0.5 font-mono text-[10px] text-fg-muted"
                          >
                            <LucideTag class="size-2.5 text-accent-strong" />
                            {tag}
                          </span>
                        {/each}
                      </dd>
                    </div>
                  {/if}
                  <div class="grid grid-cols-2 gap-2 border-t border-border pt-2.5">
                    <div>
                      <dt class="text-[10px] font-medium text-fg-subtle uppercase">
                        Estimasi Baca
                      </dt>
                      <dd class="mt-0.5 text-fg">{wordCount} kata (~{readMinutes} mnt)</dd>
                    </div>
                    <div>
                      <dt class="text-[10px] font-medium text-fg-subtle uppercase">Order</dt>
                      <dd class="mt-0.5 font-mono text-fg">{doc.meta.order}</dd>
                    </div>
                  </div>
                  <div>
                    <dt class="text-[10px] font-medium text-fg-subtle uppercase">Diperbarui</dt>
                    <dd class="mt-0.5 text-fg-muted">{formattedDate}</dd>
                  </div>
                </dl>
              {/if}
            </div>
          {/key}
        </div>
      </UIScrollArea>
    </div>
  {/if}
</nav>

{#snippet renderMobileNavNode(node: DocNode, depth: number)}
  {#if node.isDirectory}
    <li>
      <div class="flex items-center gap-0.5">
        <button
          type="button"
          aria-label={`Buka/tutup folder ${node.title}`}
          onclick={() => toggleFolder(node.slug)}
          class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-bg-muted hover:text-fg"
        >
          <LucideChevronRight
            class={cn(
              'size-3.5 transition-transform duration-200 motion-reduce:transition-none',
              isFolderOpen(node.slug) && 'rotate-90'
            )}
          />
        </button>

        {#if node.hasIndex}
          <a
            href={`/docs/${node.slug}`}
            onclick={closeSheet}
            class={cn(
              'flex flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-xs whitespace-nowrap transition-colors motion-reduce:transition-none',
              doc.slug === node.slug
                ? 'bg-accent-soft font-semibold text-accent-strong'
                : 'font-medium text-fg hover:bg-bg-muted'
            )}
          >
            <LucideFolder class="size-3.5 shrink-0 text-accent-strong" />
            <span class="whitespace-nowrap">{node.title}</span>
          </a>
        {:else}
          <button
            type="button"
            onclick={() => toggleFolder(node.slug)}
            class="flex flex-1 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium whitespace-nowrap text-fg hover:bg-bg-muted"
          >
            <LucideFolder class="size-3.5 shrink-0 text-accent-strong" />
            <span class="whitespace-nowrap">{node.title}</span>
          </button>
        {/if}
      </div>

      {#if isFolderOpen(node.slug) && node.children.length > 0}
        <ul
          transition:slide={{ duration: 200 }}
          class={cn(
            'mt-0.5 space-y-0.5 overflow-hidden border-l border-border',
            depth < 4 ? 'ml-3.5 pl-2' : 'ml-2 pl-1.5'
          )}
        >
          {#each node.children as child (child.slug)}
            {@render renderMobileNavNode(child, depth + 1)}
          {/each}
        </ul>
      {/if}
    </li>
  {:else}
    <li>
      <a
        href={node.slug === 'index' ? '/docs/index' : `/docs/${node.slug}`}
        onclick={closeSheet}
        class={cn(
          'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap transition-colors motion-reduce:transition-none',
          doc.slug === node.slug
            ? 'bg-accent-soft font-semibold text-accent-strong'
            : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
        )}
      >
        <LucideFileText class="size-3.5 shrink-0 opacity-75" />
        <span class="whitespace-nowrap">{node.title}</span>
      </a>
    </li>
  {/if}
{/snippet}
