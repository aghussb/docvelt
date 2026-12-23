<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { toast } from 'svelte-sonner'
  import { fade, scale } from 'svelte/transition'
  import { apiCreateDoc } from '$lib/api/docs'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { DOC_TEMPLATES } from '$lib/utils/doc-templates'
  import { slugify } from '$lib/utils/slugify'
  import { validateCreateDoc } from '$lib/validations/docs'

  let panelRef = $state<HTMLElement>()
  let title = $state('')
  let slug = $state('')
  let slugTouched = $state(false)
  let description = $state('')
  let order = $state(10)
  let selectedTemplateId = $state('blank')
  let pending = $state(false)
  let errors = $state<Record<string, string>>({})

  onClickOutside(
    () => panelRef,
    () => {
      if (uiStore.createModalOpen && !pending) close()
    }
  )

  function resetForm() {
    title = ''
    slug = ''
    slugTouched = false
    description = ''
    order = 10
    selectedTemplateId = 'blank'
    errors = {}
  }

  function close() {
    resetForm()
    uiStore.closeCreateModal()
  }

  function handleTitleInput(event: Event) {
    const value = (event.currentTarget as HTMLInputElement).value
    title = value
    if (!slugTouched) {
      const base = slugify(value)
      const activeCol = (page.data.activeCollection ?? '') as string
      slug = activeCol && base ? `${activeCol}/${base}` : base
    }
    if (errors.title) errors = { ...errors, title: '' }
  }

  function handleSlugInput(event: Event) {
    slugTouched = true
    slug = (event.currentTarget as HTMLInputElement).value.toLowerCase().trim()
    if (errors.slug) errors = { ...errors, slug: '' }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (pending) return

    const template = DOC_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? DOC_TEMPLATES[0]
    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      description: description.trim() || undefined,
      order: Number(order),
      content: template.buildContent(title.trim())
    }

    const validation = validateCreateDoc(payload)
    if (!validation.valid) {
      errors = validation.errors
      return
    }

    pending = true
    errors = {}

    try {
      const res = await apiCreateDoc(payload)
      if (!res.success) {
        const resData = res.data as { errors?: Record<string, string> } | undefined
        errors = resData?.errors ?? { form: res.message }
        toast.error(res.message)
        return
      }

      toast.success(`Halaman "${payload.title}" berhasil dibuat`)
      const targetSlug = payload.slug
      close()
      await invalidateAll()
      await goto(`/docs/${targetSlug}`)
    } catch {
      toast.error('Terjadi kesalahan saat membuat halaman')
    } finally {
      pending = false
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (uiStore.createModalOpen && e.key === 'Escape' && !pending) close()
  }}
/>

{#if uiStore.createModalOpen}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label="Buat halaman dokumentasi baru"
      class="w-full max-w-md rounded-2xl border border-border bg-bg-elevated p-6 shadow-2xl"
    >
      <div class="mb-5 flex items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold text-fg">Halaman Baru</h2>
          <p class="text-xs text-fg-muted">File `.md` akan dibuat otomatis di folder `content/`.</p>
        </div>
        <UIButton variant="ghost" size="icon" ariaLabel="Tutup modal" onclick={close}>
          <LucideX class="size-4" />
        </UIButton>
      </div>

      <form onsubmit={handleSubmit} class="space-y-4">
        <div>
          <label for="new-doc-title" class="mb-1.5 block text-xs font-medium text-fg">Judul</label>
          <input
            id="new-doc-title"
            type="text"
            value={title}
            oninput={handleTitleInput}
            placeholder="Mis. Konfigurasi Tailwind"
            class="h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-fg transition-colors placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none motion-reduce:transition-none"
          />
          {#if errors.title}
            <p class="mt-1 text-xs text-red-500">{errors.title}</p>
          {/if}
        </div>

        <div>
          <label for="new-doc-slug" class="mb-1.5 block text-xs font-medium text-fg">
            Slug / Path
          </label>
          <input
            id="new-doc-slug"
            type="text"
            value={slug}
            oninput={handleSlugInput}
            placeholder="Mis. guide/tailwind"
            class="h-10 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg transition-colors placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none motion-reduce:transition-none"
          />
          <p class="mt-1 text-[11px] text-fg-subtle">
            Disimpan sebagai <code>content/{slug || 'nama-halaman'}.md</code>
          </p>
          {#if errors.slug}
            <p class="mt-1 text-xs text-red-500">{errors.slug}</p>
          {/if}
        </div>

        <div>
          <label for="new-doc-desc" class="mb-1.5 block text-xs font-medium text-fg">
            Deskripsi <span class="text-fg-subtle">(opsional)</span>
          </label>
          <input
            id="new-doc-desc"
            type="text"
            bind:value={description}
            placeholder="Ringkasan singkat untuk SEO & preview"
            class="h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-fg transition-colors placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none motion-reduce:transition-none"
          />
          {#if errors.description}
            <p class="mt-1 text-xs text-red-500">{errors.description}</p>
          {/if}
        </div>

        <div>
          <span class="mb-1.5 block text-xs font-medium text-fg">Template</span>
          <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {#each DOC_TEMPLATES as tpl (tpl.id)}
              <button
                type="button"
                onclick={() => (selectedTemplateId = tpl.id)}
                class={selectedTemplateId === tpl.id
                  ? 'cursor-pointer rounded-lg border border-accent-strong bg-accent-soft px-2.5 py-2 text-left transition-colors motion-reduce:transition-none'
                  : 'cursor-pointer rounded-lg border border-border bg-bg px-2.5 py-2 text-left transition-colors hover:border-border-strong hover:bg-bg-muted/60 motion-reduce:transition-none'}
              >
                <span class="block truncate text-xs font-semibold text-fg">{tpl.label}</span>
                <span class="block truncate text-[10px] text-fg-subtle">{tpl.description}</span>
              </button>
            {/each}
          </div>
        </div>

        <div>
          <label for="new-doc-order" class="mb-1.5 block text-xs font-medium text-fg">
            Urutan Sidebar
          </label>
          <input
            id="new-doc-order"
            type="number"
            min="0"
            max="9999"
            bind:value={order}
            class="h-10 w-28 rounded-lg border border-border bg-bg px-3 text-sm text-fg transition-colors focus:border-accent-strong focus:outline-none motion-reduce:transition-none"
          />
          {#if errors.order}
            <p class="mt-1 text-xs text-red-500">{errors.order}</p>
          {/if}
        </div>

        {#if errors.form}
          <p class="text-xs text-red-500">{errors.form}</p>
        {/if}

        <div class="flex items-center justify-end gap-2 pt-2">
          <UIButton variant="outline" size="md" disabled={pending} onclick={close}>Batal</UIButton>
          <UIButton variant="primary" size="md" type="submit" disabled={pending}>
            {#if pending}
              <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
              <span>Membuat...</span>
            {:else}
              <span>Buat Halaman</span>
            {/if}
          </UIButton>
        </div>
      </form>
    </div>
  </div>
{/if}
