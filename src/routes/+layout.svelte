<script lang="ts">
  import '../app.css'
  import { onNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { Toaster } from 'svelte-sonner'
  import Header from '$lib/components/layouts/Header.svelte'
  import CollectionModal from '$lib/components/modals/collection-modal/index.svelte'
  import CreateDocModal from '$lib/components/modals/create-doc-modal/index.svelte'
  import DbmlCanvasModal from '$lib/components/modals/dbml-canvas-modal/index.svelte'
  import DeleteDocModal from '$lib/components/modals/delete-doc-modal/index.svelte'
  import ExcalidrawModal from '$lib/components/modals/excalidraw-modal/index.svelte'
  import FilePreviewModal from '$lib/components/modals/file-preview-modal/index.svelte'
  import MediaLightbox from '$lib/components/modals/media-lightbox/index.svelte'
  import MoveDocModal from '$lib/components/modals/move-doc-modal/index.svelte'
  import PresentationModal from '$lib/components/modals/presentation-modal/index.svelte'
  import SearchModal from '$lib/components/modals/search-modal/index.svelte'
  import ShortcutsModal from '$lib/components/modals/shortcuts-modal/index.svelte'
  import TableModal from '$lib/components/modals/table-modal/index.svelte'
  import TreeExplorerModal from '$lib/components/modals/tree-explorer-modal/index.svelte'
  import { bookmarksStore } from '$lib/stores/bookmarks.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { LayoutProps } from './$types'

  let { data, children }: LayoutProps = $props()
  let isMobile = $state(false)

  $effect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => {
      isMobile = mq.matches
    }
    sync()
    mq.addEventListener('change', sync)
    return () => {
      mq.removeEventListener('change', sync)
    }
  })

  $effect(() => {
    themeStore.init(data.theme)
    uiStore.initSidebar(data.sidebarCollapsed)
    uiStore.initLastDoc()
    void bookmarksStore.init()
  })

  $effect(() => {
    const pathname = page.url.pathname
    if (pathname.startsWith('/docs/')) {
      const docTitle = (page.data as { doc?: { meta?: { title?: string } } }).doc?.meta?.title
      uiStore.setLastDoc(pathname, docTitle ?? null)
    }
  })

  function handleGlobalKeydown(event: KeyboardEvent) {
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable ||
        target?.closest('.cm-editor')
      ) {
        return
      }
      event.preventDefault()
      if (uiStore.shortcutsOpen) uiStore.closeShortcuts()
      else uiStore.openShortcuts()
    } else if (event.key === 'Escape' && uiStore.shortcutsOpen) {
      uiStore.closeShortcuts()
    }
  }

  onNavigate((navigation) => {
    if (!document.startViewTransition) return
    return new Promise((resolve) => {
      document.startViewTransition(async () => {
        resolve()
        await navigation.complete
      })
    })
  })
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<div class="flex min-h-screen flex-col bg-bg text-fg">
  <Header />

  <main class="flex-1">
    {@render children()}
  </main>
</div>

<SearchModal />
<CreateDocModal />
<DeleteDocModal />
<MediaLightbox />
<DbmlCanvasModal />
<ExcalidrawModal />
<CollectionModal />
<TableModal />
<FilePreviewModal />
<PresentationModal />
<ShortcutsModal />
<TreeExplorerModal />
<MoveDocModal />

<Toaster position={isMobile ? 'top-center' : 'bottom-right'} richColors theme={themeStore.mode} />
