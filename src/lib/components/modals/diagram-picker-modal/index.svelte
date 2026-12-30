<script lang="ts">
  import { fade, scale } from 'svelte/transition'
  import LucideDatabase from '$lib/components/icons/lucide/LucideDatabase.svelte'
  import LucideGitBranch from '$lib/components/icons/lucide/LucideGitBranch.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { renderMermaidDiagrams } from '$lib/utils/mermaid-render'

  export interface DiagramTemplateItem {
    id: string
    label: string
    hint: string
    kind: 'mermaid' | 'dbml'
    source: string
    snippet: string
  }

  let {
    open = false,
    templates = [],
    onSelect,
    onClose
  }: {
    open: boolean
    templates: DiagramTemplateItem[]
    onSelect: (tpl: DiagramTemplateItem) => void
    onClose: () => void
  } = $props()

  let query = $state('')
  let gridRef = $state<HTMLElement | null>(null)

  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase()
    if (!q) return templates
    return templates.filter(
      (t) =>
        t.label.toLowerCase().includes(q) ||
        t.hint.toLowerCase().includes(q) ||
        t.kind.toLowerCase().includes(q)
    )
  })

  $effect(() => {
    if (!open) {
      query = ''
    }
  })

  $effect(() => {
    if (!open || !gridRef) return
    const _list = filtered
    const isDark = themeStore.mode === 'dark'
    void renderMermaidDiagrams(gridRef, isDark, { skipSkeleton: true })
  })
</script>

<svelte:window
  onkeydown={(e) => {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }}
/>

{#if open}
  <div
    transition:fade={{ duration: 140 }}
    role="dialog"
    aria-modal="true"
    aria-label="Pilih dan pratinjau diagram"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2.5 backdrop-blur-xs sm:p-6"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') onClose()
    }}
    tabindex="-1"
  >
    <div
      transition:scale={{ duration: 150, start: 0.96 }}
      class="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated shadow-2xl sm:max-h-[88dvh]"
    >
      <!-- Header -->
      <div
        class="flex shrink-0 flex-col gap-2.5 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      >
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideGitBranch class="size-4" />
          </span>
          <div>
            <h2 class="text-sm font-semibold text-fg">Pilih Diagram</h2>
            <p class="text-[11px] text-fg-subtle">
              Pratinjau langsung Mermaid.js &amp; Database DBML — klik kartu untuk menyisipkan
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <div class="relative flex flex-1 items-center sm:w-56 sm:flex-none">
            <LucideSearch class="pointer-events-none absolute left-2.5 size-3.5 text-fg-subtle" />
            <input
              type="text"
              placeholder="Cari diagram..."
              bind:value={query}
              class="h-8 w-full rounded-lg border border-border bg-bg pr-2.5 pl-8 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
            />
          </div>

          <button
            type="button"
            onclick={onClose}
            aria-label="Tutup modal diagram"
            class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
          >
            <LucideX class="size-4" />
          </button>
        </div>
      </div>

      <!-- Preview Grid -->
      <UIScrollArea class="min-h-0 flex-1">
        {#if filtered.length === 0}
          <div class="flex h-48 items-center justify-center px-4 text-xs text-fg-subtle">
            Diagram tidak ditemukan untuk &ldquo;{query}&rdquo;
          </div>
        {:else}
          <div
            bind:this={gridRef}
            class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3"
          >
            {#each filtered as tpl (tpl.id)}
              <button
                type="button"
                onclick={() => {
                  onSelect(tpl)
                  onClose()
                }}
                class="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border bg-bg text-left transition-all duration-150 hover:border-accent-strong hover:shadow-lg motion-reduce:transition-none"
              >
                <!-- Live Diagram Preview Area -->
                <div
                  class="relative flex h-40 w-full items-center justify-center overflow-hidden border-b border-border bg-bg-muted/35 p-3"
                >
                  {#if tpl.kind === 'dbml'}
                    <div
                      class="doc-dbml pointer-events-none flex h-full w-full items-center justify-center [&_svg]:max-h-32 [&_svg]:max-w-full"
                      data-dbml="true"
                    >
                      <div class="doc-mermaid flex items-center justify-center" data-mermaid="true">
                        <pre class="doc-mermaid-source hidden"><code>{tpl.source}</code></pre>
                      </div>
                    </div>
                  {:else}
                    <div
                      class="doc-mermaid pointer-events-none flex h-full w-full items-center justify-center [&_svg]:max-h-32 [&_svg]:max-w-full"
                      data-mermaid="true"
                    >
                      <pre class="doc-mermaid-source hidden"><code>{tpl.source}</code></pre>
                    </div>
                  {/if}

                  <span
                    class="absolute top-2 right-2 rounded-md border border-border bg-bg-elevated/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-fg-subtle backdrop-blur-xs"
                  >
                    {tpl.kind === 'dbml' ? 'DBML' : 'Mermaid'}
                  </span>
                </div>

                <!-- Card Footer -->
                <div class="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div class="flex min-w-0 items-center gap-2">
                    {#if tpl.kind === 'dbml'}
                      <LucideDatabase class="size-3.5 shrink-0 text-accent-strong" />
                    {:else}
                      <LucideGitBranch class="size-3.5 shrink-0 text-accent-strong" />
                    {/if}
                    <span
                      class="truncate text-xs font-semibold text-fg group-hover:text-accent-strong"
                    >
                      {tpl.label}
                    </span>
                  </div>
                  <span class="shrink-0 font-mono text-[10px] text-fg-subtle">{tpl.hint}</span>
                </div>
              </button>
            {/each}
          </div>
        {/if}
      </UIScrollArea>
    </div>
  </div>
{/if}
