export type LightboxPayload =
  | { type: 'image'; src: string; alt: string }
  | { type: 'mermaid'; source: string; title: string }
  | { type: 'excalidraw'; source: string; title: string }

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
  collection?: { id: string; title: string; description: string }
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
  private sidebarInitialized = false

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

  reset() {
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
  }
}

export const uiStore = new UiStore()
