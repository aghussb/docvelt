export type LightboxPayload =
  | { type: 'image'; src: string; alt: string }
  | { type: 'mermaid'; source: string; title: string }
  | { type: 'excalidraw'; source: string; title: string }
  | { type: 'video'; src: string; title: string; downloadUrl?: string }
  | { type: 'youtube'; videoId: string; title: string; url: string }

export interface DbmlCanvasPayload {
  source: string
  title: string
}

export interface ExcalidrawModalPayload {
  source: string
  title: string
  blockIndex: number
  slug?: string
  rawDoc?: string
  onSave?: (nextJson: string) => void
}

export interface CollectionModalPayload {
  mode: 'create' | 'edit'
  collection?: {
    id: string
    title: string
    description: string
    icon?: string
    color?: string
    pageCount?: number
  }
}

export interface TableModalInitialData {
  headers: string[]
  alignments: Array<'left' | 'center' | 'right'>
  rows: string[][]
}

export interface TableModalPayload {
  mode?: 'create' | 'edit'
  initialData?: TableModalInitialData
  onInsert: (markdown: string) => void
}

export interface FilePreviewPayload {
  url: string
  name: string
  size?: string
  date?: string
  ext: string
}

export interface PresentationPayload {
  title: string
  body: string
  filePath?: string
}

export interface TreeExplorerPayload {
  focusSlug?: string
}

class UiStore {
  searchOpen = $state(false)
  createModalOpen = $state(false)
  mobileSidebarOpen = $state(false)
  sidebarCollapsed = $state(false)
  deleteTarget = $state<{ slug: string; title: string } | null>(null)
  lightbox = $state<LightboxPayload | null>(null)
  dbmlCanvas = $state<DbmlCanvasPayload | null>(null)
  excalidrawModal = $state<ExcalidrawModalPayload | null>(null)
  collectionModal = $state<CollectionModalPayload | null>(null)
  tableModal = $state<TableModalPayload | null>(null)
  filePreview = $state<FilePreviewPayload | null>(null)
  presentation = $state<PresentationPayload | null>(null)
  shortcutsOpen = $state(false)
  treeExplorerModal = $state<TreeExplorerPayload | null>(null)
  moveDocModal = $state<{ slug: string; title: string; order?: number } | null>(null)
  lastDocPath = $state<string | null>(null)
  lastDocTitle = $state<string | null>(null)
  sidebarInitialized = $state(false)
  private stopAnchorLock: (() => void) | null = null

  private preserveDocScrollAnchor() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return
    this.stopAnchorLock?.()

    const scrollEl = document.querySelector<HTMLElement>(
      '[data-doc-scroll] .simplebar-content-wrapper'
    )
    if (!scrollEl || scrollEl.scrollTop <= 2) return

    const scrollRect = scrollEl.getBoundingClientRect()
    const topThreshold = scrollRect.top + 16
    const candidates = scrollEl.querySelectorAll<HTMLElement>(
      'article h1, article h2, article h3, article h4, article p, article li, article pre, article .doc-table-wrap, article blockquote, article .doc-mermaid, article .doc-dbml, article .doc-file-card, article .doc-code-group'
    )

    let anchorEl: HTMLElement | null = null
    let savedOffset = 0
    for (const el of candidates) {
      const rect = el.getBoundingClientRect()
      if (rect.height === 0) continue
      if (rect.bottom > topThreshold) {
        anchorEl = el
        savedOffset = rect.top - scrollRect.top
        break
      }
    }
    if (!anchorEl) return

    let rafId = 0
    let active = true
    const startTime = performance.now()
    const duration = 420 // covers the 300ms sidebar + max-width CSS transitions

    const stop = () => {
      if (!active) return
      active = false
      if (rafId) cancelAnimationFrame(rafId)
      scrollEl.removeEventListener('wheel', stop)
      scrollEl.removeEventListener('touchstart', stop)
      scrollEl.removeEventListener('pointerdown', stop)
      if (this.stopAnchorLock === stop) this.stopAnchorLock = null
    }

    scrollEl.addEventListener('wheel', stop, { passive: true, once: true })
    scrollEl.addEventListener('touchstart', stop, { passive: true, once: true })
    scrollEl.addEventListener('pointerdown', stop, { passive: true, once: true })
    this.stopAnchorLock = stop

    const tick = (now: number) => {
      if (!active || !anchorEl?.isConnected) {
        stop()
        return
      }
      const nextTop = scrollEl.getBoundingClientRect().top
      const delta = anchorEl.getBoundingClientRect().top - nextTop - savedOffset
      if (Math.abs(delta) > 0.5) {
        scrollEl.scrollTop += delta
      }
      if (now - startTime < duration) {
        rafId = requestAnimationFrame(tick)
      } else {
        stop()
      }
    }

