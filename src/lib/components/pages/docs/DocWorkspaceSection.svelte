<script lang="ts">
  import { page } from '$app/state'
  import { fly } from 'svelte/transition'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import MobileDocsBottomBar from '$lib/components/layouts/MobileDocsBottomBar.svelte'
  import Sidebar from '$lib/components/layouts/Sidebar.svelte'
  import SidebarNode from '$lib/components/layouts/SidebarNode.svelte'
  import TableOfContents from '$lib/components/layouts/TableOfContents.svelte'
  import DocViewer from '$lib/components/pages/docs/DocViewer.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocDocument, DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'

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

  let contentWrapEl = $state<HTMLElement | null>(null)
  let quickScrollHostEl = $state<HTMLElement | null>(null)
  let quickDragging = $state(false)
  let readProgress = $state(0)
  let quickSidebarOpen = $state(false)
  let quickSidebarTimer: ReturnType<typeof setTimeout> | null = null
  const quickTree = $derived((page.data.collectionTree ?? page.data.tree ?? []) as DocNode[])
  const isSidebarCollapsed = $derived(
    uiStore.sidebarInitialized ? uiStore.sidebarCollapsed : Boolean(page.data.sidebarCollapsed)
  )

  function openQuickSidebar() {
    if (quickSidebarTimer) {
      clearTimeout(quickSidebarTimer)
      quickSidebarTimer = null
    }
    quickSidebarOpen = true
  }

  function scheduleCloseQuickSidebar() {
    if (quickDragging) return
    if (quickSidebarTimer) clearTimeout(quickSidebarTimer)
    quickSidebarTimer = setTimeout(() => {
      if (quickDragging) return
      quickSidebarOpen = false
      quickSidebarTimer = null
    }, 160)
  }

  // Horizontal drag-to-scroll for quick hover sidebar (matches Sidebar.svelte)
  $effect(() => {
    const host = quickScrollHostEl
    if (!quickSidebarOpen || !host) return

    let scrollEl: HTMLElement | null = null
    let isPointerDown = false
    let hasDragged = false
    let startX = 0
    let startScrollLeft = 0

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || !scrollEl) return
      if (scrollEl.scrollWidth <= scrollEl.clientWidth + 1) return
      const target = e.target as HTMLElement | null
      if (target?.closest('button, input, select, textarea')) return
      e.preventDefault()
      isPointerDown = true
      hasDragged = false
      startX = e.clientX
      startScrollLeft = scrollEl.scrollLeft
      quickDragging = true
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!isPointerDown || !scrollEl) return
      if ((e.buttons & 1) === 0) {
        onMouseUp()
        return
      }
      const dx = e.clientX - startX
      if (Math.abs(dx) > 4) hasDragged = true
      scrollEl.scrollLeft = startScrollLeft - dx
    }

    const onMouseUp = () => {
      if (!isPointerDown) return
      isPointerDown = false
      quickDragging = false
    }

    const onClickCapture = (e: MouseEvent) => {
      if (hasDragged) {
        e.preventDefault()
        e.stopPropagation()
        hasDragged = false
      }
    }

    const bind = () => {
      scrollEl = host.querySelector<HTMLElement>('.simplebar-content-wrapper')
      if (!scrollEl) return false
      scrollEl.addEventListener('mousedown', onMouseDown)
      scrollEl.addEventListener('click', onClickCapture, true)
      return true
    }

    let timer: ReturnType<typeof setTimeout> | undefined
    if (!bind()) timer = setTimeout(bind, 80)

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('blur', onMouseUp)
    window.addEventListener('pointercancel', onMouseUp)

    return () => {
      if (timer) clearTimeout(timer)
      quickDragging = false
      scrollEl?.removeEventListener('mousedown', onMouseDown)
      scrollEl?.removeEventListener('click', onClickCapture, true)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('blur', onMouseUp)
      window.removeEventListener('pointercancel', onMouseUp)
    }
  })

  $effect(() => {
    const _slug = doc.slug
    readProgress = 0
    quickSidebarOpen = false
    const host = contentWrapEl
    if (!host) return

    let scrollEl: HTMLElement | null = null
    let cleanup: (() => void) | null = null

    const bind = () => {
      scrollEl = host.querySelector<HTMLElement>('.simplebar-content-wrapper')
      if (!scrollEl) return false
      const update = () => {
        if (!scrollEl) return
        const max = scrollEl.scrollHeight - scrollEl.clientHeight
        readProgress = max > 0 ? Math.min(100, Math.max(0, (scrollEl.scrollTop / max) * 100)) : 0
      }
      update()
      scrollEl.addEventListener('scroll', update, { passive: true })
      cleanup = () => scrollEl?.removeEventListener('scroll', update)
      return true
    }

    if (!bind()) {
      const timer = setTimeout(bind, 120)
      return () => {
        clearTimeout(timer)
        cleanup?.()
      }
    }

    return () => cleanup?.()
  })

  function normalizeWheelDelta(event: WheelEvent, container: HTMLElement): number {
    if (event.deltaMode === 1) return event.deltaY * 16
    if (event.deltaMode === 2) return event.deltaY * container.clientHeight
    return event.deltaY
  }

  function handleOuterWheel(event: WheelEvent) {
    const contentScroll = contentWrapEl?.querySelector<HTMLElement>('.simplebar-content-wrapper')
    if (!contentScroll) return

    const target = event.target as HTMLElement | null
    if (target && contentWrapEl?.contains(target)) return

    const otherScroll = target?.closest<HTMLElement>('.simplebar-content-wrapper')
    if (otherScroll && otherScroll !== contentScroll) {
      const canScrollDown =
        event.deltaY > 0 &&
        otherScroll.scrollTop + otherScroll.clientHeight < otherScroll.scrollHeight - 1
      const canScrollUp = event.deltaY < 0 && otherScroll.scrollTop > 1
      if (canScrollDown || canScrollUp) return
    }

    event.preventDefault()
    contentScroll.scrollTop += normalizeWheelDelta(event, contentScroll)
  }
