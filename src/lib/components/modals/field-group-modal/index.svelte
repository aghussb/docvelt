<script lang="ts">
  import { fade, scale } from 'svelte/transition'
  import LucideList from '$lib/components/icons/lucide/LucideList.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'

  export interface FieldDraftItem {
    id: string
    name: string
    type: string
    required: boolean
    defaultVal: string
    description: string
  }

  function uid(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  }

  function makeField(
    name = 'paramName',
    type = 'string',
    required = false,
    defaultVal = '',
    description = ''
  ): FieldDraftItem {
    return { id: uid(), name, type, required, defaultVal, description }
  }

  let {
    open = false,
    initialFields = null,
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialFields?: Array<Omit<FieldDraftItem, 'id'>> | null
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  let fields = $state<FieldDraftItem[]>([
    makeField('apiKey', 'string', true, '', 'Kunci otentikasi API.'),
    makeField('timeout', 'number', false, '5000', 'Batas waktu request dalam milidetik.')
  ])

  let wasOpen = false
  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true
      if (initialFields && initialFields.length > 0) {
        fields = initialFields.map((f) => ({ ...f, id: uid() }))
      } else {
        fields = [
          makeField('apiKey', 'string', true, '', 'Kunci otentikasi API.'),
          makeField('timeout', 'number', false, '5000', 'Batas waktu request dalam milidetik.')
        ]
      }
    } else if (!open && wasOpen) {
      wasOpen = false
    }
  })

  function addField() {
    fields = [...fields, makeField('fieldBaru', 'string', false, '', 'Deskripsi parameter.')]
  }

  function removeField(id: string) {
    if (fields.length <= 1) return
    fields = fields.filter((f) => f.id !== id)
  }

  function handleInsert() {
    const blocks = fields
      .map((f) => {
        const attrs = [`name="${(f.name.trim() || 'field').replaceAll('"', "'")}"`]
        if (f.type.trim()) attrs.push(`type="${f.type.trim().replaceAll('"', "'")}"`)
        if (f.required) attrs.push('required="true"')
        if (f.defaultVal.trim()) {
          attrs.push(`default="${f.defaultVal.trim().replaceAll('"', "'")}"`)
        }
        const desc = f.description.trim()
        return `::field{${attrs.join(' ')}}\n${desc}\n::`
      })
      .join('\n')
    const snippet = isEditing ? `::field-group\n${blocks}\n::` : `\n::field-group\n${blocks}\n::\n`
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
    aria-label="Parameter / Props"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2.5 backdrop-blur-xs sm:p-5"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') onClose()
    }}
  >
    <div
      transition:scale={{ duration: 150, start: 0.96 }}
      class="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-3.5 shadow-2xl sm:h-[84dvh] sm:w-[95vw] sm:p-5"
    >
      <div class="mb-3 flex shrink-0 items-center justify-between sm:mb-4">
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideList class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Parameter / Props' : 'Buat Parameter / Props'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Kelola daftar parameter untuk direktif <code>::field-group</code> — pratinjau langsung di
              kanan
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal parameter"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <!-- 2-Column Generator + Live Preview (matching TableModal style) -->
      <div
        class="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-3 lg:grid-cols-2 lg:grid-rows-none lg:gap-4"
      >
        <!-- Left: Field Editor -->
        <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-bg">
          <div
            class="flex shrink-0 items-center justify-between border-b border-border bg-bg-muted/60 px-3 py-2"
          >
            <span class="text-[11px] font-semibold text-fg-subtle uppercase">
              Editor Parameter ({fields.length})
            </span>
            <button
              type="button"
              onclick={addField}
              class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-bg px-2 py-0.5 text-[11px] font-medium text-fg transition-colors hover:border-accent-strong hover:text-accent-strong"
            >
              <LucidePlus class="size-3" />
              <span>Tambah</span>
            </button>
          </div>

          <UIScrollArea class="min-h-0 flex-1 p-3">
            <div class="space-y-3">
              {#each fields as field, idx (field.id)}
                <div class="rounded-xl border border-border bg-bg-elevated p-3">
                  <div class="mb-2 flex items-center justify-between">
                    <span class="font-mono text-[10px] font-semibold text-fg-subtle uppercase">
                      Parameter #{idx + 1}
                    </span>
                    {#if fields.length > 1}
                      <button
                        type="button"
                        aria-label={`Hapus parameter ${field.name}`}
                        onclick={() => removeField(field.id)}
                        class="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-fg-subtle hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <LucideTrash2 class="size-3" />
                        <span>Hapus</span>
                      </button>
                    {/if}
                  </div>

                  <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      bind:value={field.name}
                      placeholder="Nama (mis. apiKey)"
                      class="h-8 rounded-lg border border-border bg-bg px-2.5 font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
                    />
                    <input
                      type="text"
                      bind:value={field.type}
                      placeholder="Tipe (mis. string)"
                      class="h-8 rounded-lg border border-border bg-bg px-2.5 font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
                    />
                    <input
                      type="text"
                      bind:value={field.defaultVal}
                      placeholder="Default (opsional)"
                      class="h-8 rounded-lg border border-border bg-bg px-2.5 font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
                    />
                  </div>

                  <div class="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      bind:value={field.description}
                      placeholder="Deskripsi parameter..."
                      class="h-8 flex-1 rounded-lg border border-border bg-bg px-2.5 text-xs text-fg focus:border-accent-strong focus:outline-none"
                    />
                    <label
                      class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-fg-muted"
                    >
                      <input
                        type="checkbox"
                        bind:checked={field.required}
                        class="size-3.5 accent-accent-strong"
                      />
                      <span>Required</span>
                    </label>
                  </div>
                </div>
              {/each}
            </div>
          </UIScrollArea>
        </div>

        <!-- Right: Live 1:1 Preview -->
        <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-bg">
          <div
            class="shrink-0 border-b border-border bg-bg-muted/60 px-3 py-2 text-[11px] font-semibold text-fg-subtle uppercase"
          >
            Pratinjau Langsung
          </div>

          <UIScrollArea class="min-h-0 flex-1 p-4">
            <div class="doc-field-group my-0">
              {#each fields as field (field.id)}
                <div class="doc-field">
                  <div class="doc-field-header">
                    <code class="doc-field-name">{field.name.trim() || 'field'}</code>
                    {#if field.type.trim()}
                      <span class="doc-field-type">{field.type.trim()}</span>
                    {/if}
                    {#if field.required}
                      <span class="doc-field-required">required</span>
                    {/if}
                    {#if field.defaultVal.trim()}
                      <span class="doc-field-default">default: {field.defaultVal.trim()}</span>
                    {/if}
                  </div>
                  {#if field.description.trim()}
                    <div class="doc-field-desc">{field.description.trim()}</div>
                  {/if}
                </div>
              {/each}
            </div>
          </UIScrollArea>
        </div>
      </div>

      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan Parameter'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
