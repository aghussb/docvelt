<script lang="ts">
  import { untrack } from 'svelte'
  import { invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { scale } from 'svelte/transition'
  import { toast } from 'svelte-sonner'
  import BiMarkdown from '$lib/components/icons/bi/BiMarkdown.svelte'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideArrowRight from '$lib/components/icons/lucide/LucideArrowRight.svelte'
  import LucideBookmark from '$lib/components/icons/lucide/LucideBookmark.svelte'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideCopy from '$lib/components/icons/lucide/LucideCopy.svelte'
  import LucideDownload from '$lib/components/icons/lucide/LucideDownload.svelte'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideInfo from '$lib/components/icons/lucide/LucideInfo.svelte'
  import LucideLink from '$lib/components/icons/lucide/LucideLink.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucidePencil from '$lib/components/icons/lucide/LucidePencil.svelte'
  import LucidePresentation from '$lib/components/icons/lucide/LucidePresentation.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'
  import { apiUpdateDoc } from '$lib/api/docs'
  import { bookmarksStore } from '$lib/stores/bookmarks.svelte'
  import { readingStore } from '$lib/stores/reading.svelte'
  import { recentDocsStore } from '$lib/stores/recent.svelte'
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
  let exportWrapRef = $state<HTMLElement | null>(null)
  let readingWrapRef = $state<HTMLElement | null>(null)
  let infoOpen = $state(false)
  let exportOpen = $state(false)
  let readingOpen = $state(false)
  let scrollProgress = $state(0)
  let hitCount = $state(0)
  let dismissedForQuery = $state<string | null>(null)
  let copiedMd = $state(false)
  let exportingDocx = $state(false)
  let todoSaveTimer: ReturnType<typeof setTimeout> | null = null
  let latestRawForTodos = $state('')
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

  onClickOutside(
    () => exportWrapRef,
    () => {
      if (exportOpen) exportOpen = false
    }
  )

  onClickOutside(
    () => readingWrapRef,
    () => {
      if (readingOpen) readingOpen = false
    }
  )

  $effect(() => {
    const slug = doc.slug
    const title = doc.meta.title
    untrack(() => recentDocsStore.record(slug, title))
  })

  $effect(() => {
    if (typeof window === 'undefined') return
    const _slug = doc.slug
    const scrollEl = document.querySelector<HTMLElement>(
      '[data-doc-scroll] .simplebar-content-wrapper'
    )
    const updateProgress = () => {
      if (scrollEl) {
        const max = scrollEl.scrollHeight - scrollEl.clientHeight
        scrollProgress = max > 0 ? Math.min(100, Math.max(0, (scrollEl.scrollTop / max) * 100)) : 0
      } else {
        const max = document.documentElement.scrollHeight - window.innerHeight
        scrollProgress = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0
      }
    }
    updateProgress()
    const target: EventTarget = scrollEl ?? window
    target.addEventListener('scroll', updateProgress, { passive: true })
    return () => target.removeEventListener('scroll', updateProgress)
  })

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
  }

  const rawHighlightParam = $derived((page.url.searchParams.get('highlight') ?? '').trim())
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

  function extractYouTubeId(rawUrl: string): string | null {
    try {
      const u = new URL(rawUrl, window.location.origin)
      const host = u.hostname.replace(/^www\./, '').toLowerCase()
      if (host === 'youtu.be') {
        const id = u.pathname.replace(/^\/+/, '').split('/')[0]
        return id && /^[a-zA-Z0-9_-]{6,}$/.test(id) ? id : null
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        if (u.pathname === '/watch') {
          const id = u.searchParams.get('v')
          return id && /^[a-zA-Z0-9_-]{6,}$/.test(id) ? id : null
        }
        const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{6,})/)
        return m?.[1] ?? null
      }
    } catch {
      return null
    }
    return null
  }

  function isDirectVideoUrl(rawUrl: string): boolean {
    const clean = rawUrl.split('#')[0].split('?')[0].toLowerCase()
    return /\.(mp4|webm|mov|m4v|ogv|ogg)$/.test(clean)
  }

  $effect(() => {
    latestRawForTodos = doc.raw
    if (todoSaveTimer) {
      clearTimeout(todoSaveTimer)
      todoSaveTimer = null
    }
  })

  /**
   * Toggle the N-th task checkbox INSIDE `::todo ... ::` blocks only (matches rendered card order).
   */
  function toggleTaskLineInRaw(raw: string, targetIndex: number, checked: boolean): string {
    const lines = raw.replace(/\r\n/g, '\n').split('\n')
    let inFence = false
    let inTodo = false
    let taskIdx = 0
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (/^```/.test(line.trimStart())) {
        inFence = !inFence
        continue
      }
      if (inFence) continue
      if (!inTodo && /^::todo(?:\{[^}]*\})?\s*$/.test(line)) {
        inTodo = true
        continue
      }
      if (inTodo && /^::\s*$/.test(line)) {
        inTodo = false
        continue
      }
      if (!inTodo) continue
      const m = /^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\].*)$/.exec(line)
      if (!m) continue
      if (taskIdx === targetIndex) {
        lines[i] = `${m[1]}${checked ? 'x' : ' '}${m[3]}`
        break
      }
      taskIdx++
    }
    return lines.join('\n')
  }

  function setCardStatus(card: HTMLElement | null, text: string) {
    if (!card) return
    const el = card.querySelector<HTMLElement>('[data-todo-status]')
    if (el) el.textContent = text
  }

  function scheduleTodoSave(targetSlug: string, activeCard: HTMLElement | null) {
    setCardStatus(activeCard, 'Menunggu simpan...')
    if (todoSaveTimer) clearTimeout(todoSaveTimer)
    todoSaveTimer = setTimeout(async () => {
      todoSaveTimer = null
      setCardStatus(activeCard, 'Menyimpan...')
      try {
        const res = await apiUpdateDoc(targetSlug, latestRawForTodos)
        if (!res.success) {
          setCardStatus(activeCard, '')
          toast.error(res.message || 'Gagal menyimpan perubahan checklist')
          return
        }
        setCardStatus(activeCard, 'Tersimpan')
        await invalidateAll()
        window.setTimeout(() => {
          if (activeCard?.querySelector('[data-todo-status]')?.textContent === 'Tersimpan') {
            setCardStatus(activeCard, '')
          }
        }, 1600)
      } catch {
        setCardStatus(activeCard, '')
        toast.error('Gagal menyimpan perubahan checklist')
      }
    }, 800)
  }

  function attachInteractiveTodos(container: HTMLElement) {
    const _html = doc.html

    const syncCard = (card: HTMLElement) => {
      const boxes = Array.from(card.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
      const total = boxes.length
      const done = boxes.filter((b) => b.checked).length
      const pct = total > 0 ? Math.round((done / total) * 100) : 0
      card.classList.toggle('is-complete', total > 0 && done === total)
      const countEl = card.querySelector<HTMLElement>('[data-todo-count]')
      const fillEl = card.querySelector<HTMLElement>('[data-todo-fill]')
      if (countEl) countEl.textContent = `${done}/${total} (${pct}%)`
      if (fillEl) fillEl.style.width = `${pct}%`
    }

    const syncAll = () => {
      const cards = Array.from(container.querySelectorAll<HTMLElement>('.doc-todo-card[data-todo]'))
      let globalIdx = 0
      for (const card of cards) {
        const boxes = Array.from(card.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
        for (const box of boxes) {
          box.disabled = false
          box.dataset.todoIndex = String(globalIdx++)
          const li = box.closest('li')
          if (li) li.classList.toggle('is-checked', box.checked)
        }
        syncCard(card)
      }
    }

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (!target) return
      const card = target.closest<HTMLElement>('.doc-todo-card[data-todo]')
      if (!card || !container.contains(card)) return
      if (target instanceof HTMLInputElement && target.type === 'checkbox') return
      if (target.closest('a, button, input, textarea, select')) return
      const li = target.closest('li')
      if (!li || !card.contains(li)) return
      const box = li.querySelector<HTMLInputElement>(':scope > input[type="checkbox"]')
      if (!box) return
      box.checked = !box.checked
      box.dispatchEvent(new Event('change', { bubbles: true }))
    }

    const onChange = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') return
      const card = target.closest<HTMLElement>('.doc-todo-card[data-todo]')
      if (!card || !container.contains(card)) return
      const idx = Number.parseInt(target.dataset.todoIndex ?? '-1', 10)
      if (Number.isNaN(idx) || idx < 0) return

      const li = target.closest('li')
      if (li) li.classList.toggle('is-checked', target.checked)
      syncCard(card)

      latestRawForTodos = toggleTaskLineInRaw(latestRawForTodos || doc.raw, idx, target.checked)
      scheduleTodoSave(doc.slug, card)
    }

    syncAll()
    container.addEventListener('change', onChange)
    container.addEventListener('click', onClick)
    return () => {
      container.removeEventListener('change', onChange)
      container.removeEventListener('click', onClick)
    }
  }

  function smoothScrollToHash(id: string, updateUrl = true) {
    if (!id || typeof window === 'undefined') return
    const targetEl = document.getElementById(id)
    const hash = `#${id}`
    if (updateUrl) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}${hash}`
      )
    }
    if (!targetEl) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth'
    const scrollContainer = document.querySelector<HTMLElement>(
      '[data-doc-scroll] .simplebar-content-wrapper'
    )
    if (scrollContainer) {
      const top =
        targetEl.getBoundingClientRect().top -
        scrollContainer.getBoundingClientRect().top +
        scrollContainer.scrollTop -
        28
      scrollContainer.scrollTo({ top: Math.max(0, top), behavior })
    } else {
      targetEl.scrollIntoView({ behavior, block: 'start' })
    }
    // Subtle pulse highlight on footnote targets
    if (id.startsWith('fn-') || id.startsWith('fnref-')) {
      targetEl.classList.remove('is-hash-highlight')
      void targetEl.offsetWidth
      targetEl.classList.add('is-hash-highlight')
    }
  }

  $effect(() => {
    const hash = page.url.hash
    const _slug = doc.slug
    if (!hash || hash.length < 2) return
    const id = decodeURIComponent(hash.slice(1))
    const timer = setTimeout(() => smoothScrollToHash(id, false), 60)
    return () => clearTimeout(timer)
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
        const nextUrl = `${window.location.origin}${window.location.pathname}${hash}`
        smoothScrollToHash(id, true)
        void navigator.clipboard.writeText(nextUrl).then(() => {
          toast.success(`Tautan ${hash} disalin`)
        })
      }
      return
    }

    // 0b. Any in-page hash link (#fn-..., #fnref-..., #section) -> smooth scroll inside SimpleBar
    const hashLink = target.closest<HTMLAnchorElement>('a[href^="#"]')
    if (hashLink) {
      const rawHref = hashLink.getAttribute('href') ?? ''
      if (rawHref.length > 1) {
        event.preventDefault()
        const id = decodeURIComponent(rawHref.slice(1))
        smoothScrollToHash(id, true)
        return
      }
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

      // Video files open directly in MediaLightbox player
      if (['mp4', 'webm', 'mov', 'm4v', 'ogv', 'ogg'].includes(ext)) {
        uiStore.openLightbox({
          type: 'video',
          src: `${url}?inline=1`,
          title: name,
          downloadUrl: url
        })
        return
      }

      uiStore.openFilePreview({ url, name, size, date, ext })
      return
    }

    // 1b. YouTube & direct video links open directly in MediaLightbox
    const linkEl = target.closest<HTMLAnchorElement>('a[href]')
    if (
      linkEl &&
      !linkEl.hasAttribute('data-heading-anchor') &&
      !linkEl.hasAttribute('data-file-download')
    ) {
      const href = linkEl.getAttribute('href') ?? ''
      const ytId = extractYouTubeId(href)
      if (ytId) {
        event.preventDefault()
        uiStore.openLightbox({
          type: 'youtube',
          videoId: ytId,
          title: linkEl.textContent?.trim() || 'Video YouTube',
          url: href
        })
        return
      }
      if (isDirectVideoUrl(href)) {
        event.preventDefault()
        const filename = href.split('#')[0].split('?')[0].split('/').pop() || 'video.mp4'
        uiStore.openLightbox({
          type: 'video',
          src: href.startsWith('/files/') && !href.includes('?') ? `${href}?inline=1` : href,
          title: linkEl.textContent?.trim() || filename,
          downloadUrl: href
        })
        return
      }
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

    // 2b. ::tabs general content tab switching
    const contentTabBtn = target.closest<HTMLButtonElement>('button[data-tab-btn]')
    if (contentTabBtn) {
      const group = contentTabBtn.closest('.doc-tabs')
      const tabIdx = contentTabBtn.dataset.tabBtn
      if (!group || tabIdx === undefined) return

      for (const btn of group.querySelectorAll<HTMLButtonElement>('button[data-tab-btn]')) {
        btn.classList.toggle('is-active', btn.dataset.tabBtn === tabIdx)
      }
      for (const panel of group.querySelectorAll<HTMLElement>('[data-tab-panel]')) {
        panel.classList.toggle('is-active', panel.dataset.tabPanel === tabIdx)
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

<div
  aria-hidden="true"
  class="no-print pointer-events-none fixed top-0 left-0 z-50 h-0.5 bg-accent-strong transition-[width] duration-75 ease-out"
  style={`width: ${scrollProgress}%`}
></div>

<UIContainer
  el="section"
  class={cn(
    'pt-5 pb-24 transition-[max-width,padding] duration-300 ease-in-out motion-reduce:transition-none lg:py-8',
    (uiStore.sidebarInitialized ? uiStore.sidebarCollapsed : Boolean(page.data.sidebarCollapsed))
      ? 'max-w-[75rem] px-4 sm:px-6'
      : 'max-w-[48rem] px-4 sm:px-6 lg:px-10'
  )}
>
  <div class="no-print mb-0 flex items-center justify-between gap-3 lg:mb-5">
    <!-- Left: Updated Date -->
    <div class="flex min-w-0 items-center">
      <span class="hidden shrink-0 text-xs whitespace-nowrap text-fg-subtle lg:inline">
        {formattedDate}
      </span>
    </div>

    <!-- Desktop top actions: Tipografi + Bookmark + Edit halaman + Split Copy Markdown dropdown -->
    <div class="relative hidden shrink-0 items-center gap-2 lg:flex" bind:this={infoWrapRef}>
      <div class="relative" bind:this={readingWrapRef}>
        <UITooltip text="Pengaturan Fokus Baca" position="bottom" align="end">
          <button
            type="button"
            aria-label="Pengaturan Fokus Baca"
            aria-expanded={readingOpen}
            onclick={() => (readingOpen = !readingOpen)}
            class={cn(
              'inline-flex h-8 cursor-pointer items-center justify-center rounded-lg border px-2 font-serif text-xs font-semibold transition-colors motion-reduce:transition-none',
              readingOpen || !readingStore.isDefault
                ? 'border-accent-strong/40 bg-accent-soft text-accent-strong'
                : 'border-border bg-bg-muted/50 text-fg-muted hover:bg-bg-muted hover:text-fg'
            )}
          >
            Aa
          </button>
        </UITooltip>

        {#if readingOpen}
          <div
            transition:scale={{ duration: 120, start: 0.96 }}
            class="absolute top-full right-0 z-40 mt-1.5 w-60 rounded-xl border border-border-strong bg-bg-elevated p-3 shadow-2xl"
          >
            <div class="mb-2.5 flex items-center justify-between">
              <span class="text-[11px] font-semibold text-fg">Fokus Baca</span>
              {#if !readingStore.isDefault}
                <button
                  type="button"
                  onclick={() => readingStore.reset()}
                  class="cursor-pointer text-[10px] font-medium text-accent-strong hover:underline"
                >
                  Reset
                </button>
              {/if}
            </div>

            <div class="space-y-2.5">
              <div>
                <span class="mb-1 block text-[10px] font-medium text-fg-subtle uppercase">
                  Ukuran Font
                </span>
                <div
                  class="grid grid-cols-3 gap-1 rounded-lg border border-border bg-bg-muted p-0.5"
                >
                  {#each [{ id: 'sm', label: 'Kecil' }, { id: 'md', label: 'Normal' }, { id: 'lg', label: 'Besar' }] as opt (opt.id)}
                    <button
                      type="button"
                      onclick={() => readingStore.setFontSize(opt.id as 'sm' | 'md' | 'lg')}
                      class={cn(
                        'cursor-pointer rounded-md py-1 text-[11px] font-medium transition-colors',
                        readingStore.fontSize === opt.id
                          ? 'bg-bg text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      )}
                    >
                      {opt.label}
                    </button>
                  {/each}
                </div>
              </div>

              <div>
                <span class="mb-1 block text-[10px] font-medium text-fg-subtle uppercase">
                  Jarak Baris
                </span>
                <div
                  class="grid grid-cols-3 gap-1 rounded-lg border border-border bg-bg-muted p-0.5"
                >
                  {#each [{ id: 'tight', label: 'Rapat' }, { id: 'normal', label: 'Normal' }, { id: 'relaxed', label: 'Lega' }] as opt (opt.id)}
                    <button
                      type="button"
                      onclick={() =>
                        readingStore.setLineHeight(opt.id as 'tight' | 'normal' | 'relaxed')}
                      class={cn(
                        'cursor-pointer rounded-md py-1 text-[11px] font-medium transition-colors',
                        readingStore.lineHeight === opt.id
                          ? 'bg-bg text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      )}
                    >
                      {opt.label}
                    </button>
                  {/each}
                </div>
              </div>

              <div>
                <span class="mb-1 block text-[10px] font-medium text-fg-subtle uppercase">
                  Lebar Kolom
                </span>
                <div
                  class="grid grid-cols-3 gap-1 rounded-lg border border-border bg-bg-muted p-0.5"
                >
                  {#each [{ id: 'narrow', label: 'Ringkas' }, { id: 'normal', label: 'Normal' }, { id: 'wide', label: 'Lebar' }] as opt (opt.id)}
                    <button
                      type="button"
                      onclick={() => readingStore.setWidth(opt.id as 'narrow' | 'normal' | 'wide')}
                      class={cn(
                        'cursor-pointer rounded-md py-1 text-[11px] font-medium transition-colors',
                        readingStore.width === opt.id
                          ? 'bg-bg text-fg shadow-xs'
                          : 'text-fg-muted hover:text-fg'
                      )}
                    >
                      {opt.label}
                    </button>
                  {/each}
                </div>
              </div>
            </div>
          </div>
        {/if}
      </div>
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
            'inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border transition-colors motion-reduce:transition-none',
            isFavorited
              ? 'border-amber-500/40 bg-amber-500/12 text-amber-500 hover:bg-amber-500/20'
              : 'bg-bg-muted/50 text-fg-muted hover:bg-bg-muted hover:text-fg'
          )}
        >
          <LucideBookmark class="size-3.5" filled={isFavorited} />
        </button>
      </UITooltip>

      <a
        href={`/edit/${doc.slug}`}
        class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-bg-muted/50 px-2.5 text-xs font-medium whitespace-nowrap text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
      >
        <LucidePencil class="size-3.5 text-accent-strong" />
        <span>Edit halaman</span>
      </a>

      <!-- Split Copy Markdown button + caret dropdown -->
      <div
        class="relative inline-flex h-8 items-center divide-x divide-border rounded-lg border border-border bg-bg-muted/50"
        bind:this={exportWrapRef}
      >
        <button
          type="button"
          aria-label="Salin isi Markdown"
          onclick={() => void copyMarkdown()}
          class="inline-flex h-full cursor-pointer items-center gap-1.5 rounded-l-lg px-2.5 text-xs font-medium whitespace-nowrap text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
        >
          {#if copiedMd}
            <LucideCheck class="size-3.5 text-emerald-500" />
            <span>Tersalin</span>
          {:else}
            <LucideCopy class="size-3.5 text-fg-muted" />
            <span>Copy markdown</span>
          {/if}
        </button>

        <button
          type="button"
          aria-label="Aksi dokumen lainnya"
          aria-expanded={exportOpen}
          onclick={() => {
            infoOpen = false
            exportOpen = !exportOpen
          }}
          class={cn(
            'inline-flex h-full w-7 cursor-pointer items-center justify-center rounded-r-lg text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none',
            exportOpen && 'bg-bg-muted text-fg'
          )}
        >
          {#if exportingDocx}
            <LucideLoaderCircle class="size-3.5 animate-spin motion-reduce:animate-none" />
          {:else}
            <LucideChevronDown class="size-3.5" />
          {/if}
        </button>

        {#if exportOpen}
          <div
            transition:scale={{ duration: 110, start: 0.96 }}
            role="menu"
            aria-label="Aksi dokumen lainnya"
            class="absolute top-full right-0 z-40 mt-1.5 w-52 rounded-xl border border-border-strong bg-bg-elevated p-1 shadow-xl"
          >
            <button
              type="button"
              role="menuitem"
              disabled={exportingDocx}
              onclick={() => {
                exportOpen = false
                void exportDocx()
              }}
              class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-fg transition-colors hover:bg-bg-muted disabled:opacity-60"
            >
              <LucideFileText class="size-3.5 text-fg-subtle" />
              <span>Export Word (.docx)</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onclick={() => {
                exportOpen = false
                window.print()
              }}
              class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-fg transition-colors hover:bg-bg-muted"
            >
              <LucideDownload class="size-3.5 text-fg-subtle" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onclick={() => {
                exportOpen = false
                exportMarkdown()
              }}
              class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-fg transition-colors hover:bg-bg-muted"
            >
              <LucideDownload class="size-3.5 text-fg-subtle" />
              <span>Unduh Markdown (.md)</span>
            </button>

            <div class="my-1 h-px bg-border"></div>

            <a
              href={`/raw/${doc.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onclick={() => (exportOpen = false)}
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-fg transition-colors hover:bg-bg-muted"
            >
              <BiMarkdown class="size-3.5 text-fg-subtle" />
              <span>Lihat Raw Markdown</span>
            </a>
            <button
              type="button"
              role="menuitem"
              onclick={() => {
                exportOpen = false
                infoOpen = !infoOpen
              }}
              class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-fg transition-colors hover:bg-bg-muted"
            >
              <LucideInfo class="size-3.5 text-fg-subtle" />
              <span>Informasi Dokumen</span>
            </button>
          </div>
        {/if}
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

  <article
    bind:this={articleRef}
    {@attach attachInteractiveTodos}
    class={cn(
      'doc-prose transition-[font-size,line-height] duration-200',
      readingStore.maxWidthClass
    )}
    style={`font-size: ${readingStore.fontSizeCss}; line-height: ${readingStore.lineHeightCss};`}
  >
    {@html doc.html}
  </article>

  {#if docTags.length > 0 || backlinks.length > 0 || prevDoc || nextDoc}
    <div class="mt-10 space-y-6">
      {#if docTags.length > 0 || backlinks.length > 0}
        <div
          class={cn(
            'grid gap-6 border-t border-border pt-6',
            docTags.length > 0 && backlinks.length > 0 ? 'sm:grid-cols-2' : 'grid-cols-1'
          )}
        >
          {#if docTags.length > 0}
            <div>
              <p class="mb-2.5 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                Tag
              </p>
              <div class="flex flex-wrap items-center gap-1.5">
                {#each docTags as tag (tag)}
                  <a
                    href={`/tags?tag=${encodeURIComponent(tag)}`}
                    class="inline-flex items-center rounded-md border border-border/80 bg-bg-muted/40 px-2 py-0.5 font-mono text-[11px] font-medium text-fg-muted transition-colors hover:border-accent-strong hover:bg-accent-soft hover:text-accent-strong motion-reduce:transition-none"
                  >
                    <span class="text-accent-strong">#</span>{tag}
                  </a>
                {/each}
              </div>
            </div>
          {/if}

          {#if backlinks.length > 0}
            <div>
              <p class="mb-2.5 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                Dirujuk oleh ({backlinks.length})
              </p>
              <ul class="space-y-1.5">
                {#each backlinks as bl (bl.slug)}
                  <li>
                    <a
                      href={nodeHref(bl.slug)}
                      class="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted transition-colors hover:text-accent-strong motion-reduce:transition-none"
                    >
                      <LucideLink class="size-3 shrink-0 text-fg-subtle" />
                      <span class="underline-offset-2 hover:underline">{bl.title}</span>
                    </a>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}
        </div>
      {/if}

      {#if prevDoc || nextDoc}
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {#if prevDoc}
            <a
              href={nodeHref(prevDoc.slug)}
              class="group flex min-w-0 flex-col rounded-xl border border-border bg-bg-elevated px-4 py-3.5 transition-colors hover:border-accent-strong/50 hover:bg-bg-muted/40 motion-reduce:transition-none"
            >
              <span class="mb-1 inline-flex items-center gap-1.5 text-[11px] text-fg-subtle">
                <LucideArrowLeft
                  class="size-3 shrink-0 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
                />
                <span>Sebelumnya</span>
              </span>
              <span
                class="line-clamp-1 text-sm font-medium text-fg transition-colors group-hover:text-accent-strong"
              >
                {prevDoc.title}
              </span>
            </a>
          {/if}

          {#if nextDoc}
            <a
              href={nodeHref(nextDoc.slug)}
              class={cn(
                'group flex min-w-0 flex-col items-end rounded-xl border border-border bg-bg-elevated px-4 py-3.5 text-right transition-colors hover:border-accent-strong/50 hover:bg-bg-muted/40 motion-reduce:transition-none',
                !prevDoc && 'sm:col-start-2'
              )}
            >
              <span class="mb-1 inline-flex items-center gap-1.5 text-[11px] text-fg-subtle">
                <span>Berikutnya</span>
                <LucideArrowRight
                  class="size-3 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                />
              </span>
              <span
                class="line-clamp-1 text-sm font-medium text-fg transition-colors group-hover:text-accent-strong"
              >
                {nextDoc.title}
              </span>
            </a>
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</UIContainer>