</script>

<div onwheel={handleOuterWheel} class="relative h-[calc(100dvh-4rem)] w-full overflow-hidden">
  <div
    aria-hidden="true"
    class="no-print pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-accent/35 to-transparent"
  ></div>
  <div
    aria-hidden="true"
    class="pointer-events-none absolute top-0 left-0 z-30 h-[2px] bg-accent-strong transition-[width] duration-100 ease-out motion-reduce:transition-none"
    style={`width: ${readProgress}%`}
  ></div>

  <!-- Wide-preview sticky top-left FAB that reveals a full-height left navigation Sidebar on hover -->
  {#if isSidebarCollapsed && quickTree.length > 0}
    <div
      role="region"
      aria-label="Navigasi cepat sidebar kiri"
      class="no-print hidden lg:block"
      onmouseenter={openQuickSidebar}
      onmouseleave={scheduleCloseQuickSidebar}
    >
      <button
        type="button"
        aria-label="Tampilkan navigasi struktur folder"
        aria-expanded={quickSidebarOpen}
        onclick={() => (quickSidebarOpen = !quickSidebarOpen)}
        class={cn(
          'absolute top-4 left-4 z-40 inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border shadow-md backdrop-blur-md transition-all duration-150 motion-reduce:transition-none',
          quickSidebarOpen
            ? 'pointer-events-none opacity-0'
            : 'border-border bg-bg-elevated/90 text-fg-muted hover:border-accent-strong/50 hover:bg-bg-muted hover:text-accent-strong'
        )}
      >
        <LucideFolder class="size-4" />
      </button>

      {#if quickSidebarOpen}
        <aside
          transition:fly={{ x: -24, duration: 180 }}
          aria-label="Navigasi dokumen"
          class="absolute inset-y-0 left-0 z-40 flex h-full w-64 flex-col border-r border-border bg-bg/95 shadow-2xl backdrop-blur-md"
        >
          <div
            bind:this={quickScrollHostEl}
            class={cn(
              'min-h-0 flex-1 overflow-hidden',
              quickDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
            )}
          >
            <UIScrollArea class="h-full px-3 py-4">
              <nav class="w-max min-w-full space-y-1 pr-4" aria-label="Daftar dokumentasi">
                {#each quickTree as node (node.slug)}
                  <SidebarNode {node} depth={0} fullMode={true} />
                {/each}
              </nav>
            </UIScrollArea>
          </div>
        </aside>
      {/if}
    </div>
  {/if}

  <div class="mx-auto flex h-full w-full max-w-[90rem] overflow-hidden">
    <Sidebar />

    <div
      bind:this={contentWrapEl}
      data-doc-scroll="true"
      class="relative min-h-0 min-w-0 flex-1 overflow-hidden"
    >
      <UIScrollArea class="h-full">
        <svelte:boundary>
          <DocViewer {doc} {backlinks} {prevDoc} {nextDoc} />

          {#snippet failed(_error, reset)}
            <div class="mx-auto max-w-lg px-6 py-16 text-center">
              <h2 class="text-lg font-semibold text-fg">Gagal menampilkan halaman</h2>
              <p class="mt-2 text-sm text-fg-muted">Terjadi kesalahan saat merender konten.</p>
              <div class="mt-5">
                <UIButton variant="primary" onclick={reset}>Coba lagi</UIButton>
              </div>
            </div>
          {/snippet}
        </svelte:boundary>
      </UIScrollArea>
    </div>

    <TableOfContents headings={doc.headings} />
  </div>

  <MobileDocsBottomBar {doc} />
</div>
