<script lang="ts">
  import { page } from '$app/state'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucidePencil from '$lib/components/icons/lucide/LucidePencil.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import SidebarNode from '$lib/components/layouts/SidebarNode.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'

  let {
    node,
    depth = 0,
    fullMode = false
  }: { node: DocNode; depth?: number; fullMode?: boolean } = $props()

  let expanded = $state(true)
  let tooltipTimer: ReturnType<typeof setTimeout> | null = null
  let tooltipState = $state<{ show: boolean; x: number; y: number }>({
    show: false,
    x: 0,
    y: 0
  })

  function handleTooltipEnter(event: MouseEvent) {
    if (typeof window !== 'undefined' && window.innerWidth < 640) return
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    if (tooltipTimer) clearTimeout(tooltipTimer)
    tooltipTimer = setTimeout(() => {
      const clampedX = Math.max(8, Math.min(window.innerWidth - 260, rect.left + 8))
      const clampedY = Math.max(8, Math.min(window.innerHeight - 40, rect.bottom + 6))
      tooltipState = {
        show: true,
        x: clampedX,
        y: clampedY
      }
    }, 2000)
  }

  $effect(() => {
    return () => {
      if (tooltipTimer) {
        clearTimeout(tooltipTimer)
        tooltipTimer = null
      }
    }
  })

  function handleTooltipLeave() {
    if (tooltipTimer) {
      clearTimeout(tooltipTimer)
      tooltipTimer = null
    }
    if (tooltipState.show) tooltipState = { ...tooltipState, show: false }
  }

  const href = $derived(node.slug === 'index' ? '/docs/index' : `/docs/${node.slug}`)
  const isActive = $derived(
    page.url.pathname === href || (node.slug === 'index' && page.url.pathname === '/docs')
  )
  const readOnly = $derived(Boolean(page.data.readOnly))
  const canDelete = $derived(
    !readOnly && node.slug !== 'index' && (!node.isDirectory || Boolean(node.hasIndex))
  )

  // At level 3 (depth >= 2): ALWAYS show direct .md files; only cap deeper sub-folders into "..."
  const MAX_DEPTH_BEFORE_MODAL = 2
  const directFiles = $derived(node.children.filter((c) => !c.isDirectory))
  const subFolders = $derived(node.children.filter((c) => c.isDirectory))
  const isSubFoldersCapped = $derived(
    !fullMode && node.isDirectory && depth >= MAX_DEPTH_BEFORE_MODAL && subFolders.length > 0
  )

  function countDescendants(nodes: DocNode[]): number {
    let total = 0
    for (const n of nodes) {
      total += 1
      if (n.children.length > 0) total += countDescendants(n.children)
    }
    return total
  }

  function containsSlug(nodes: DocNode[], pathname: string): boolean {
    for (const n of nodes) {
      const targetHref = n.slug === 'index' ? '/docs/index' : `/docs/${n.slug}`
      if (pathname === targetHref) return true
      if (n.children.length > 0 && containsSlug(n.children, pathname)) return true
    }
    return false
  }

  const hiddenChildCount = $derived(isSubFoldersCapped ? countDescendants(subFolders) : 0)
  const hasActiveHiddenChild = $derived(
    isSubFoldersCapped ? containsSlug(subFolders, page.url.pathname) : false
  )
</script>

