<script lang="ts">
  import { page } from '$app/state'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import SidebarNode from '$lib/components/layouts/SidebarNode.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'

  const tree = $derived((page.data.collectionTree ?? page.data.tree ?? []) as DocNode[])
  const isSidebarCollapsed = $derived(
    uiStore.sidebarInitialized ? uiStore.sidebarCollapsed : Boolean(page.data.sidebarCollapsed)
  )

  // =========================================================================
  // PILIHAN MODE SIDEBAR DESKTOP (Cukup comment / uncomment salah satu baris)
  // =========================================================================
  // [KONSEP BARU] 'window' = Sliding Window 3 Level + "..." Modal Explorer + Tooltip 2s
  // [KONSEP LAMA] 'full'   = Tampilkan semua level nesting + Horizontal Drag Scroll
  let treeMode = $state<'window' | 'full'>('full')

  let scrollHostEl = $state<HTMLElement | null>(null)
  let isDragging = $state(false)

  const currentDocSlug = $derived.by(() => {
    const p = page.url.pathname
    if (!p.startsWith('/docs/')) return ''
    return decodeURIComponent(p.slice('/docs/'.length))
  })

  function findFolderChain(
    nodes: DocNode[],
    targetSlug: string,
    trail: DocNode[] = []
  ): DocNode[] | null {
    for (const node of nodes) {
      if (node.slug === targetSlug) {
        return node.isDirectory ? [...trail, node] : trail
      }
      if (node.isDirectory && node.children.length > 0) {
        const found = findFolderChain(node.children, targetSlug, [...trail, node])
        if (found) return found
      }
    }
    return null
  }

  function getMaxFolderDepth(node: DocNode, currentDepth: number): number {
    let maxD = currentDepth
    for (const child of node.children) {
      if (child.isDirectory) {
        maxD = Math.max(maxD, getMaxFolderDepth(child, currentDepth + 1))
      }
    }
    return maxD
  }

  const windowState = $derived.by(() => {
    const chain = currentDocSlug ? findFolderChain(tree, currentDocSlug) : null
    if (!chain || chain.length <= 3) {
      return { startDepth: 0, nodes: tree, hiddenAboveCount: 0 }
    }

    const activeIdx = chain.length - 1
    const maxSubDepth = getMaxFolderDepth(chain[activeIdx], activeIdx)
    const startDepth = maxSubDepth >= activeIdx + 2 ? activeIdx : Math.max(0, maxSubDepth - 2)

    if (startDepth <= 0) {
      return { startDepth: 0, nodes: tree, hiddenAboveCount: 0 }
    }

    const rootWindowNode = chain[startDepth]
    return {
      startDepth,
      nodes: rootWindowNode ? [rootWindowNode] : tree,
      hiddenAboveCount: startDepth
    }
  })

  // Horizontal drag-to-scroll for Full Tree mode
  $effect(() => {
    const host = scrollHostEl
    const active = treeMode === 'full'
    if (!host || !active) return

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
      // Prevent native HTML link dragging (<a>) which steals mouseup and makes drag get stuck
      e.preventDefault()
      isPointerDown = true
      hasDragged = false
      startX = e.clientX
      startScrollLeft = scrollEl.scrollLeft
      isDragging = true
    }

    const onDragStart = (e: DragEvent) => {
      e.preventDefault()
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!isPointerDown || !scrollEl) return
      // Safety net: if left button is no longer held, release immediately
      if ((e.buttons & 1) === 0) {
        onMouseUp()
        return
      }
      const dx = e.clientX - startX
      if (Math.abs(dx) > 3) hasDragged = true
      if (hasDragged) {
        e.preventDefault()
        scrollEl.scrollLeft = startScrollLeft - dx
      }
    }

    const onMouseUp = () => {
      if (!isPointerDown) return
      isPointerDown = false
      isDragging = false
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
      scrollEl.addEventListener('dragstart', onDragStart)
      window.addEventListener('mousemove', onMouseMove)
      window.addEventListener('mouseup', onMouseUp)
      window.addEventListener('blur', onMouseUp)
      window.addEventListener('pointercancel', onMouseUp)
      scrollEl.addEventListener('click', onClickCapture, true)
      return true
    }

    let timer: ReturnType<typeof setTimeout> | undefined
    if (!bind()) {
      timer = setTimeout(bind, 120)
    }

    return () => {
      if (timer) clearTimeout(timer)
      if (scrollEl) {
        scrollEl.removeEventListener('mousedown', onMouseDown)
        scrollEl.removeEventListener('dragstart', onDragStart)
        scrollEl.removeEventListener('click', onClickCapture, true)
      }
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('blur', onMouseUp)
      window.removeEventListener('pointercancel', onMouseUp)
    }
  })
