<script lang="ts">
  import { scale } from 'svelte/transition'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideCode from '$lib/components/icons/lucide/LucideCode.svelte'
  import LucideLayers from '$lib/components/icons/lucide/LucideLayers.svelte'
  import LucideSquareCode from '$lib/components/icons/lucide/LucideSquareCode.svelte'
  import { cn } from '$lib/utils/cn'

  export interface CodeMenuItem {
    id: string
    label: string
    hint?: string
    category: string
    action: () => void
  }

  let {
    open = false,
    items = [],
    onToggle,
    onClose
  }: {
    open: boolean
    items: CodeMenuItem[]
    onToggle: () => void
    onClose: () => void
  } = $props()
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
    <LucideSquareCode class="size-3.5" />
    <span>Kode</span>
    <LucideChevronDown class="size-3 opacity-70" />
  </button>

  {#if open}
    <div
      transition:scale={{ duration: 110, start: 0.96 }}
      role="menu"
      class="absolute top-full left-0 z-40 mt-1.5 w-72 overflow-hidden rounded-xl border border-border-strong bg-bg-elevated p-1.5 shadow-xl"
    >
      <div class="space-y-0.5">
        {#each items as item (item.id)}
          <button
            type="button"
            role="menuitem"
            onclick={() => {
              onClose()
              item.action()
            }}
            class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
          >
            {#if item.id === 'code-inline'}
              <LucideCode class="size-3.5 shrink-0 text-fg-subtle" />
            {:else if item.id === 'code-block'}
              <LucideSquareCode class="size-3.5 shrink-0 text-fg-subtle" />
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
  {/if}
</div>
