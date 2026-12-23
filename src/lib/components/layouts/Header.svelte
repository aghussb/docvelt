<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { scale } from 'svelte/transition'
  import LucideBrain from '$lib/components/icons/lucide/LucideBrain.svelte'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideKeyboard from '$lib/components/icons/lucide/LucideKeyboard.svelte'
  import LucideMaximize2 from '$lib/components/icons/lucide/LucideMaximize2.svelte'
  import LucideMoon from '$lib/components/icons/lucide/LucideMoon.svelte'
  import LucidePanelLeft from '$lib/components/icons/lucide/LucidePanelLeft.svelte'
  import LucidePencil from '$lib/components/icons/lucide/LucidePencil.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideSun from '$lib/components/icons/lucide/LucideSun.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocCollection, DocDocument } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'

  const readOnly = $derived(Boolean(page.data.readOnly))
  const isDocsRoute = $derived(page.url.pathname.startsWith('/docs'))
  const isGraphRoute = $derived(page.url.pathname.startsWith('/graph'))
  const currentDoc = $derived(isDocsRoute ? (page.data.doc as DocDocument | undefined) : undefined)
  const collections = $derived((page.data.collections ?? []) as DocCollection[])
  const activeCollectionId = $derived((page.data.activeCollection ?? '') as string)
  const activeCollection = $derived(
    collections.find((c) => c.id === activeCollectionId) ?? collections[0]
  )

  let switcherRef = $state<HTMLElement>()
  let switcherOpen = $state(false)

  onClickOutside(
    () => switcherRef,
    () => {
      if (switcherOpen) switcherOpen = false
    }
  )

  function selectCollection(col: DocCollection) {
    switcherOpen = false
    void goto(col.href)
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && switcherOpen) switcherOpen = false
  }}
/>

<header
  class="sticky top-0 z-40 h-16 border-b border-border bg-bg/85 backdrop-blur-md transition-colors duration-200 motion-reduce:transition-none"