</script>

<!-- Desktop Sidebar (toggle between 3-level Window & Full Tree w/ horizontal drag-scroll) -->
<aside
  aria-hidden={isSidebarCollapsed}
  class={cn(
    'hidden h-full shrink-0 overflow-hidden border-r border-border transition-[width,opacity,border-color] duration-300 ease-in-out motion-reduce:transition-none lg:block',
    isSidebarCollapsed ? 'pointer-events-none w-0 border-r-0 opacity-0' : 'w-64 opacity-100'
  )}
>
  <div class="flex h-full w-64 flex-col">
    <div
      bind:this={scrollHostEl}
      class={cn(
        'min-h-0 flex-1 overflow-hidden',
        treeMode === 'full' && (isDragging ? 'cursor-grabbing select-none' : 'cursor-grab')
      )}
    >
      <UIScrollArea class="h-full px-3 py-4">
        <nav
          class={cn('space-y-1', treeMode === 'full' && 'w-max min-w-full pr-4')}
          aria-label="Daftar dokumentasi"
        >
          <!--
            [CONTOH IMPLEMENTASI KONSEP BARU: 3-LEVEL SLIDING WINDOW]
            Active di L1–L3 -> tampil L1, L2, L3 (tanpa "..." di atas)
            Active di L4–L6 -> tampil L4, L5, L6 + tombol "..." (L1–L3) di atas untuk buka modal Explorer
            Untuk mematikan konsep baru secara manual, comment blok `{#if treeMode === 'window'}` di bawah
            dan uncomment blok `<SidebarNode {node} depth={0} fullMode={true} />`.
          -->
          {#if treeMode === 'window' && windowState.startDepth > 0}
            <button
              type="button"
              title="Lihat struktur lengkap semua level di Explorer"
              onclick={() => uiStore.openTreeExplorer(currentDocSlug)}
              class="mb-1 flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs text-fg-muted transition-colors hover:border-accent-strong/50 hover:bg-bg-muted hover:text-accent-strong motion-reduce:transition-none"
            >
              <span class="flex items-center gap-2">
                <LucideFolder class="size-3.5 shrink-0 text-accent-strong" />
                <span class="font-mono tracking-widest">...</span>
              </span>
              <span
                class="rounded-full bg-bg-muted px-1.5 py-0.5 text-[10px] font-medium text-fg-subtle"
              >
                L1–L{windowState.hiddenAboveCount}
              </span>
            </button>
          {/if}

          {#if treeMode === 'full'}
            {#if tree.length === 0}
              <p class="px-2 text-xs text-fg-subtle">Belum ada halaman di koleksi ini.</p>
            {:else}
              {#each tree as node (node.slug)}
                <SidebarNode {node} depth={0} fullMode={true} />
              {/each}
            {/if}
          {:else if windowState.nodes.length === 0}
            <p class="px-2 text-xs text-fg-subtle">Belum ada halaman di koleksi ini.</p>
          {:else}
            {#each windowState.nodes as node (node.slug)}
              <SidebarNode {node} depth={0} fullMode={false} />
            {/each}
          {/if}
        </nav>
      </UIScrollArea>
    </div>
  </div>
</aside>
