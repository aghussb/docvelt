<script lang="ts">
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { fade, scale } from 'svelte/transition'
  import LucideKeyboard from '$lib/components/icons/lucide/LucideKeyboard.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'

  let panelRef = $state<HTMLElement>()

  onClickOutside(
    () => panelRef,
    () => {
      if (uiStore.shortcutsOpen) uiStore.closeShortcuts()
    }
  )

  const readOnly = $derived(Boolean(page.data.readOnly))

  const allGroups = [
    {
      title: 'Navigasi & Global',
      items: [
        { keys: ['Ctrl', 'K'], label: 'Buka pencarian global (fuzzy + tag)' },
        { keys: ['?'], label: 'Buka / tutup daftar pintasan keyboard' },
        { keys: ['Esc'], label: 'Tutup modal, lightbox, atau presentasi' }
      ]
    },
    {
      title: 'Editor (/edit/...)',
      items: [
        { keys: ['Ctrl', 'S'], label: 'Simpan perubahan dokumen' },
        { keys: ['/'], label: 'Buka Slash Command menu cepat' },
        { keys: ['Ctrl', 'V'], label: 'Tempel gambar dari clipboard & unggah' },
        { keys: ['Ctrl', 'Z'], label: 'Undo perubahan di editor' },
        { keys: ['Drag File'], label: 'Seret gambar/file ke editor untuk unggah' },
        { keys: ['Klik 2x'], label: 'Reset pembatas split divider ke 50/50' }
      ]
    },
    {
      title: 'Presentasi & Lightbox',
      items: [
        { keys: ['←', '→'], label: 'Pindah slide sebelumnya / berikutnya' },
        { keys: ['Spasi'], label: 'Slide berikutnya dalam mode presentasi' },
        { keys: ['Scroll'], label: 'Zoom masuk / keluar di Media Lightbox' }
      ]
    }
  ]
  const groups = $derived(
    readOnly ? allGroups.filter((g) => !g.title.startsWith('Editor')) : allGroups
  )
</script>

{#if uiStore.shortcutsOpen}
  <div
    transition:fade={{ duration: 140 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 140, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label="Pintasan Keyboard"
      class="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-2xl"
    >
      <div class="flex shrink-0 items-center justify-between border-b border-border px-5 py-3.5">
        <div class="flex items-center gap-2.5">
          <div
            class="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideKeyboard class="size-4" />
          </div>
          <div>
            <h2 class="text-sm font-semibold text-fg">Pintasan Keyboard</h2>
            <p class="text-[11px] text-fg-muted">Navigasi lebih cepat di docvelt</p>
          </div>
        </div>

        <UIButton
          variant="ghost"
          size="icon"
          ariaLabel="Tutup pintasan keyboard"
          onclick={() => uiStore.closeShortcuts()}
        >
          <LucideX class="size-4" />
        </UIButton>
      </div>

      <UIScrollArea class="min-h-0 flex-1 p-5">
        <div class="space-y-5">
          {#each groups as group (group.title)}
            <div>
              <h3 class="mb-2 text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
                {group.title}
              </h3>
              <div class="divide-y divide-border overflow-hidden rounded-xl border border-border">
                {#each group.items as item (item.label)}
                  <div class="flex items-center justify-between gap-3 bg-bg px-3.5 py-2 text-xs">
                    <span class="text-fg-muted">{item.label}</span>
                    <div class="flex shrink-0 items-center gap-1">
                      {#each item.keys as k, ki (ki)}
                        <kbd
                          class="rounded border border-border bg-bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-fg"
                        >
                          {k}
                        </kbd>
                      {/each}
                    </div>
                  </div>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      </UIScrollArea>
    </div>
  </div>
{/if}
