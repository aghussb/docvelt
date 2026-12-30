<script lang="ts">
  import { scale } from 'svelte/transition'
  import LucideBookOpen from '$lib/components/icons/lucide/LucideBookOpen.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideCode from '$lib/components/icons/lucide/LucideCode.svelte'
  import LucideColumns2 from '$lib/components/icons/lucide/LucideColumns2.svelte'
  import LucideInfo from '$lib/components/icons/lucide/LucideInfo.svelte'
  import LucideLayers from '$lib/components/icons/lucide/LucideLayers.svelte'
  import LucideList from '$lib/components/icons/lucide/LucideList.svelte'
  import LucideQuote from '$lib/components/icons/lucide/LucideQuote.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideSquareCheck from '$lib/components/icons/lucide/LucideSquareCheck.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import type { ToolbarMenuEntry } from '$lib/components/toolbar/menu-dropdown/index.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  let {
    open = false,
    listItems = [],
    layoutItems = [],
    referenceItems = [],
    onToggle,
    onClose
  }: {
    open: boolean
    listItems: ToolbarMenuEntry[]
    layoutItems: ToolbarMenuEntry[]
    referenceItems: ToolbarMenuEntry[]
    onToggle: () => void
    onClose: () => void
  } = $props()

  let query = $state('')

  const sections = $derived.by(() => {
    const q = query.trim()
    const raw = [
      { key: 'list', label: 'Daftar', items: listItems },
      { key: 'layout', label: 'Komponen', items: layoutItems },
      { key: 'ref', label: 'Referensi', items: referenceItems }
    ]
    return raw
      .map((s) => ({
        ...s,
        items: q
          ? fuzzyFilter(s.items, q, (it) => `${it.label} ${it.hint ?? ''} ${s.label}`)
          : s.items
      }))
      .filter((s) => s.items.length > 0)
  })

  $effect(() => {
    if (!open) query = ''
  })
</script>

<div class="relative">
  <button
    type="button"
    aria-expanded={open}
    aria-haspopup="menu"
    onclick={onToggle}
    class={cn(
      'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
      open
        ? 'border-accent-strong bg-accent-soft text-accent-strong'
        : 'border-border bg-bg text-fg hover:bg-bg-muted'
    )}
  >
    <LucideLayers class="size-3.5" />
    <span>Konten</span>
    <LucideChevronDown class="size-3 opacity-70" />
  </button>

  {#if open}
    <div
      transition:scale={{ duration: 110, start: 0.96 }}
      role="menu"
      class="absolute top-full left-0 z-40 mt-1.5 w-64 overflow-hidden rounded-xl border border-border-strong bg-bg-elevated p-1.5 shadow-xl"
    >
      <div class="relative mb-1.5 flex items-center">
        <LucideSearch class="pointer-events-none absolute left-2 size-3.5 text-fg-subtle" />
        <input
          type="text"
          placeholder="Cari konten..."
          bind:value={query}
          onkeydown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onClose()
            } else if (e.key === 'Enter' && sections[0]?.items[0]) {
              e.preventDefault()
              const first = sections[0].items[0]
              onClose()
              first.action()
            }
          }}
          class="h-7 w-full rounded-md border border-border bg-bg pr-2 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
        />
      </div>

      {#if sections.length === 0}
        <p class="px-2 py-3 text-center text-xs text-fg-subtle">Konten tidak ditemukan</p>
      {:else}
        <UIScrollArea class="max-h-72">
          <div class="space-y-2">
            {#each sections as section (section.key)}
              <div>
                <p
                  class="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
                >
                  {section.label}
                </p>
                <div class="space-y-0.5">
                  {#each section.items as item (item.id)}
                    <button
                      type="button"
                      role="menuitem"
                      onclick={() => {
                        onClose()
                        item.action()
                      }}
                      class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
                    >
                      {#if item.id === 'bullet' || item.id === 'steps'}
                        <LucideList class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else if item.id === 'task' || item.id === 'todo-card'}
                        <LucideSquareCheck class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else if item.id === 'quote'}
                        <LucideQuote class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else if item.id === 'card-group' || item.id === 'tabs'}
                        <LucideColumns2 class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else if item.id === 'api' || item.id === 'field-group'}
                        <LucideCode class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else if item.id === 'badge'}
                        <LucideTag class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else if item.id === 'abbr' || item.id === 'footnote'}
                        <LucideInfo class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else if item.id === 'changelog'}
                        <LucideBookOpen class="size-3.5 shrink-0 text-fg-subtle" />
                      {:else}
                        <LucideLayers class="size-3.5 shrink-0 text-fg-subtle" />
                      {/if}
                      <span class="truncate">{item.label}</span>
                      {#if item.hint}
                        <span class="ml-auto shrink-0 font-mono text-[10px] text-fg-subtle">
                          {item.hint}
                        </span>
                      {/if}
                    </button>
                  {/each}
                </div>
              </div>
            {/each}
          </div>
        </UIScrollArea>
      {/if}
    </div>
  {/if}
</div>
