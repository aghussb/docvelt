<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { toast } from 'svelte-sonner'
  import { flip } from 'svelte/animate'
  import { fade, scale } from 'svelte/transition'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideSave from '$lib/components/icons/lucide/LucideSave.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocCollection, DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'
  import SortableTreeRow, { type DropPosition } from './SortableTreeRow.svelte'

  const payload = $derived(uiStore.treeExplorerModal)
  const collections = $derived((page.data.collections ?? []) as DocCollection[])
  const activeCollectionId = $derived((page.data.activeCollection ?? '') as string)
  const activeCollection = $derived(collections.find((c) => c.id === activeCollectionId))
  const sourceTree = $derived.by(() => {
    const colTree = page.data.collectionTree as DocNode[] | undefined
    if (colTree) return colTree
    const fullTree = (page.data.tree ?? []) as DocNode[]
    if (!activeCollectionId) return fullTree
    const match = fullTree.find((n) => n.slug === activeCollectionId && n.isDirectory)
    return match ? match.children : []
  })

  const currentDocSlug = $derived.by(() => {
    const p = page.url.pathname
    if (!p.startsWith('/docs/')) return ''
    return decodeURIComponent(p.slice('/docs/'.length))
  })

  let panelRef = $state<HTMLElement>()
  let scrollHostRef = $state<HTMLElement | null>(null)
  let query = $state('')
  let expandedMap = $state<Record<string, boolean>>({})
  let draftTree = $state<DocNode[]>([])
  let originalSlugByCurrent = new Map<string, string>()
  let isDirty = $state(false)
  let saving = $state(false)

  // Deterministic pointer-based drag state (zero auto-shift glitch / zero blink)
  let draggingNode = $state<DocNode | null>(null)
  let dragPointer = $state<{ x: number; y: number }>({ x: 0, y: 0 })
  let dropIndicator = $state<{ slug: string; position: DropPosition } | null>(null)
  let activePointerId: number | null = null

  function cloneTree(nodes: DocNode[]): DocNode[] {
    return nodes.map((n) => ({
      ...n,
      children: cloneTree(n.children)
    }))
  }

  onClickOutside(
    () => panelRef,
    () => {
      if (payload && !saving && !draggingNode) uiStore.closeTreeExplorer()
    }
  )

  function collectAllFolderSlugs(nodes: DocNode[], out: string[] = []): string[] {
    for (const n of nodes) {
      if (n.isDirectory) {
        out.push(n.slug)
        if (n.children.length > 0) collectAllFolderSlugs(n.children, out)
      }
    }
    return out
  }

  function flattenDocs(nodes: DocNode[], out: Array<{ slug: string; title: string }> = []) {
    for (const n of nodes) {
      if (!n.isDirectory || n.hasIndex) {
        out.push({ slug: n.slug, title: n.title })
      }
      if (n.children.length > 0) flattenDocs(n.children, out)
    }
    return out
  }

  const allDocs = $derived(flattenDocs(draftTree))
  const filteredDocs = $derived(
    query.trim() ? fuzzyFilter(allDocs, query, (d) => `${d.title} ${d.slug}`) : []
  )

  function setAllExpanded(value: boolean) {
    const next: Record<string, boolean> = {}
    for (const slug of collectAllFolderSlugs(draftTree)) {
      next[slug] = value
    }
    expandedMap = next
  }

  function isOpen(slug: string): boolean {
    if (slug in expandedMap) return expandedMap[slug]
    return true
  }

  function toggleFolder(slug: string) {
    expandedMap = { ...expandedMap, [slug]: !isOpen(slug) }
  }

  function containsSlug(node: DocNode, targetSlug: string): boolean {
    if (node.slug === targetSlug) return true
    return node.children.some((c) => containsSlug(c, targetSlug))
  }

  function findNode(nodes: DocNode[], slug: string): DocNode | null {
    for (const n of nodes) {
      if (n.slug === slug) return n
      const found = findNode(n.children, slug)
      if (found) return found
    }
    return null
  }

  function removeNode(nodes: DocNode[], slug: string): DocNode | null {
    const idx = nodes.findIndex((n) => n.slug === slug)
    if (idx !== -1) {
      const [removed] = nodes.splice(idx, 1)
      return removed
    }
    for (const n of nodes) {
      if (n.isDirectory && n.children.length > 0) {
        const removed = removeNode(n.children, slug)
        if (removed) return removed
      }
    }
    return null
  }

  function insertNodeAt(
    nodes: DocNode[],
    targetSlug: string,
    position: DropPosition,
    moving: DocNode
  ): boolean {
    const idx = nodes.findIndex((n) => n.slug === targetSlug)
    if (idx !== -1) {
      if (position === 'inside' && nodes[idx].isDirectory) {
        nodes[idx].children.push(moving)
        return true
      }
      const insertIdx = position === 'before' ? idx : idx + 1
      nodes.splice(insertIdx, 0, moving)
      return true
    }
    for (const n of nodes) {
      if (n.isDirectory && n.children.length > 0) {
        if (insertNodeAt(n.children, targetSlug, position, moving)) return true
      }
    }
    return false
  }

  function computeDropTarget(
    pointerY: number,
    dragged: DocNode
  ): { slug: string; position: DropPosition } | null {
    if (!scrollHostRef) return null
    const rowEls = Array.from(scrollHostRef.querySelectorAll<HTMLElement>('[data-tree-row]'))
    if (rowEls.length === 0) return null

    // Find the single closest visible row (excluding self & descendants of a dragged folder)
    let matched: HTMLElement | null = null
    for (const el of rowEls) {
      const slug = el.dataset.treeRow ?? ''
      if (!slug || slug === dragged.slug) continue
      if (dragged.isDirectory && containsSlug(dragged, slug)) continue

      const rect = el.getBoundingClientRect()
      if (pointerY >= rect.top && pointerY <= rect.bottom) {
        matched = el
        break
      }
    }

    // If pointer is in gap/above first/below last, pick nearest valid row
    if (!matched) {
      let bestDist = Infinity
      for (const el of rowEls) {
        const slug = el.dataset.treeRow ?? ''
        if (!slug || slug === dragged.slug) continue
        if (dragged.isDirectory && containsSlug(dragged, slug)) continue
        const rect = el.getBoundingClientRect()
        const centerY = rect.top + rect.height / 2
        const dist = Math.abs(pointerY - centerY)
        if (dist < bestDist) {
          bestDist = dist
          matched = el
        }
      }
    }

    if (!matched) return null
    const slug = matched.dataset.treeRow ?? ''
    const isDir = matched.dataset.treeDir === '1'
    const rect = matched.getBoundingClientRect()
    const relY = pointerY - rect.top

    let position: DropPosition
    if (isDir) {
      if (relY < rect.height * 0.28) position = 'before'
      else if (relY > rect.height * 0.72) position = 'after'
      else position = 'inside'
    } else {
      position = relY < rect.height * 0.5 ? 'before' : 'after'
    }

    return { slug, position }
  }

  function startDrag(node: DocNode, event: PointerEvent) {
    if (event.button !== 0 || saving || query.trim()) return
    event.preventDefault()
    event.stopPropagation()
    activePointerId = event.pointerId
    draggingNode = node
    dragPointer = { x: event.clientX, y: event.clientY }
    dropIndicator = null

    window.addEventListener('pointermove', onWindowPointerMove)
    window.addEventListener('pointerup', onWindowPointerUp)
    window.addEventListener('pointercancel', onWindowPointerCancel)
  }

  function cleanupDragListeners() {
    window.removeEventListener('pointermove', onWindowPointerMove)
    window.removeEventListener('pointerup', onWindowPointerUp)
    window.removeEventListener('pointercancel', onWindowPointerCancel)
  }

  function onWindowPointerMove(event: PointerEvent) {
    if (!draggingNode || (activePointerId !== null && event.pointerId !== activePointerId)) return
    dragPointer = { x: event.clientX, y: event.clientY }
    const nextTarget = computeDropTarget(event.clientY, draggingNode)
    if (
      nextTarget?.slug !== dropIndicator?.slug ||
      nextTarget?.position !== dropIndicator?.position
    ) {
      dropIndicator = nextTarget
    }

    // Gentle auto-scroll when dragging near top/bottom of tree scroll container
    const scrollEl = scrollHostRef?.querySelector<HTMLElement>('.simplebar-content-wrapper')
    if (scrollEl) {
      const sRect = scrollEl.getBoundingClientRect()
      if (event.clientY < sRect.top + 36) scrollEl.scrollTop -= 8
      else if (event.clientY > sRect.bottom - 36) scrollEl.scrollTop += 8
    }
  }

  function commitDrop() {
    const dragged = draggingNode
    const indicator = dropIndicator
    cleanupDragListeners()
    draggingNode = null
    dropIndicator = null
    activePointerId = null

    if (!dragged || !indicator || dragged.slug === indicator.slug) return

    const next = cloneTree(draftTree)
    const srcNode = findNode(next, dragged.slug)
    if (!srcNode) return
    if (srcNode.isDirectory && containsSlug(srcNode, indicator.slug)) return

    const removed = removeNode(next, dragged.slug)
    if (!removed) return

    if (insertNodeAt(next, indicator.slug, indicator.position, removed)) {
      draftTree = next
      isDirty = true
      if (indicator.position === 'inside') {
        expandedMap = { ...expandedMap, [indicator.slug]: true }
      }
    }
  }

  function onWindowPointerUp() {
    commitDrop()
  }

  function onWindowPointerCancel() {
    cleanupDragListeners()
    draggingNode = null
    dropIndicator = null
    activePointerId = null
  }

  function collectSavePlan(
    nodes: DocNode[],
    parentPath: string,
    moves: Array<{ oldSlug: string; newSlug: string; order: number }> = [],
    orders: Array<{ slug: string; order: number }> = []
  ) {
    nodes.forEach((node, idx) => {
      const order = idx + 1
      const leaf = node.name.replace(/\.md$/i, '')
      const targetSlug = parentPath ? `${parentPath}/${leaf}` : leaf

      if (node.isDirectory) {
        if (node.hasIndex) {
          const orig = originalSlugByCurrent.get(node.slug) ?? node.slug
          if (orig !== targetSlug) {
            moves.push({ oldSlug: orig, newSlug: targetSlug, order })
          } else {
            orders.push({ slug: orig, order })
          }
        }
        if (node.children.length > 0) {
          collectSavePlan(node.children, targetSlug, moves, orders)
        }
      } else {
        const orig = originalSlugByCurrent.get(node.slug) ?? node.slug
        if (orig !== targetSlug) {
          moves.push({ oldSlug: orig, newSlug: targetSlug, order })
        } else {
          orders.push({ slug: orig, order })
        }
      }
    })
    return { moves, orders }
  }

  function resetOrder() {
    draftTree = cloneTree(sourceTree)
    isDirty = false
    dropIndicator = null
    draggingNode = null
  }

  async function saveOrder() {
    if (saving || !isDirty) return
    const baseParent = activeCollectionId || ''
    const { moves, orders } = collectSavePlan(draftTree, baseParent)
    saving = true
    try {
      let redirectSlug: string | null = null
      for (const mv of moves) {
        const res = await fetch('/api/docs/move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            oldSlug: mv.oldSlug,
            newSlug: mv.newSlug,
            order: mv.order
          })
        })
        const json = (await res.json()) as { success: boolean; message?: string }
        if (!res.ok || !json.success) {
          toast.error(json.message || `Gagal memindahkan ${mv.oldSlug}`)
          return
        }
        if (currentDocSlug) {
          if (currentDocSlug === mv.oldSlug) {
            redirectSlug = mv.newSlug
          } else if (currentDocSlug.startsWith(`${mv.oldSlug}/`)) {
            redirectSlug = `${mv.newSlug}${currentDocSlug.slice(mv.oldSlug.length)}`
          }
        }
      }

      if (orders.length > 0) {
        const res = await fetch('/api/docs/reorder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: orders })
        })
        const json = (await res.json()) as { success: boolean; message?: string }
        if (!res.ok || !json.success) {
          toast.error(json.message || 'Gagal menyimpan urutan dokumen')
          return
        }
      }

      isDirty = false
      toast.success('Struktur folder & urutan berhasil disimpan')
      if (redirectSlug && redirectSlug !== currentDocSlug) {
        uiStore.closeTreeExplorer()
        await goto(`/docs/${redirectSlug}`, { replaceState: true, invalidateAll: true })
      } else {
        await invalidateAll()
      }
    } catch {
      toast.error('Terjadi kesalahan saat menyimpan struktur folder')
    } finally {
      saving = false
    }
  }

  function recordOriginalSlugs(nodes: DocNode[], map = new Map<string, string>()) {
    for (const n of nodes) {
      map.set(n.slug, n.slug)
      if (n.children.length > 0) recordOriginalSlugs(n.children, map)
    }
    return map
  }

  $effect(() => {
    const p = payload
    if (!p) {
      cleanupDragListeners()
      query = ''
      isDirty = false
      dropIndicator = null
      draggingNode = null
      return
    }
    draftTree = cloneTree(sourceTree)
    originalSlugByCurrent = recordOriginalSlugs(sourceTree)
    isDirty = false
    const next: Record<string, boolean> = {}
    for (const slug of collectAllFolderSlugs(sourceTree)) {
      next[slug] = true
    }
    expandedMap = next

    const focusSlug = p.focusSlug || currentDocSlug
    if (focusSlug && scrollHostRef) {
      const timer = setTimeout(() => {
        const el = scrollHostRef?.querySelector<HTMLElement>(
          `[data-explorer-slug="${CSS.escape(focusSlug)}"]`
        )
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }, 160)
      return () => clearTimeout(timer)
    }
  })

  function closeModal() {
    if (saving) return
    cleanupDragListeners()
    draggingNode = null
    dropIndicator = null
    uiStore.closeTreeExplorer()
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape') {
      if (draggingNode) onWindowPointerCancel()
      else closeModal()
    }
  }}
