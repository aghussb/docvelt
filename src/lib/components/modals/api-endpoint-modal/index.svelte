<script lang="ts">
  import { fade, scale } from 'svelte/transition'
  import LucideCode from '$lib/components/icons/lucide/LucideCode.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { cn } from '$lib/utils/cn'

  export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

  const METHODS: Array<{ id: HttpMethod; bg: string }> = [
    { id: 'GET', bg: 'bg-emerald-500' },
    { id: 'POST', bg: 'bg-blue-500' },
    { id: 'PUT', bg: 'bg-amber-500' },
    { id: 'PATCH', bg: 'bg-amber-500' },
    { id: 'DELETE', bg: 'bg-rose-500' }
  ]

  let {
    open = false,
    initialMethod = 'GET' as HttpMethod,
    initialPath = '/api/v1/items',
    initialBody = 'Mengambil daftar item.',
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialMethod?: HttpMethod
    initialPath?: string
    initialBody?: string
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  let method = $state<HttpMethod>('GET')
  let path = $state('/api/v1/items')
  let body = $state('Mengambil daftar item.')

  let wasOpen = false
  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true
      method = initialMethod || 'GET'
      path = initialPath || '/api/v1/items'
      body = initialBody
    } else if (!open && wasOpen) {
      wasOpen = false
    }
  })

  function handleInsert() {
    const cleanPath = path.trim().replaceAll('"', "'") || '/api/v1/items'
    const cleanBody = body.trim()
    const content = cleanBody ? `\n\n${cleanBody}\n\n` : '\n'
    const snippet = isEditing
      ? `::api{method="${method}" path="${cleanPath}"}${content}::`
      : `\n::api{method="${method}" path="${cleanPath}"}${content}::\n`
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
    aria-label="Endpoint API"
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
            class="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideCode class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Endpoint API' : 'Buat Endpoint API'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Dokumentasi method HTTP, path endpoint, dan contoh respons
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal endpoint API"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <UIScrollArea class="min-h-0 flex-1">
        <div class="space-y-3.5 pr-1">
          <div>
            <span
              class="mb-1.5 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              HTTP Method
            </span>
            <div class="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {#each METHODS as m (m.id)}
                <button
                  type="button"
                  onclick={() => (method = m.id)}
                  class={cn(
                    'cursor-pointer rounded-lg border py-1.5 font-mono text-[11px] font-bold transition-all',
                    method === m.id
                      ? `${m.bg} border-transparent text-white shadow-xs`
                      : 'border-border bg-bg text-fg-muted hover:text-fg'
                  )}
                >
                  {m.id}
                </button>
              {/each}
            </div>
          </div>

          <label class="block">
            <span
              class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Path Endpoint
            </span>
            <input
              type="text"
              bind:value={path}
              placeholder="/api/v1/users"
              class="h-9 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
            />
          </label>

          <label class="block">
            <span
              class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Deskripsi / Contoh Payload (Markdown)
            </span>
            <textarea
              rows="5"
              bind:value={body}
              spellcheck="false"
              class="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 font-mono text-xs leading-relaxed text-fg focus:border-accent-strong focus:outline-none"
            ></textarea>
          </label>

          <div>
            <span
              class="mb-1.5 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
            >
              Pratinjau
            </span>
            <div class="doc-api-card my-0">
              <div class="doc-api-header">
                <span class="doc-api-method" data-method={method}>{method}</span>
                <code class="doc-api-path">{path.trim() || '/api/v1/items'}</code>
              </div>
              {#if body.trim()}
                <div class="doc-api-body whitespace-pre-wrap text-xs text-fg-muted">
                  {body.trim()}
                </div>
              {/if}
            </div>
          </div>
        </div>
      </UIScrollArea>

      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan API'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