{#if node.isDirectory}
  <div class="space-y-0.5">
    <div class="group flex items-center justify-between gap-1">
      <div class="flex min-w-0 flex-1 items-center gap-1">
        <button
          type="button"
          onclick={() => (expanded = !expanded)}
          aria-label={expanded ? `Tutup ${node.title}` : `Buka ${node.title}`}
          class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-fg-subtle transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
        >
          <LucideChevronDown
            class={cn(
              'size-3.5 transition-transform duration-150 motion-reduce:transition-none',
              !expanded && '-rotate-90'
            )}
          />
        </button>

        {#if node.hasIndex}
          <a
            {href}
            onclick={() => uiStore.closeMobileSidebar()}
            onmouseenter={handleTooltipEnter}
            onmouseleave={handleTooltipLeave}
            class={cn(
              'flex flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors motion-reduce:transition-none',
              fullMode ? 'whitespace-nowrap' : 'min-w-0',
              isActive ? 'bg-accent-soft text-accent-strong' : 'text-fg hover:bg-bg-muted'
            )}
          >
            <LucideFolder class="size-3.5 shrink-0 text-fg-subtle" />
            <span class={fullMode ? 'whitespace-nowrap' : 'truncate'}>{node.title}</span>
          </a>
        {:else}
          <button
            type="button"
            onclick={() => (expanded = !expanded)}
            onmouseenter={handleTooltipEnter}
            onmouseleave={handleTooltipLeave}
            class={cn(
              'flex flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-semibold text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none',
              fullMode ? 'whitespace-nowrap' : 'min-w-0'
            )}
          >
            <LucideFolder class="size-3.5 shrink-0 text-fg-subtle" />
            <span class={fullMode ? 'whitespace-nowrap' : 'truncate'}>{node.title}</span>
          </button>
        {/if}
      </div>

      {#if canDelete}
        <button
          type="button"
          title="Hapus halaman"
          aria-label={`Hapus ${node.title}`}
          onclick={() => uiStore.requestDelete({ slug: node.slug, title: node.title })}
          class="mr-1 hidden size-6 shrink-0 cursor-pointer items-center justify-center rounded text-fg-subtle transition-colors hover:bg-red-500/10 hover:text-red-500 group-hover:flex motion-reduce:transition-none"
        >
          <LucideTrash2 class="size-3.5" />
        </button>
      {/if}
    </div>

    <div
      class={cn(
        'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
        expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
      )}
    >
      <div class="overflow-hidden">
        <div class="ml-3 border-l border-border pl-2">
          {#if isSubFoldersCapped}
            {#each directFiles as fileChild (fileChild.slug)}
              <SidebarNode node={fileChild} depth={depth + 1} />
            {/each}

            <button
              type="button"
              title="Lihat struktur lengkap koleksi di Explorer"
              onclick={() => uiStore.openTreeExplorer(node.slug)}
              class={cn(
                'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors motion-reduce:transition-none',
                hasActiveHiddenChild
                  ? 'bg-accent-soft font-semibold text-accent-strong'
                  : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
              )}
            >
              <span class="flex min-w-0 items-center gap-2">
                <LucideFolder
                  class={cn(
                    'size-3.5 shrink-0',
                    hasActiveHiddenChild ? 'text-accent-strong' : 'text-fg-subtle'
                  )}
                />
                <span class="font-mono tracking-widest">...</span>
              </span>
              <span
                class={cn(
                  'shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                  hasActiveHiddenChild
                    ? 'bg-accent-strong/15 text-accent-strong'
                    : 'bg-bg-muted text-fg-subtle'
                )}
              >
                +{hiddenChildCount}
              </span>
            </button>
          {:else}
            {#each node.children as child (child.slug)}
              <SidebarNode node={child} depth={depth + 1} {fullMode} />
            {/each}
          {/if}
        </div>
      </div>
    </div>
  </div>
{:else}
  <div class="group flex items-center justify-between gap-1">
    <a
      {href}
      onclick={() => uiStore.closeMobileSidebar()}
      onmouseenter={handleTooltipEnter}
      onmouseleave={handleTooltipLeave}
      class={cn(
        'flex flex-1 items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors motion-reduce:transition-none',
        fullMode ? 'whitespace-nowrap' : 'min-w-0',
        isActive
          ? 'bg-accent-soft font-medium text-accent-strong'
          : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
      )}
    >
      <LucideFileText
        class={cn('size-3.5 shrink-0', isActive ? 'text-accent-strong' : 'text-fg-subtle')}
      />
      <span class={fullMode ? 'whitespace-nowrap' : 'truncate'}>{node.title}</span>
    </a>

    {#if canDelete}
      <div class="mr-1 hidden shrink-0 items-center gap-0.5 group-hover:flex">
        <button
          type="button"
          title="Pindah / urutkan halaman"
          aria-label={`Pindah atau urutkan ${node.title}`}
          onclick={() =>
            uiStore.openMoveDoc({ slug: node.slug, title: node.title, order: node.order })}
          class="flex size-6 cursor-pointer items-center justify-center rounded text-fg-subtle transition-colors hover:bg-bg-muted hover:text-accent-strong motion-reduce:transition-none"
        >
          <LucidePencil class="size-3" />
        </button>
        <button
          type="button"
          title="Hapus halaman"
          aria-label={`Hapus ${node.title}`}
          onclick={() => uiStore.requestDelete({ slug: node.slug, title: node.title })}
          class="flex size-6 cursor-pointer items-center justify-center rounded text-fg-subtle transition-colors hover:bg-red-500/10 hover:text-red-500 motion-reduce:transition-none"
        >
          <LucideTrash2 class="size-3.5" />
        </button>
      </div>
    {/if}
  </div>
{/if}

{#if tooltipState.show}
  <div
    role="tooltip"
    class="pointer-events-none fixed z-[80] hidden max-w-xs rounded-md border border-border-strong bg-bg-elevated px-2.5 py-1 text-[11px] font-medium text-fg shadow-xl backdrop-blur-xs sm:block"
    style={`left: ${tooltipState.x}px; top: ${tooltipState.y}px;`}
  >
    {node.title}
  </div>
{/if}
