<script lang="ts">
  import { fade, scale } from 'svelte/transition'
  import LucideLightbulb from '$lib/components/icons/lucide/LucideLightbulb.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { cn } from '$lib/utils/cn'

  export type AlertType = 'note' | 'tip' | 'important' | 'warning' | 'caution' | 'custom'

  let {
    open = false,
    onInsert,
    onClose
  }: {
    open: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  const TYPE_OPTIONS: Array<{ id: AlertType; label: string; color: string; defaultTitle: string }> =
    [
      { id: 'note', label: 'Note', color: '#0ea5e9', defaultTitle: 'Note' },
      { id: 'tip', label: 'Tip', color: '#10b981', defaultTitle: 'Tip' },
      { id: 'important', label: 'Important', color: '#8b5cf6', defaultTitle: 'Important' },
      { id: 'warning', label: 'Warning', color: '#f59e0b', defaultTitle: 'Warning' },
      { id: 'caution', label: 'Caution', color: '#f43f5e', defaultTitle: 'Caution' },
      { id: 'custom', label: 'Custom', color: '#f97316', defaultTitle: 'Custom' }
    ]

  let alertType = $state<AlertType>('tip')
  let customTitle = $state('')
  let customHex = $state('#f97316')
  let message = $state('Tulis pesan penting atau tips di sini.')
  let colorInputEl = $state<HTMLInputElement>()

  const selectedTypeMeta = $derived(TYPE_OPTIONS.find((t) => t.id === alertType) ?? TYPE_OPTIONS[1])
  const previewTitle = $derived(customTitle.trim() || selectedTypeMeta.defaultTitle)
  const previewHex = $derived(alertType === 'custom' ? customHex : selectedTypeMeta.color)

  function getContrastText(hex: string): string {
    const clean = hex.replace('#', '')
    if (clean.length !== 6) return '#ffffff'
    const r = Number.parseInt(clean.slice(0, 2), 16)
    const g = Number.parseInt(clean.slice(2, 4), 16)
    const b = Number.parseInt(clean.slice(4, 6), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.62 ? '#18181b' : '#ffffff'
  }

  function handleInsert() {
    const attrs: string[] = [`type="${alertType}"`]
    if (customTitle.trim()) {
      attrs.push(`title="${customTitle.trim().replaceAll('"', "'")}"`)
    }
    if (alertType === 'custom') {
      attrs.push(`color="${customHex}"`)
    }
    const body = message.trim() || 'Isi pesan alert.'
    onInsert(`\n::alert{${attrs.join(' ')}}\n${body}\n::\n`)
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
    aria-label="Custom Alert"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2.5 backdrop-blur-xs sm:p-4"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') onClose()
    }}
  >
    <div
      transition:scale={{ duration: 150, start: 0.96 }}
      class="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-4 shadow-2xl sm:p-5"
    >
      <div class="mb-3 flex shrink-0 items-center justify-between sm:mb-4">
        <div class="flex items-center gap-2">
          <span
            class="inline-flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideLightbulb class="size-4" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">Custom Alert</h3>
            <p class="text-[11px] text-fg-subtle">Atur tipe, judul, warna, dan isi pesan</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal custom alert"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <UIScrollArea class="min-h-0 flex-1">
        <div class="space-y-3.5 pr-1">
          <!-- Type -->
          <div>
            <span
              class="mb-1.5 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Tipe Alert
            </span>
            <div class="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {#each TYPE_OPTIONS as opt (opt.id)}
                {#if opt.id === 'custom'}
                  <div class="relative">
                    <input
                      bind:this={colorInputEl}
                      type="color"
                      aria-label="Pilih warna custom alert"
                      bind:value={customHex}
                      oninput={() => (alertType = 'custom')}
                      class="sr-only"
                    />
                    <button
                      type="button"
                      onclick={() => {
                        alertType = 'custom'
                        colorInputEl?.click()
                      }}
                      class={cn(
                        'flex h-full w-full cursor-pointer items-center justify-center rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-all',
                        alertType === 'custom'
                          ? 'ring-2 ring-fg/40 ring-offset-1 ring-offset-bg-elevated'
                          : 'border-transparent opacity-90 hover:opacity-100'
                      )}
                      style={`background-color: ${customHex}; border-color: ${customHex}; color: ${getContrastText(customHex)};`}
                    >
                      Custom
                    </button>
                  </div>
                {:else}
                  <button
                    type="button"
                    onclick={() => (alertType = opt.id)}
                    class={cn(
                      'flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors',
                      alertType === opt.id
                        ? 'border-accent-strong bg-accent-soft text-accent-strong'
                        : 'border-border bg-bg text-fg-muted hover:text-fg'
                    )}
                  >
                    <span
                      class="size-2 shrink-0 rounded-full"
                      style={`background-color: ${opt.color}`}
                    ></span>
                    <span>{opt.label}</span>
                  </button>
                {/if}
              {/each}
            </div>
          </div>

          <!-- Title -->
          <label class="block">
            <span
              class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Judul Kustom (opsional)
            </span>
            <input
              type="text"
              bind:value={customTitle}
              placeholder={selectedTypeMeta.defaultTitle}
              class="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg focus:border-accent-strong focus:outline-none"
            />
          </label>

          <!-- Message -->
          <label class="block">
            <span
              class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Isi Pesan
            </span>
            <textarea
              rows="3"
              bind:value={message}
              class="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg focus:border-accent-strong focus:outline-none"
            ></textarea>
          </label>

          <!-- Live Preview -->
          <div>
            <span
              class="mb-1.5 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Pratinjau
            </span>
            <aside
              class="rounded-r-lg border-l-4 px-4 py-3 text-xs leading-relaxed"
              style={`border-left-color: ${previewHex}; background-color: color-mix(in srgb, ${previewHex} 12%, transparent);`}
            >
              <div class="mb-1 font-bold tracking-wide uppercase" style={`color: ${previewHex};`}>
                {previewTitle}
              </div>
              <div class="whitespace-pre-wrap text-fg">
                {message.trim() || 'Isi pesan alert.'}
              </div>
            </aside>
          </div>
        </div>
      </UIScrollArea>

      <div class="mt-3 flex shrink-0 justify-end gap-2 border-t border-border pt-3 sm:mt-4">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>Sisipkan Alert</UIButton>
      </div>
    </div>
  </div>
{/if}