    rafId = requestAnimationFrame(tick)
  }

  openSearch() {
    this.searchOpen = true
  }

  closeSearch() {
    this.searchOpen = false
  }

  openCreateModal() {
    this.createModalOpen = true
  }

  closeCreateModal() {
    this.createModalOpen = false
  }

  toggleMobileSidebar() {
    this.mobileSidebarOpen = !this.mobileSidebarOpen
  }

  closeMobileSidebar() {
    this.mobileSidebarOpen = false
  }

  initSidebar(collapsed: boolean) {
    if (this.sidebarInitialized) return
    this.sidebarCollapsed = collapsed
    this.sidebarInitialized = true
  }

  setSidebarCollapsed(collapsed: boolean) {
    if (this.sidebarCollapsed !== collapsed) {
      this.preserveDocScrollAnchor()
    }
    this.sidebarCollapsed = collapsed
    this.sidebarInitialized = true
    if (typeof document !== 'undefined') {
      document.cookie = `docvelt_preview_wide=${collapsed ? '1' : '0'}; path=/; max-age=31536000; SameSite=Lax`
    }
  }

  requestDelete(target: { slug: string; title: string }) {
    this.deleteTarget = target
  }

  closeDelete() {
    this.deleteTarget = null
  }

  openMoveDoc(target: { slug: string; title: string; order?: number }) {
    this.moveDocModal = target
  }

  closeMoveDoc() {
    this.moveDocModal = null
  }

  openLightbox(payload: LightboxPayload) {
    this.lightbox = payload
  }

  closeLightbox() {
    this.lightbox = null
  }

  openDbmlCanvas(payload: DbmlCanvasPayload) {
    this.dbmlCanvas = payload
  }

  closeDbmlCanvas() {
    this.dbmlCanvas = null
  }

  openExcalidraw(payload: ExcalidrawModalPayload) {
    this.excalidrawModal = payload
  }

  closeExcalidraw() {
    this.excalidrawModal = null
  }

  openCollectionModal(payload: CollectionModalPayload) {
    this.collectionModal = payload
  }

  closeCollectionModal() {
    this.collectionModal = null
  }

  openTableModal(payload: TableModalPayload) {
    this.tableModal = payload
  }

  closeTableModal() {
    this.tableModal = null
  }

  openFilePreview(payload: FilePreviewPayload) {
    this.filePreview = payload
  }

  closeFilePreview() {
    this.filePreview = null
  }

  openPresentation(payload: PresentationPayload) {
    this.presentation = payload
  }

  closePresentation() {
    this.presentation = null
  }

  openShortcuts() {
    this.shortcutsOpen = true
  }

  closeShortcuts() {
    this.shortcutsOpen = false
  }

  openTreeExplorer(focusSlug?: string) {
    this.treeExplorerModal = { focusSlug }
  }

  closeTreeExplorer() {
    this.treeExplorerModal = null
  }

  initLastDoc() {
    if (typeof window === 'undefined') return
    try {
      const raw = sessionStorage.getItem('docvelt_last_doc')
      if (!raw) return
      const parsed = JSON.parse(raw) as { path?: string; title?: string | null }
      if (parsed.path && parsed.path.startsWith('/docs/')) {
        this.lastDocPath = parsed.path
        this.lastDocTitle = parsed.title ?? null
      }
    } catch {
      // Ignore storage errors
    }
  }

  setLastDoc(pathname: string, title?: string | null) {
    if (!pathname.startsWith('/docs/')) return
    this.lastDocPath = pathname
    this.lastDocTitle = title ?? null
    if (typeof window === 'undefined') return
    try {
      sessionStorage.setItem(
        'docvelt_last_doc',
        JSON.stringify({ path: pathname, title: title ?? null })
      )
    } catch {
      // Ignore storage errors
    }
  }

  reset() {
    this.stopAnchorLock?.()
    this.searchOpen = false
    this.createModalOpen = false
    this.mobileSidebarOpen = false
    this.sidebarCollapsed = false
    this.deleteTarget = null
    this.lightbox = null
    this.dbmlCanvas = null
    this.excalidrawModal = null
    this.collectionModal = null
    this.tableModal = null
    this.filePreview = null
    this.presentation = null
    this.shortcutsOpen = false
    this.treeExplorerModal = null
    this.lastDocPath = null
    this.lastDocTitle = null
  }
}

export const uiStore = new UiStore()