/>

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label="File Tree Explorer"
      class="flex h-[78vh] max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-2xl"
    >
      <!-- Header -->
      <div
        class="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3.5"
      >
        <div class="flex min-w-0 items-center gap-2.5">
          <div
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideFolder class="size-4" />
          </div>
          <div class="min-w-0">
            <h2 class="truncate text-sm font-semibold text-fg">
              {activeCollection?.title ?? 'Struktur Koleksi'}
            </h2>
            <p class="truncate text-[11px] text-fg-subtle">
              Seret bebas ke atas/bawah item atau ke dalam folder ({allDocs.length} halaman)
            </p>
          </div>
        </div>

        <UIButton variant="ghost" size="icon" ariaLabel="Tutup explorer" onclick={closeModal}>
          <LucideX class="size-4" />
        </UIButton>
      </div>

      <!-- Filter Input + Expand/Collapse Actions -->
      <div
        class="flex shrink-0 items-center gap-2 border-b border-border/70 bg-bg-muted/30 px-5 py-2.5"
      >
        <div class="relative flex min-w-0 flex-1 items-center">
          <LucideSearch class="pointer-events-none absolute left-3 size-3.5 text-fg-subtle" />
          <input
            type="text"
            bind:value={query}
            placeholder="Cari file atau path di koleksi ini..."
            aria-label="Cari file dalam koleksi"
            class="h-8 w-full rounded-lg border border-border bg-bg pr-8 pl-9 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
          />
          {#if query}
            <button
              type="button"
              onclick={() => (query = '')}
              aria-label="Hapus pencarian"
              class="absolute right-2 cursor-pointer rounded p-0.5 text-fg-subtle hover:bg-bg-muted hover:text-fg"
            >
              <LucideX class="size-3.5" />
            </button>
          {/if}
        </div>

        <UIButton
          variant="outline"
          size="sm"
          class="h-8 shrink-0 px-2.5 text-[11px]"
          onclick={() => setAllExpanded(true)}
        >
          Expand All
        </UIButton>
        <UIButton
          variant="outline"
          size="sm"
          class="h-8 shrink-0 px-2.5 text-[11px]"
          onclick={() => setAllExpanded(false)}
        >
          Collapse All
        </UIButton>
      </div>

      <!-- Full Tree Body -->
      <div
        bind:this={scrollHostRef}
        class={cn('flex min-h-0 flex-1 flex-col', draggingNode && 'select-none')}
      >
        <UIScrollArea class="min-h-0 flex-1 px-4 py-3">
          {#if query.trim()}
            {#if filteredDocs.length === 0}
              <p class="py-10 text-center text-xs text-fg-subtle">
                Tidak ada dokumen yang cocok dengan "{query}".
              </p>
            {:else}
              <ul class="space-y-1">
                {#each filteredDocs as item (item.slug)}
                  <li>
                    <a
                      href={item.slug === 'index' ? '/docs/index' : `/docs/${item.slug}`}
                      onclick={closeModal}
                      class={cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors motion-reduce:transition-none',
                        currentDocSlug === item.slug
                          ? 'bg-accent-soft font-semibold text-accent-strong'
                          : 'text-fg hover:bg-bg-muted'
                      )}
                    >
                      <LucideFileText class="size-3.5 shrink-0 opacity-75" />
                      <div class="min-w-0 flex-1">
                        <div class="truncate font-medium">{item.title}</div>
                        <div class="truncate font-mono text-[10px] opacity-65">{item.slug}</div>
                      </div>
                    </a>
                  </li>
                {/each}
              </ul>
            {/if}
          {:else if draftTree.length === 0}
            <p class="py-10 text-center text-xs text-fg-subtle">
              Belum ada halaman di koleksi ini.
            </p>
          {:else}
            <div class="space-y-0.5 px-1 py-2">
              {#each draftTree as node, idx (node.slug)}
                <div animate:flip={{ duration: 220 }}>
                  <SortableTreeRow
                    {node}
                    index={idx}
                    depth={0}
                    {currentDocSlug}
                    draggingSlug={draggingNode?.slug ?? null}
                    {dropIndicator}
                    {isOpen}
                    onToggleFolder={toggleFolder}
                    onNavigate={closeModal}
                    onStartDrag={startDrag}
                  />
                </div>
              {/each}
            </div>
          {/if}
        </UIScrollArea>
      </div>

      <!-- Footer: Save / Reset Reorder Actions -->
      <div
        class="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-bg-muted/30 px-5 py-2.5"
      >
        <p class={cn('text-xs', isDirty ? 'font-medium text-accent-strong' : 'text-fg-subtle')}>
          {#if isDirty}
            Ada perubahan struktur/urutan yang belum disimpan
          {:else}
            Garis oranye = posisi jatuh • Tengah folder = masukkan ke folder
          {/if}
        </p>

        <div class="flex shrink-0 items-center gap-2">
          <UIButton variant="outline" size="sm" disabled={!isDirty || saving} onclick={resetOrder}>
            Reset
          </UIButton>
          <UIButton
            variant="primary"
            size="sm"
            disabled={!isDirty || saving}
            onclick={() => void saveOrder()}
          >
            {#if saving}
              <LucideLoaderCircle class="size-3.5 motion-safe:animate-spin" />
              <span>Menyimpan...</span>
            {:else}
              <LucideSave class="size-3.5" />
              <span>Simpan Urutan</span>
            {/if}
          </UIButton>
        </div>
      </div>
    </div>
  </div>

  <!-- Crisp floating drag ghost card following cursor smoothly -->
  {#if draggingNode}
    <div
      aria-hidden="true"
      class="pointer-events-none fixed top-0 left-0 z-[70] flex items-center gap-2 rounded-lg border border-accent-strong/70 bg-bg-elevated/95 px-3 py-1.5 text-xs font-semibold text-fg shadow-2xl ring-2 ring-accent-strong/25 backdrop-blur-md"
      style={`transform: translate(${dragPointer.x + 14}px, ${dragPointer.y - 16}px) scale(1.02);`}
    >
      {#if draggingNode.isDirectory}
        <LucideFolder class="size-3.5 text-accent-strong" />
      {:else}
        <LucideFileText class="size-3.5 text-accent-strong" />
      {/if}
      <span class="max-w-52 truncate">{draggingNode.title}</span>
      {#if draggingNode.isDirectory && draggingNode.children.length > 0}
        <span class="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] text-accent-strong">
          +{draggingNode.children.length}
        </span>
      {/if}
    </div>
  {/if}
{/if}
