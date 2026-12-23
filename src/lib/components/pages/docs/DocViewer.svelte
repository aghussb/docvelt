<script lang="ts">
  import { untrack } from 'svelte'
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { scale } from 'svelte/transition'
  import { toast } from 'svelte-sonner'
  import BiMarkdown from '$lib/components/icons/bi/BiMarkdown.svelte'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideArrowRight from '$lib/components/icons/lucide/LucideArrowRight.svelte'
  import LucideBookmark from '$lib/components/icons/lucide/LucideBookmark.svelte'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideCopy from '$lib/components/icons/lucide/LucideCopy.svelte'
  import LucideDownload from '$lib/components/icons/lucide/LucideDownload.svelte'
  import LucideInfo from '$lib/components/icons/lucide/LucideInfo.svelte'
  import LucideLink from '$lib/components/icons/lucide/LucideLink.svelte'
  import LucidePresentation from '$lib/components/icons/lucide/LucidePresentation.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'
  import { bookmarksStore } from '$lib/stores/bookmarks.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocDocument, DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { attachTableDragScroll } from '$lib/utils/drag-scroll'
  import { renderExcalidrawDiagrams } from '$lib/utils/excalidraw-render'
  import { renderMermaidDiagrams } from '$lib/utils/mermaid-render'

  let {
    doc,
    backlinks = [],
    prevDoc = null,
    nextDoc = null
  }: {
    doc: DocDocument
    backlinks?: Array<{ slug: string; title: string }>
    prevDoc?: DocNode | null
    nextDoc?: DocNode | null
  } = $props()

  let articleRef = $state<HTMLElement | null>(null)
  let infoWrapRef = $state<HTMLElement | null>(null)
  let infoOpen = $state(false)
  let hitCount = $state(0)
  let dismissedForQuery = $state<string | null>(null)
  let copiedMd = $state(false)
  const isFavorited = $derived(bookmarksStore.isFavorite(doc.slug))

  const docTags = $derived(doc.meta.tags ?? [])
  const visibleTags = $derived(docTags.slice(0, 3))
  const hiddenTagCount = $derived(Math.max(0, docTags.length - 3))

  const wordCount = $derived(
    doc.body
      .replace(/```[\s\S]*?```/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length
  )
  const readMinutes = $derived(Math.max(1, Math.ceil(wordCount / 200)))

  onClickOutside(
    () => infoWrapRef,
    () => {
      if (infoOpen) infoOpen = false
    }
  )

  function copyFilePath() {
    void navigator.clipboard.writeText(`content/${doc.filePath}`).then(() => {
      toast.success('Path file disalin')
    })
  }

  $effect(() => {
    const slug = doc.slug
    const title = doc.meta.title
    untrack(() => bookmarksStore.recordRecent(slug, title))
  })

  function toggleBookmark() {
    const added = bookmarksStore.toggleFavorite(doc.slug, doc.meta.title)
    toast.success(added ? 'Ditambahkan ke Favorit' : 'Dihapus dari Favorit')
  }

  function openPresentation() {
    uiStore.openPresentation({
      title: doc.meta.title,
      body: doc.body,
      filePath: doc.filePath
    })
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
  }

  const rawHighlightParam = $derived(
    typeof window !== 'undefined' ? (page.url.searchParams.get('highlight') ?? '').trim() : ''
  )
  const highlightQuery = $derived(
    rawHighlightParam && rawHighlightParam !== dismissedForQuery ? rawHighlightParam : ''
  )

  const formattedDate = $derived(
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(doc.updatedAt))
  )

  function nodeHref(slug: string): string {
    return slug === 'index' ? '/docs/index' : `/docs/${slug}`
  }

  function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }

  function clearHighlightQuery() {
    dismissedForQuery = rawHighlightParam
    hitCount = 0
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.delete('highlight')
      window.history.replaceState(null, '', url.pathname + url.search)
    }
  }

  // Safely highlight search matches directly on rendered text nodes
  $effect(() => {
    const container = articleRef
    const q = highlightQuery
    // Track doc.html so highlights re-apply after navigation
    const _html = doc.html
    if (!container) return

    // Cleanup previous highlights
    const oldMarks = container.querySelectorAll('mark.doc-search-hit')
    for (const mark of oldMarks) {
      const parent = mark.parentNode
      if (!parent) continue
      parent.replaceChild(document.createTextNode(mark.textContent ?? ''), mark)
      parent.normalize()
    }

    if (!q) {
      hitCount = 0
      return
    }

    const tokens = Array.from(new Set(q.split(/\s+/).filter((t) => t.length > 0)))
    if (tokens.length === 0) {
      hitCount = 0
      return
    }

    const regex = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi')
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parentTag = node.parentElement?.tagName
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'MARK') {
          return NodeFilter.FILTER_REJECT
        }
        return node.nodeValue && regex.test(node.nodeValue)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT
      }
    })

    const nodesToProcess: Text[] = []
    let current = walker.nextNode()
    while (current) {
      nodesToProcess.push(current as Text)
      current = walker.nextNode()
    }

    let count = 0
    let firstMark: HTMLElement | null = null

    for (const textNode of nodesToProcess) {
      const value = textNode.nodeValue ?? ''
      regex.lastIndex = 0
      const frag = document.createDocumentFragment()
      let lastIndex = 0
      let matched = false

      for (const m of value.matchAll(regex)) {
        if (m.index === undefined) continue
        matched = true
        if (m.index > lastIndex) {
          frag.appendChild(document.createTextNode(value.slice(lastIndex, m.index)))
        }
        const mark = document.createElement('mark')
        mark.className = 'doc-search-hit'
        mark.textContent = m[0]
        frag.appendChild(mark)
        if (!firstMark) firstMark = mark
        count++
        lastIndex = m.index + m[0].length
      }

      if (matched) {
        if (lastIndex < value.length) {
          frag.appendChild(document.createTextNode(value.slice(lastIndex)))
        }
        textNode.parentNode?.replaceChild(frag, textNode)
      }
    }

    hitCount = count
    if (firstMark) {
      const target = firstMark
      target.classList.add('doc-search-hit-first')
      const timer = setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 150)
      return () => clearTimeout(timer)
    }
  })
  $effect(() => {
    const container = articleRef
    const _html = doc.html
    const isDark = themeStore.mode === 'dark'
    if (!container) return
    void renderMermaidDiagrams(container, isDark)
    void renderExcalidrawDiagrams(container, isDark)
  })

  $effect(() => {
    const container = articleRef
    const _html = doc.html
    if (!container) return
    container.addEventListener('click', handleArticleClick)
    const detachDragScroll = attachTableDragScroll(container)
    return () => {
      container.removeEventListener('click', handleArticleClick)
      detachDragScroll()
    }
  })

  function handleArticleClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return

    // 0. Clickable heading or anchor (#slug) -> scroll, update URL hash & copy link
    const anchorEl = target.closest<HTMLAnchorElement>('a[data-heading-anchor]')
    const headingElClick = !anchorEl ? target.closest<HTMLElement>('.doc-heading[id]') : null
    if (anchorEl || (headingElClick && !target.closest('a'))) {
      event.preventDefault()
      const id = anchorEl
        ? (anchorEl.getAttribute('href') ?? '').slice(1)
        : (headingElClick?.id ?? '')
      if (id) {
        const hash = `#${id}`
        const targetHeading = document.getElementById(id)
        const nextUrl = `${window.location.origin}${window.location.pathname}${hash}`
        window.history.replaceState(null, '', `${window.location.pathname}${hash}`)
        const scrollContainer = document.querySelector<HTMLElement>(
          '[data-doc-scroll] .simplebar-content-wrapper'
        )
        if (targetHeading && scrollContainer) {
          const top =
            targetHeading.getBoundingClientRect().top -
            scrollContainer.getBoundingClientRect().top +
            scrollContainer.scrollTop -
            28
          scrollContainer.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
        } else {
          targetHeading?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
        void navigator.clipboard.writeText(nextUrl).then(() => {
          toast.success(`Tautan ${hash} disalin`)
        })
      }
      return
    }

    // 1. Downloadable / Previewable File Card (::file{...})
    const fileCardEl = target.closest<HTMLElement>('.doc-file-card[data-file-card]')
    if (fileCardEl) {
      // Allow direct download button to work normally
      if (target.closest('a[data-file-download]')) return

      const url = fileCardEl.dataset.fileUrl ?? ''
      const name = fileCardEl.dataset.fileName ?? 'file'
      const size = fileCardEl.dataset.fileSize ?? ''
      const date = fileCardEl.dataset.fileDate ?? ''
      const ext = (fileCardEl.dataset.fileExt ?? '').toLowerCase()
      if (!url) return

      // Non-ZIP archives remain download-only for now
      if (['rar', '7z', 'tar', 'gz'].includes(ext)) {
        const dl = fileCardEl.querySelector<HTMLAnchorElement>('a[data-file-download]')
        dl?.click()
        return
      }

      // Images reuse existing MediaLightbox
      if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
        uiStore.openLightbox({ type: 'image', src: `${url}?inline=1`, alt: name })
        return
      }

      uiStore.openFilePreview({ url, name, size, date, ext })
      return
    }

    // 2. File Tree Collapse All / Expand All
    const ftToggleBtn = target.closest<HTMLButtonElement>('button[data-ft-toggle-all]')
    if (ftToggleBtn) {
      const treeEl = ftToggleBtn.closest('.doc-filetree')
      if (!treeEl) return
      const dirs = Array.from(treeEl.querySelectorAll<HTMLDetailsElement>('details.doc-ft-dir'))
      const anyOpen = dirs.some((d) => d.open)
      for (const dir of dirs) {
        dir.open = !anyOpen
      }
      ftToggleBtn.textContent = anyOpen ? 'Expand All' : 'Collapse All'
      return
    }

    // 2. Copy Code button
    const copyBtn = target.closest<HTMLButtonElement>('button[data-copy-code]')
    if (copyBtn) {
      const scope = copyBtn.closest('.doc-code-panel, .doc-code-block')
      const codeEl = scope?.querySelector('pre code')
      const text = codeEl?.textContent ?? ''
      if (!text) return
      void navigator.clipboard.writeText(text).then(() => {
        copyBtn.setAttribute('aria-label', 'Copied')
        copyBtn.setAttribute('title', 'Copied!')
        copyBtn.classList.add('is-copied')
        toast.success('Kode disalin ke clipboard')
        setTimeout(() => {
          copyBtn.setAttribute('aria-label', 'Copy code')
          copyBtn.setAttribute('title', 'Copy code')
          copyBtn.classList.remove('is-copied')
        }, 1800)
      })
      return
    }

    // 2. ::code-group tab switching
    const tabBtn = target.closest<HTMLButtonElement>('button[data-code-tab]')
    if (tabBtn) {
      const group = tabBtn.closest('.doc-code-group')
      const tabIdx = tabBtn.dataset.codeTab
      if (!group || tabIdx === undefined) return

      for (const btn of group.querySelectorAll<HTMLButtonElement>('button[data-code-tab]')) {
        btn.classList.toggle('is-active', btn.dataset.codeTab === tabIdx)
      }
      for (const panel of group.querySelectorAll<HTMLElement>('[data-code-panel]')) {
        panel.classList.toggle('is-active', panel.dataset.codePanel === tabIdx)
      }
      return
    }

    // 3. Excalidraw whiteboard canvas button
    const excalBtn = target.closest<HTMLButtonElement>('button[data-open-excalidraw]')
    if (excalBtn) {
      const excalEl = excalBtn.closest<HTMLElement>('.doc-excalidraw[data-excalidraw]')
      const source = excalEl?.dataset.excalidrawSource ?? ''
      const blockIndex = Number(excalEl?.dataset.excalidrawIndex ?? '0')
      uiStore.openExcalidraw({
        source,
        title: `${doc.meta.title} — Excalidraw`,
        blockIndex: Number.isFinite(blockIndex) ? blockIndex : 0,
        slug: doc.slug,
        rawDoc: doc.raw
      })
      return
    }

    // 4. DBML interactive canvas button
    const dbmlBtn = target.closest<HTMLButtonElement>('button[data-open-dbml-canvas]')
    if (dbmlBtn) {
      const dbmlEl = dbmlBtn.closest<HTMLElement>('.doc-dbml[data-dbml]')
      const source = dbmlEl?.dataset.dbmlSource
      if (source) {
        uiStore.openDbmlCanvas({
          source,
          title: `${doc.meta.title} — DBML Canvas`
        })
      }
      return
    }

    // 5. Excalidraw preview lightbox
    const excalPreview = target.closest<HTMLElement>('.doc-excalidraw-preview.is-rendered')
    if (excalPreview) {
      const excalEl = excalPreview.closest<HTMLElement>('.doc-excalidraw[data-excalidraw]')
      const source = excalEl?.dataset.excalidrawSource
      if (source) {
        uiStore.openLightbox({
          type: 'excalidraw',
          source,
          title: `${doc.slug.replace(/\//g, '-')}-excalidraw`
        })
      }
      return
    }

    // 6. Mermaid diagram lightbox preview
    const mermaidEl = target.closest<HTMLElement>('.doc-mermaid.is-rendered')
    if (mermaidEl) {
      const source = mermaidEl.dataset.mermaidSource
      if (source) {
        uiStore.openLightbox({
          type: 'mermaid',
          source,
          title: `${doc.slug.replace(/\//g, '-')}-diagram`
        })
      }
      return
    }

    // 4. Image lightbox preview
    const imgEl = target.closest<HTMLImageElement>('img')
    if (imgEl && imgEl.src) {
      uiStore.openLightbox({
        type: 'image',
        src: imgEl.currentSrc || imgEl.src,
        alt: imgEl.alt || 'Preview gambar'
      })
    }
  }
