<script lang="ts">
  import { flip } from 'svelte/animate'
  import { slide } from 'svelte/transition'
  import LucideChevronRight from '$lib/components/icons/lucide/LucideChevronRight.svelte'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideGripVertical from '$lib/components/icons/lucide/LucideGripVertical.svelte'
  import type { DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import SortableTreeRow from './SortableTreeRow.svelte'

  export type DropPosition = 'before' | 'after' | 'inside'

  let {
    node,
    index,
    depth,
    currentDocSlug,
    draggingSlug = null,
    dropIndicator = null,
    isOpen,
    onToggleFolder,
    onNavigate,
    onStartDrag
  }: {
    node: DocNode
    index: number
    depth: number
    currentDocSlug: string
    draggingSlug: string | null
    dropIndicator: { slug: string; position: DropPosition } | null
    isOpen: (slug: string) => boolean
    onToggleFolder: (slug: string) => void
    onNavigate: () => void
    onStartDrag: (node: DocNode, event: PointerEvent) => void
  } = $props()

  const isBeingDragged = $derived(draggingSlug === node.slug)
  const showBefore = $derived(
    dropIndicator?.slug === node.slug && dropIndicator.position === 'before'
  )
  const showAfter = $derived(
    dropIndicator?.slug === node.slug && dropIndicator.position === 'after'
  )
  const showInside = $derived(
    dropIndicator?.slug === node.slug && dropIndicator.position === 'inside'
  )
</script>

<div
  class={cn(
    'relative rounded-lg transition-all duration-150 ease-out motion-reduce:transition-none',
    isBeingDragged && 'scale-[0.99] opacity-35'
  )}
>
  {#if showBefore}
    <div
      aria-hidden="true"
      class="pointer-events-none absolute top-0 right-2 z-30 flex -translate-y-1/2 items-center transition-all duration-100 ease-out"
      style={`left: ${depth * 18 + 6}px;`}
    >
      <span
        class="size-2.5 shrink-0 rounded-full bg-accent-strong shadow-[0_0_8px_rgba(255,62,0,0.8)]"
      ></span>
      <span
        class="h-[2px] flex-1 rounded-full bg-accent-strong shadow-[0_0_6px_rgba(255,62,0,0.55)]"
      ></span>
    </div>
  {/if}

  {#if node.isDirectory}
    <div
      data-tree-row={node.slug}
      data-tree-dir="1"
      data-tree-depth={depth}
      class={cn(
        'flex items-center gap-1 rounded-lg px-1.5 py-1 transition-all duration-150 ease-out motion-reduce:transition-none',
        showInside
          ? 'bg-accent-soft/90 shadow-xs ring-2 ring-accent-strong/75'
          : currentDocSlug === node.slug
            ? 'bg-accent-soft'
            : 'hover:bg-bg-muted/70'
      )}
      style={`padding-left: ${depth * 18 + 4}px;`}
    >
      <button
        type="button"
        onpointerdown={(e) => onStartDrag(node, e)}
        aria-label={`Seret folder ${node.title}`}
        title="Seret untuk memindahkan folder & isinya"
        class="flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-fg-subtle transition-colors hover:bg-bg-muted hover:text-fg active:cursor-grabbing"
      >
        <LucideGripVertical class="size-3.5" />
      </button>

      <button
        type="button"
        onclick={() => onToggleFolder(node.slug)}
        aria-label={isOpen(node.slug) ? `Tutup ${node.title}` : `Buka ${node.title}`}
        class="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-fg-subtle hover:bg-bg-muted hover:text-fg"
      >
        <LucideChevronRight
          class={cn(
            'size-3.5 transition-transform duration-150 motion-reduce:transition-none',
            isOpen(node.slug) && 'rotate-90'
          )}
        />
      </button>

      {#if node.hasIndex}
        <a
          href={node.slug === 'index' ? '/docs/index' : `/docs/${node.slug}`}
          onclick={onNavigate}
          class={cn(
            'flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-xs font-medium transition-colors motion-reduce:transition-none',
            currentDocSlug === node.slug ? 'text-accent-strong' : 'text-fg hover:text-accent-strong'
          )}
        >
          <LucideFolder class="size-3.5 shrink-0 text-accent-strong" />
          <span class="break-words">{node.title}</span>
        </a>
      {:else}
        <button
          type="button"
          onclick={() => onToggleFolder(node.slug)}
          class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-left text-xs font-semibold text-fg transition-colors hover:text-accent-strong motion-reduce:transition-none"
        >
          <LucideFolder class="size-3.5 shrink-0 text-accent-strong" />
          <span class="break-words">{node.title}</span>
        </button>
      {/if}

      <span
        class="mr-1 shrink-0 rounded bg-bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-fg-subtle"
      >
        {index + 1}
      </span>
    </div>

    {#if showAfter && (!isOpen(node.slug) || node.children.length === 0)}
      <div
        aria-hidden="true"
        class="pointer-events-none absolute right-2 bottom-0 z-30 flex translate-y-1/2 items-center transition-all duration-100 ease-out"
        style={`left: ${depth * 18 + 6}px;`}
      >
        <span
          class="size-2.5 shrink-0 rounded-full bg-accent-strong shadow-[0_0_8px_rgba(255,62,0,0.8)]"
        ></span>
        <span
          class="h-[2px] flex-1 rounded-full bg-accent-strong shadow-[0_0_6px_rgba(255,62,0,0.55)]"
        ></span>
      </div>
    {/if}

    {#if isOpen(node.slug) && node.children.length > 0 && !isBeingDragged}
      <div transition:slide={{ duration: 180 }}>
        {#each node.children as child, childIdx (child.slug)}
          <div animate:flip={{ duration: 220 }}>
            <SortableTreeRow
              node={child}
              index={childIdx}
              depth={depth + 1}
              {currentDocSlug}
              {draggingSlug}
              {dropIndicator}
              {isOpen}
              {onToggleFolder}
              {onNavigate}
              {onStartDrag}
            />
          </div>
        {/each}
      </div>

      {#if showAfter}
        <div
          aria-hidden="true"
          class="pointer-events-none absolute right-2 bottom-0 z-30 flex translate-y-1/2 items-center transition-all duration-100 ease-out"
          style={`left: ${depth * 18 + 6}px;`}
        >
          <span
            class="size-2.5 shrink-0 rounded-full bg-accent-strong shadow-[0_0_8px_rgba(255,62,0,0.8)]"
          ></span>
          <span
            class="h-[2px] flex-1 rounded-full bg-accent-strong shadow-[0_0_6px_rgba(255,62,0,0.55)]"
          ></span>
        </div>
      {/if}
    {/if}
  {:else}
    <div
      data-tree-row={node.slug}
      data-tree-dir="0"
      data-tree-depth={depth}
      class={cn(
        'flex items-center gap-1 rounded-lg px-1.5 py-1 transition-all duration-150 ease-out motion-reduce:transition-none',
        currentDocSlug === node.slug ? 'bg-accent-soft' : 'hover:bg-bg-muted/70'
      )}
      style={`padding-left: ${depth * 18 + 4}px;`}
    >
      <button
        type="button"
        onpointerdown={(e) => onStartDrag(node, e)}
        aria-label={`Seret ${node.title}`}
        title="Seret untuk mengubah posisi atau memindahkan ke folder lain"
        class="flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-fg-subtle transition-colors hover:bg-bg-muted hover:text-fg active:cursor-grabbing"
      >
        <LucideGripVertical class="size-3.5" />
      </button>

      <a
        href={node.slug === 'index' ? '/docs/index' : `/docs/${node.slug}`}
        onclick={onNavigate}
        class={cn(
          'flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-xs transition-colors motion-reduce:transition-none',
          currentDocSlug === node.slug
            ? 'font-semibold text-accent-strong'
            : 'text-fg-muted hover:text-fg'
        )}
      >
        <LucideFileText
          class={cn(
            'size-3.5 shrink-0',
            currentDocSlug === node.slug ? 'text-accent-strong' : 'text-fg-subtle'
          )}
        />
        <span class="break-words">{node.title}</span>
      </a>

      <span
        class="mr-1 shrink-0 rounded bg-bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-fg-subtle"
      >
        {index + 1}
      </span>
    </div>

    {#if showAfter}
      <div
        aria-hidden="true"
        class="pointer-events-none absolute right-2 bottom-0 z-30 flex translate-y-1/2 items-center transition-all duration-100 ease-out"
        style={`left: ${depth * 18 + 6}px;`}
      >
        <span
          class="size-2.5 shrink-0 rounded-full bg-accent-strong shadow-[0_0_8px_rgba(255,62,0,0.8)]"
        ></span>
        <span
          class="h-[2px] flex-1 rounded-full bg-accent-strong shadow-[0_0_6px_rgba(255,62,0,0.55)]"
        ></span>
      </div>
    {/if}
  {/if}
</div>
