<script lang="ts">
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { fade, scale, slide } from 'svelte/transition'
  import LucideChevronRight from '$lib/components/icons/lucide/LucideChevronRight.svelte'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocCollection, DocNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  const payload = $derived(uiStore.treeExplorerModal)
  const tree = $derived((page.data.collectionTree ?? page.data.tree ?? []) as DocNode[])
  const collections = $derived((page.data.collections ?? []) as DocCollection[])
  const activeCollectionId = $derived((page.data.activeCollection ?? '') as string)
  const activeCollection = $derived(collections.find((c) => c.id === activeCollectionId))

  const currentDocSlug = $derived.by(() => {
    const p = page.url.pathname
    if (!p.startsWith('/docs/')) return ''
    return decodeURIComponent(p.slice('/docs/'.length))
  })

  let panelRef = $state<HTMLElement>()
  let scrollHostRef = $state<HTMLElement | null>(null)
  let query = $state('')
  let expandedMap = $state<Record<string, boolean>>({})

  onClickOutside(
    () => panelRef,
    () => {
      if (payload) uiStore.closeTreeExplorer()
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

  const allDocs = $derived(flattenDocs(tree))
  const filteredDocs = $derived(
    query.trim() ? fuzzyFilter(allDocs, query, (d) => `${d.title} ${d.slug}`) : []
  )

  function setAllExpanded(value: boolean) {
    const next: Record<string, boolean> = {}
    for (const slug of collectAllFolderSlugs(tree)) {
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

  // Initialize expanded state & scroll focused folder into view when modal opens
  $effect(() => {
    const p = payload
    if (!p) {
      query = ''
      return
    }
    const next: Record<string, boolean> = {}
    for (const slug of collectAllFolderSlugs(tree)) {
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
    uiStore.closeTreeExplorer()
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape') closeModal()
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
      class="flex h-[76vh] max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-2xl"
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
              Tampilan lengkap seluruh level folder ({allDocs.length} halaman)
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
      <div bind:this={scrollHostRef} class="flex min-h-0 flex-1 flex-col">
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
          {:else if tree.length === 0}
            <p class="py-10 text-center text-xs text-fg-subtle">
              Belum ada halaman di koleksi ini.
            </p>
          {:else}
            <div class="space-y-0.5">
              {#each tree as node (node.slug)}
                {@render renderTreeNode(node, 0)}
              {/each}
            </div>
          {/if}
        </UIScrollArea>
      </div>
    </div>
  </div>
{/if}

{#snippet renderTreeNode(node: DocNode, depth: number)}
  {#if node.isDirectory}
    <div data-explorer-slug={node.slug}>
      <div
        class={cn(
          'flex items-center gap-1 rounded-lg px-1.5 py-1 transition-colors motion-reduce:transition-none',
          currentDocSlug === node.slug && 'bg-accent-soft'
        )}
        style={`padding-left: ${depth * 18 + 6}px;`}
      >
        <button
          type="button"
          onclick={() => toggleFolder(node.slug)}
          aria-label={isOpen(node.slug) ? `Tutup ${node.title}` : `Buka ${node.title}`}
          class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-fg-subtle hover:bg-bg-muted hover:text-fg"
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
            onclick={closeModal}
            class={cn(
              'flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1 text-xs font-medium transition-colors motion-reduce:transition-none',
              currentDocSlug === node.slug
                ? 'text-accent-strong'
                : 'text-fg hover:text-accent-strong'
            )}
          >
            <LucideFolder class="size-3.5 shrink-0 text-accent-strong" />
            <span class="break-words">{node.title}</span>
          </a>
        {:else}
          <button
            type="button"
            onclick={() => toggleFolder(node.slug)}
            class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs font-semibold text-fg transition-colors hover:text-accent-strong motion-reduce:transition-none"
          >
            <LucideFolder class="size-3.5 shrink-0 text-accent-strong" />
            <span class="break-words">{node.title}</span>
          </button>
        {/if}
      </div>

      {#if isOpen(node.slug) && node.children.length > 0}
        <div transition:slide={{ duration: 180 }} class="overflow-hidden">
          {#each node.children as child (child.slug)}
            {@render renderTreeNode(child, depth + 1)}
          {/each}
        </div>
      {/if}
    </div>
  {:else}
    <a
      data-explorer-slug={node.slug}
      href={node.slug === 'index' ? '/docs/index' : `/docs/${node.slug}`}
      onclick={closeModal}
      class={cn(
        'flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors motion-reduce:transition-none',
        currentDocSlug === node.slug
          ? 'bg-accent-soft font-semibold text-accent-strong'
          : 'text-fg-muted hover:bg-bg-muted hover:text-fg'
      )}
      style={`padding-left: ${depth * 18 + 30}px;`}
    >
      <LucideFileText
        class={cn(
          'size-3.5 shrink-0',
          currentDocSlug === node.slug ? 'text-accent-strong' : 'text-fg-subtle'
        )}
      />
      <span class="break-words">{node.title}</span>
    </a>
  {/if}
{/snippet}