</script>

<UIContainer
  el="section"
  class={cn(
    'pt-5 pb-24 transition-[max-width,padding] duration-300 ease-in-out motion-reduce:transition-none lg:py-8',
    uiStore.sidebarCollapsed ? 'max-w-[75rem] px-4 sm:px-6' : 'max-w-[48rem] px-4 sm:px-6 lg:px-10'
  )}
>
  <div
    class={cn(
      'no-print flex items-center justify-between gap-3',
      visibleTags.length > 0 ? 'mb-3 lg:mb-5' : 'mb-0 lg:mb-5'
    )}
  >
    <!-- Lightweight #tag list (max 3 inline + +N opening Info popover) -->
    <div class="flex min-w-0 items-center gap-2 overflow-hidden">
      {#if visibleTags.length > 0}
        {#each visibleTags as tag (tag)}
          <span class="truncate font-mono text-[11px] font-medium text-fg-subtle">
            <span class="text-accent-strong">#</span>{tag}
          </span>
        {/each}
        {#if hiddenTagCount > 0}
          <button
            type="button"
            onclick={() => (infoOpen = true)}
            title="Lihat semua tag di informasi dokumen"
            class="shrink-0 cursor-pointer rounded-full bg-bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fg-muted transition-colors hover:bg-accent-soft hover:text-accent-strong motion-reduce:transition-none"
          >
            +{hiddenTagCount}
          </button>
        {/if}
      {/if}
    </div>

    <!-- Single-row icon-only segmented action group (desktop only; mobile uses bottom bar) -->
    <div class="relative hidden shrink-0 items-center lg:flex" bind:this={infoWrapRef}>
      <div
        role="group"
        aria-label="Aksi dokumen"
        class="inline-flex h-8 items-center divide-x divide-border rounded-lg border border-border bg-bg-muted/50"
      >
        <UITooltip
          text={isFavorited ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
          position="bottom"
          align="end"
        >
          <button
            type="button"
            aria-label={isFavorited ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
            aria-pressed={isFavorited}
            onclick={toggleBookmark}
            class={cn(
              'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-l-lg transition-colors motion-reduce:transition-none',
              isFavorited
                ? 'bg-amber-500/12 text-amber-500 hover:bg-amber-500/20'
                : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
            )}
          >
            <LucideBookmark class="size-3.5" filled={isFavorited} />
          </button>
        </UITooltip>

        <UITooltip text="Mode Presentasi (pisahkan slide dengan ---)" position="bottom" align="end">
          <button
            type="button"
            aria-label="Buka mode presentasi"
            onclick={openPresentation}
            class="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
          >
            <LucidePresentation class="size-3.5" />
          </button>
        </UITooltip>

        <UITooltip text="Lihat file Markdown mentah (.md)" position="bottom" align="end">
          <a
            href={`/raw/${doc.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Lihat Raw Markdown"
            class="inline-flex h-8 w-8 items-center justify-center text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
          >
            <BiMarkdown class="size-4" />
          </a>
        </UITooltip>

        <UITooltip
          text={copiedMd ? 'Tersalin!' : 'Salin isi Markdown (.md)'}
          position="bottom"
          align="end"
        >
          <button
            type="button"
            aria-label="Salin isi Markdown"
            onclick={() => void copyMarkdown()}
            class="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
          >
            {#if copiedMd}
              <LucideCheck class="size-3.5 text-emerald-500" />
            {:else}
              <LucideCopy class="size-3.5" />
            {/if}
          </button>
        </UITooltip>

        <UITooltip text="Unduh file Markdown (.md)" position="bottom" align="end">
          <button
            type="button"
            aria-label="Unduh file Markdown"
            onclick={exportMarkdown}
            class="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
          >
            <LucideDownload class="size-3.5" />
          </button>
        </UITooltip>

        <UITooltip text="Informasi dokumen Markdown" position="bottom" align="end">
          <button
            type="button"
            aria-label="Informasi dokumen"
            aria-expanded={infoOpen}
            onclick={() => (infoOpen = !infoOpen)}
            class={cn(
              'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-r-lg transition-colors motion-reduce:transition-none',
              infoOpen
                ? 'bg-accent-soft text-accent-strong'
                : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
            )}
          >
            <LucideInfo class="size-3.5" />
          </button>
        </UITooltip>
      </div>

      {#if infoOpen}
        <div
          transition:scale={{ duration: 120, start: 0.96 }}
          role="dialog"
          aria-label="Informasi dokumen Markdown"
          class="absolute top-[calc(100%+0.4rem)] right-0 z-40 w-80 max-w-[90vw] rounded-xl border border-border bg-bg-elevated p-4 text-xs shadow-2xl"
        >
          <p class="mb-3 text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
            Informasi Dokumen
          </p>

          <dl class="space-y-2.5">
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
                  title="Salin path"
                  class="shrink-0 cursor-pointer rounded p-1 text-fg-subtle transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
                >
                  <LucideCopy class="size-3.5" />
                </button>
              </dd>
            </div>

            <div>
              <dt class="text-[10px] font-medium text-fg-subtle uppercase">Slug URL</dt>
              <dd class="mt-0.5 truncate font-mono text-[11px] text-fg-muted">
                /docs/{doc.slug}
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
                      class="inline-flex items-center gap-1 rounded-full border border-border bg-bg-muted/70 px-2 py-0.5 font-mono text-[10px] font-medium text-fg-muted"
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
                <dt class="text-[10px] font-medium text-fg-subtle uppercase">Order</dt>
                <dd class="mt-0.5 font-mono text-fg">{doc.meta.order}</dd>
              </div>
              <div>
                <dt class="text-[10px] font-medium text-fg-subtle uppercase">Estimasi Baca</dt>
                <dd class="mt-0.5 text-fg">{wordCount} kata (~{readMinutes} mnt)</dd>
              </div>
            </div>

            <div>
              <dt class="text-[10px] font-medium text-fg-subtle uppercase">Diperbarui</dt>
              <dd class="mt-0.5 text-fg-muted">{formattedDate}</dd>
            </div>
          </dl>
        </div>
      {/if}
    </div>
  </div>

  {#if highlightQuery}
    <div
      class="sticky top-4 z-30 mb-5 flex items-center justify-between gap-3 rounded-lg border border-amber-400/75 bg-amber-100/95 px-3.5 py-2 text-xs text-zinc-900 shadow-md backdrop-blur-md dark:border-yellow-400/65 dark:bg-zinc-900/90 dark:text-yellow-100"
    >
      <span>
        Menyoroti kata: <strong class="font-semibold">"{highlightQuery}"</strong> ({hitCount} kecocokan)
      </span>
      <button
        type="button"
        onclick={clearHighlightQuery}
        aria-label="Hapus sorotan pencarian"
        class="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 font-medium text-zinc-800 transition-colors hover:bg-amber-200 dark:text-yellow-200 dark:hover:bg-yellow-400/25 motion-reduce:transition-none"
      >
        <LucideX class="size-3.5" />
        <span>Hapus</span>
      </button>
    </div>
  {/if}

  <article bind:this={articleRef} class="doc-prose">
    {@html doc.html}
  </article>

  <div class="mt-10 border-t border-border pt-6">
    {#if backlinks.length > 0}
      <div class="mb-6">
        <p class="mb-2.5 text-xs font-semibold tracking-wider text-fg-subtle uppercase">
          Dirujuk oleh ({backlinks.length})
        </p>
        <div class="flex flex-wrap gap-2">
          {#each backlinks as bl (bl.slug)}
            <a
              href={nodeHref(bl.slug)}
              class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-bg-muted/60 px-2.5 py-1 text-xs font-medium text-fg transition-colors hover:border-accent-strong hover:text-accent-strong motion-reduce:transition-none"
            >
              <LucideLink class="size-3 shrink-0 text-fg-subtle" />
              <span>{bl.title}</span>
            </a>
          {/each}
        </div>
      </div>
    {/if}

    <p class="mb-6 text-xs text-fg-subtle">Terakhir diperbarui: {formattedDate}</p>

    <div class="grid grid-cols-2 divide-x divide-border border-t border-border">
      {#if prevDoc}
        <a
          href={nodeHref(prevDoc.slug)}
          class="group flex min-w-0 flex-col py-3.5 pr-3 transition-colors hover:text-accent-strong motion-reduce:transition-none sm:py-4 sm:pr-5"
        >
          <span class="mb-1 inline-flex items-center gap-1.5 text-[11px] text-fg-subtle">
            <LucideArrowLeft
              class="size-3 shrink-0 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
            />
            <span>Sebelumnya</span>
          </span>
          <span
            class="line-clamp-1 text-xs font-medium text-fg transition-colors group-hover:text-accent-strong sm:line-clamp-2 sm:text-sm"
          >
            {prevDoc.title}
          </span>
        </a>
      {:else}
        <div class="py-3.5 pr-3 sm:py-4 sm:pr-5"></div>
      {/if}

      {#if nextDoc}
        <a
          href={nodeHref(nextDoc.slug)}
          class="group flex min-w-0 flex-col items-end py-3.5 pl-3 text-right transition-colors hover:text-accent-strong motion-reduce:transition-none sm:py-4 sm:pl-5"
        >
          <span class="mb-1 inline-flex items-center gap-1.5 text-[11px] text-fg-subtle">
            <span>Berikutnya</span>
            <LucideArrowRight
              class="size-3 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </span>
          <span
            class="line-clamp-1 text-xs font-medium text-fg transition-colors group-hover:text-accent-strong sm:line-clamp-2 sm:text-sm"
          >
            {nextDoc.title}
          </span>
        </a>
      {:else}
        <div class="py-3.5 pl-3 sm:py-4 sm:pl-5"></div>
      {/if}
    </div>
  </div>
</UIContainer>