>
  <div class="mx-auto flex h-full max-w-[90rem] items-center justify-between gap-4 px-4 sm:px-6">
    <div class="flex min-w-0 items-center gap-3">
      <a href="/" class="flex shrink-0 items-center text-fg transition-opacity hover:opacity-85">
        <span class="font-mono text-base font-bold tracking-tight">
          <span class="text-accent-strong">.</span>docvelt
        </span>
      </a>

      {#if currentDoc && collections.length > 0}
        <div class="hidden h-6 w-px shrink-0 bg-border md:block" aria-hidden="true"></div>
        <div class="relative hidden md:block" bind:this={switcherRef}>
          <button
            type="button"
            onclick={() => (switcherOpen = !switcherOpen)}
            aria-haspopup="listbox"
            aria-expanded={switcherOpen}
            class="flex h-9 max-w-56 cursor-pointer items-center gap-2 rounded-lg border border-transparent px-2.5 text-left transition-colors hover:border-border hover:bg-bg-muted/70 motion-reduce:transition-none"
          >
            <LucideFolder class="size-4 shrink-0 text-accent-strong" />
            <span class="truncate text-xs font-semibold text-fg">
              {activeCollection?.title ?? 'Pilih Dokumen'}
            </span>
            <LucideChevronDown
              class={cn(
                'size-3.5 shrink-0 text-fg-subtle transition-transform duration-150 motion-reduce:transition-none',
                switcherOpen && 'rotate-180'
              )}
            />
          </button>

          {#if switcherOpen}
            <div
              transition:scale={{ duration: 120, start: 0.96 }}
              role="listbox"
              aria-label="Pilih koleksi dokumen"
              class="absolute top-[calc(100%+0.35rem)] left-0 z-50 w-64 rounded-xl border border-border bg-bg-elevated p-1.5 shadow-2xl"
            >
              {#each collections as col (col.id)}
                <button
                  type="button"
                  role="option"
                  aria-selected={col.id === activeCollectionId}
                  onclick={() => selectCollection(col)}
                  class={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors motion-reduce:transition-none',
                    col.id === activeCollectionId
                      ? 'bg-accent-soft text-accent-strong'
                      : 'text-fg hover:bg-bg-muted'
                  )}
                >
                  <div class="min-w-0">
                    <div class="truncate text-xs font-medium">{col.title}</div>
                    <div class="truncate font-mono text-[10px] opacity-70">
                      content/{col.id}/ • {col.pageCount} hal
                    </div>
                  </div>
                  {#if col.id === activeCollectionId}
                    <LucideCheck class="size-3.5 shrink-0" />
                  {/if}
                </button>
              {/each}
            </div>
          {/if}
        </div>
      {/if}
    </div>

    <div class="flex shrink-0 items-center gap-2">
      {#if currentDoc}
        <div
          role="group"
          aria-label="Mode tampilan preview"
          class="relative hidden h-9 items-center rounded-lg border border-border bg-bg-muted/70 p-0.5 lg:inline-flex"
        >
          <span
            aria-hidden="true"
            class={cn(
              'pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-8 rounded-md bg-bg shadow-sm transition-transform duration-200 ease-out motion-reduce:transition-none',
              uiStore.sidebarCollapsed ? 'translate-x-8' : 'translate-x-0'
            )}
          ></span>

          <UITooltip text="Preview dengan sidebar kiri" position="bottom" align="center">
            <button
              type="button"
              aria-label="Preview dengan sidebar kiri"
              aria-pressed={!uiStore.sidebarCollapsed}
              onclick={() => uiStore.setSidebarCollapsed(false)}
              class={cn(
                'relative z-10 inline-flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors motion-reduce:transition-none',
                !uiStore.sidebarCollapsed ? 'text-accent-strong' : 'text-fg-muted hover:text-fg'
              )}
            >
              <LucidePanelLeft class="size-4" />
            </button>
          </UITooltip>

          <UITooltip text="Preview lebar (sembunyikan sidebar kiri)" position="bottom" align="end">
            <button
              type="button"
              aria-label="Preview tanpa sidebar kiri"
              aria-pressed={uiStore.sidebarCollapsed}
              onclick={() => uiStore.setSidebarCollapsed(true)}
              class={cn(
                'relative z-10 inline-flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors motion-reduce:transition-none',
                uiStore.sidebarCollapsed ? 'text-accent-strong' : 'text-fg-muted hover:text-fg'
              )}
            >
              <LucideMaximize2 class="size-3.5" />
            </button>
          </UITooltip>
        </div>

        {#if !readOnly}
          <a
            href={`/edit/${currentDoc.slug}`}
            class="hidden h-9 items-center gap-1.5 rounded-lg border border-border bg-bg px-3 text-xs font-medium whitespace-nowrap text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none lg:inline-flex"
          >
            <LucidePencil class="size-3.5" />
            <span>Edit halaman</span>
          </a>
        {/if}
      {/if}

      {#if !readOnly}
        <UIButton
          variant="outline"
          size="sm"
          title="Tambah halaman baru"
          onclick={() => uiStore.openCreateModal()}
          class="hidden h-9 rounded-lg sm:inline-flex"
        >
          <LucidePlus class="size-4" />
          <span>Baru</span>
        </UIButton>
      {/if}

      <button
        type="button"
        onclick={() => uiStore.openSearch()}
        aria-label="Cari dokumentasi"
        class="inline-flex h-9 cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-bg-muted/70 px-3 text-sm text-fg-muted transition-colors hover:border-border-strong hover:text-fg motion-reduce:transition-none sm:w-48 sm:justify-between"
      >
        <span class="flex items-center gap-2">
          <LucideSearch class="size-4" />
          <span class="hidden sm:inline">Cari docs...</span>
        </span>
        <kbd
          class="hidden rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[10px] font-medium text-fg-subtle sm:inline"
        >
          Ctrl+K
        </kbd>
      </button>

      <UITooltip text="Pintasan Keyboard (?)" position="bottom" align="end">
        <UIButton
          variant="ghost"
          size="icon"
          ariaLabel="Pintasan keyboard"
          onclick={() => uiStore.openShortcuts()}
          class="hidden sm:inline-flex"
        >
          <LucideKeyboard class="size-[18px]" />
        </UIButton>
      </UITooltip>

      <UITooltip text="Graph & Mind Map Dokumen" position="bottom" align="end">
        <a
          href="/graph"
          aria-label="Buka Graph & Mind Map Dokumen"
          aria-current={isGraphRoute ? 'page' : undefined}
          class={cn(
            'inline-flex size-9 items-center justify-center rounded-lg text-pink-500 transition-colors hover:bg-pink-500/12 hover:text-pink-400 motion-reduce:transition-none',
            isGraphRoute && 'bg-pink-500/15 ring-1 ring-pink-500/35'
          )}
        >
          <LucideBrain class="size-[18px]" />
        </a>
      </UITooltip>

      <UIButton
        variant="ghost"
        size="icon"
        ariaLabel={themeStore.mode === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
        title={themeStore.mode === 'dark' ? 'Mode terang' : 'Mode gelap'}
        onclick={() => themeStore.toggle()}
      >
        {#if themeStore.mode === 'dark'}
          <LucideSun class="size-[18px] text-amber-400" />
        {:else}
          <LucideMoon class="size-[18px]" />
        {/if}
      </UIButton>
    </div>
  </div>
</header>
