<script lang="ts">
  import { fade, scale } from 'svelte/transition'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideSquareCheck from '$lib/components/icons/lucide/LucideSquareCheck.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { cn } from '$lib/utils/cn'

  export interface TodoDraftItem {
    id: string
    text: string
    checked: boolean
  }

  function uid(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  }

  function makeItem(text = 'Tugas baru', checked = false): TodoDraftItem {
    return { id: uid(), text, checked }
  }

  let {
    open = false,
    initialTitle = 'Daftar Tugas',
    initialItems = null,
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialTitle?: string
    initialItems?: Array<{ text: string; checked: boolean }> | null
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  let title = $state('Daftar Tugas')
  let items = $state<TodoDraftItem[]>([
    makeItem('Tugas pertama', false),
    makeItem('Tugas kedua', false)
  ])

  const doneCount = $derived(items.filter((i) => i.checked).length)
  const percent = $derived(items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0)

  let wasOpen = false
  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true
      title = initialTitle || 'Daftar Tugas'
      if (initialItems && initialItems.length > 0) {
        items = initialItems.map((it) => makeItem(it.text, it.checked))
      } else {
        items = [makeItem('Tugas pertama', false), makeItem('Tugas kedua', false)]
      }
    } else if (!open && wasOpen) {
      wasOpen = false
    }
  })

  function addItem() {
    items = [...items, makeItem('', false)]
  }

  function removeItem(id: string) {
    if (items.length <= 1) return
    items = items.filter((it) => it.id !== id)
  }

  function handleInsert() {
    const safeTitle = title.trim().replaceAll('"', "'") || 'Daftar Tugas'
    const lines = items
      .filter((it) => it.text.trim().length > 0)
      .map((it) => `- [${it.checked ? 'x' : ' '}] ${it.text.trim()}`)
      .join('\n')
    const body = lines || '- [ ] Tugas pertama'
    const snippet = isEditing
      ? `::todo{title="${safeTitle}"}\n\n${body}\n\n::`
      : `\n::todo{title="${safeTitle}"}\n\n${body}\n\n::\n`
    onInsert(snippet)
    onClose()
  }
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
    aria-label="Kartu Todo Interaktif"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2.5 backdrop-blur-xs sm:p-4"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') onClose()
    }}
  >
    <div
      transition:scale={{ duration: 150, start: 0.96 }}
      class="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-4 shadow-2xl sm:max-h-[88dvh] sm:p-5"
    >
      <div class="mb-3 flex shrink-0 items-center justify-between sm:mb-4">
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex size-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500"
          >
            <LucideSquareCheck class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Kartu Todo' : 'Buat Kartu Todo'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Checklist interaktif dengan progress bar (<code>::todo</code>)
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal todo"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <!-- Progress preview -->
      <div class="mb-3 shrink-0 rounded-xl border border-border bg-bg px-3.5 py-2.5">
        <div class="mb-1.5 flex items-center justify-between text-[11px]">
          <span class="font-semibold text-fg">{title.trim() || 'Daftar Tugas'}</span>
          <span class="font-mono text-fg-subtle">{doneCount}/{items.length} ({percent}%)</span>
        </div>
        <div class="h-1.5 overflow-hidden rounded-full bg-bg-muted">
          <div
            class={cn(
              'h-full rounded-full transition-all duration-200',
              percent === 100 ? 'bg-emerald-500' : 'bg-accent-strong'
            )}
            style={`width: ${percent}%`}
          ></div>
        </div>
      </div>

      <label class="mb-3 block shrink-0">
        <span class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
          Judul Kartu Todo
        </span>
        <input
          type="text"
          bind:value={title}
          placeholder="contoh: Persiapan Rilis"
          class="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg focus:border-accent-strong focus:outline-none"
        />
      </label>

      <UIScrollArea class="min-h-0 flex-1">
        <div class="space-y-2 pr-1">
          {#each items as item (item.id)}
            <div
              class="flex items-center gap-2 rounded-lg border border-border bg-bg px-2.5 py-1.5"
            >
              <input
                type="checkbox"
                bind:checked={item.checked}
                aria-label="Status selesai"
                class="size-4 shrink-0 cursor-pointer accent-emerald-500"
              />
              <input
                type="text"
                bind:value={item.text}
                placeholder="Nama tugas..."
                class={cn(
                  'h-7 min-w-0 flex-1 bg-transparent text-xs focus:outline-none',
                  item.checked ? 'text-fg-subtle line-through' : 'text-fg'
                )}
              />
              {#if items.length > 1}
                <button
                  type="button"
                  aria-label="Hapus tugas"
                  onclick={() => removeItem(item.id)}
                  class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-fg-subtle hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <LucideTrash2 class="size-3.5" />
                </button>
              {/if}
            </div>
          {/each}

          <button
            type="button"
            onclick={addItem}
            class="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-strong py-2 text-xs font-medium text-fg-muted transition-colors hover:border-accent-strong hover:text-accent-strong"
          >
            <LucidePlus class="size-3.5" />
            <span>Tambah Tugas</span>
          </button>
        </div>
      </UIScrollArea>

      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan Todo'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
