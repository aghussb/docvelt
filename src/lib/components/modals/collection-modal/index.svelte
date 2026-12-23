<script lang="ts">
  import { invalidateAll } from '$app/navigation'
  import { onClickOutside } from 'runed'
  import { toast } from 'svelte-sonner'
  import { fade, scale } from 'svelte/transition'
  import { apiCreateCollection, apiDeleteCollection, apiRenameCollection } from '$lib/api/docs'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { slugify } from '$lib/utils/slugify'
  import { validateCreateCollection, validateRenameCollection } from '$lib/validations/docs'

  const payload = $derived(uiStore.collectionModal)

  let panelRef = $state<HTMLElement>()
  let title = $state('')
  let folderId = $state('')
  let idTouched = $state(false)
  let description = $state('')
  let pending = $state(false)
  let confirmingDelete = $state(false)
  let errors = $state<Record<string, string>>({})

  onClickOutside(
    () => panelRef,
    () => {
      if (payload && !pending) close()
    }
  )

  $effect(() => {
    const current = payload
    if (!current) return
    confirmingDelete = false
    errors = {}
    if (current.mode === 'edit' && current.collection) {
      title = current.collection.title
      folderId = current.collection.id
      description = current.collection.description
      idTouched = true
    } else {
      title = ''
      folderId = ''
      description = ''
      idTouched = false
    }
  })

  function close() {
    uiStore.closeCollectionModal()
    confirmingDelete = false
    errors = {}
  }

  function handleTitleInput(event: Event) {
    const val = (event.currentTarget as HTMLInputElement).value
    title = val
    if (!idTouched) {
      folderId = slugify(val)
    }
    if (errors.title) errors = { ...errors, title: '' }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!payload || pending) return

    pending = true
    errors = {}

    try {
      if (payload.mode === 'create') {
        const input = {
          id: folderId.trim(),
          title: title.trim(),
          description: description.trim() || undefined
        }
        const check = validateCreateCollection(input)
        if (!check.valid) {
          errors = check.errors
          return
        }
        const res = await apiCreateCollection(input)
        if (!res.success) {
          const data = res.data as { errors?: Record<string, string> } | undefined
          errors = data?.errors ?? { form: res.message }
          toast.error(res.message)
          return
        }
        toast.success(`Koleksi "${input.title}" berhasil dibuat`)
      } else if (payload.collection) {
        const input = {
          newId: folderId.trim(),
          title: title.trim(),
          description: description.trim() || undefined
        }
        const check = validateRenameCollection(input)
        if (!check.valid) {
          errors = check.errors
          return
        }
        const res = await apiRenameCollection(payload.collection.id, input)
        if (!res.success) {
          const data = res.data as { errors?: Record<string, string> } | undefined
          errors = data?.errors ?? { form: res.message }
          toast.error(res.message)
          return
        }
        toast.success(`Koleksi "${input.title}" berhasil diperbarui`)
      }

      close()
      await invalidateAll()
    } catch {
      toast.error('Terjadi kesalahan saat menyimpan koleksi')
    } finally {
      pending = false
    }
  }

  async function handleDelete() {
    if (!payload?.collection || pending) return
    pending = true
    const target = payload.collection
    try {
      const res = await apiDeleteCollection(target.id)
      if (!res.success) {
        toast.error(res.message)
        return
      }
      toast.success(`Koleksi "${target.title}" berhasil dihapus`)
      close()
      await invalidateAll()
    } catch {
      toast.error('Gagal menghapus koleksi')
    } finally {
      pending = false
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape' && !pending) close()
  }}
/>

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label={payload.mode === 'create' ? 'Buat koleksi baru' : 'Kelola koleksi'}
      class="w-full max-w-md rounded-2xl border border-border bg-bg-elevated p-6 shadow-2xl"
    >
      <div class="mb-5 flex items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold text-fg">
            {payload.mode === 'create' ? 'Koleksi Baru' : 'Edit Koleksi'}
          </h2>
          <p class="text-xs text-fg-muted">Subfolder di dalam <code>content/</code>.</p>
        </div>
        <UIButton variant="ghost" size="icon" ariaLabel="Tutup modal" onclick={close}>
          <LucideX class="size-4" />
        </UIButton>
      </div>

      {#if confirmingDelete && payload.collection}
        <div class="space-y-4">
          <p class="text-sm text-fg-muted">
            Yakin ingin menghapus seluruh koleksi <strong>{payload.collection.title}</strong>
            (<code>content/{payload.collection.id}/</code>)? Tindakan ini permanen.
          </p>
          <div class="flex items-center justify-end gap-2">
            <UIButton
              variant="outline"
              size="md"
              disabled={pending}
              onclick={() => (confirmingDelete = false)}
            >
              Batal
            </UIButton>
            <UIButton variant="danger" size="md" disabled={pending} onclick={handleDelete}>
              {#if pending}
                <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
                <span>Menghapus...</span>
              {:else}
                <span>Ya, Hapus</span>
              {/if}
            </UIButton>
          </div>
        </div>
      {:else}
        <form onsubmit={handleSubmit} class="space-y-4">
          <div>
            <label for="col-title" class="mb-1.5 block text-xs font-medium text-fg">
              Judul Koleksi
            </label>
            <input
              id="col-title"
              type="text"
              value={title}
              oninput={handleTitleInput}
              placeholder="Mis. Dokumentasi API"
              class="h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
            />
            {#if errors.title}
              <p class="mt-1 text-xs text-red-500">{errors.title}</p>
            {/if}
          </div>

          <div>
            <label for="col-id" class="mb-1.5 block text-xs font-medium text-fg">
              Nama Folder (ID)
            </label>
            <input
              id="col-id"
              type="text"
              value={folderId}
              oninput={(e) => {
                idTouched = true
                folderId = (e.currentTarget as HTMLInputElement).value.toLowerCase().trim()
                if (errors.id || errors.newId) errors = { ...errors, id: '', newId: '' }
              }}
              placeholder="Mis. api-docs"
              class="h-10 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
            />
            <p class="mt-1 text-[11px] text-fg-subtle">
              Path: <code>content/{folderId || 'nama-folder'}/</code>
            </p>
            {#if errors.id || errors.newId}
              <p class="mt-1 text-xs text-red-500">{errors.id || errors.newId}</p>
            {/if}
          </div>

          <div>
            <label for="col-desc" class="mb-1.5 block text-xs font-medium text-fg">
              Deskripsi <span class="text-fg-subtle">(opsional)</span>
            </label>
            <input
              id="col-desc"
              type="text"
              bind:value={description}
              placeholder="Ringkasan singkat koleksi"
              class="h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
            />
            {#if errors.description}
              <p class="mt-1 text-xs text-red-500">{errors.description}</p>
            {/if}
          </div>

          <div class="flex items-center justify-between gap-2 pt-2">
            {#if payload.mode === 'edit'}
              <UIButton
                variant="ghost"
                size="sm"
                class="text-red-500 hover:bg-red-500/10 hover:text-red-600"
                disabled={pending}
                onclick={() => (confirmingDelete = true)}
              >
                <LucideTrash2 class="size-3.5" />
                <span>Hapus</span>
              </UIButton>
            {:else}
              <div></div>
            {/if}

            <div class="flex items-center gap-2">
              <UIButton variant="outline" size="md" disabled={pending} onclick={close}>
                Batal
              </UIButton>
              <UIButton variant="primary" size="md" type="submit" disabled={pending}>
                {#if pending}
                  <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
                  <span>Menyimpan...</span>
                {:else}
                  <span>{payload.mode === 'create' ? 'Buat Koleksi' : 'Simpan'}</span>
                {/if}
              </UIButton>
            </div>
          </div>
        </form>
      {/if}
    </div>
  </div>
{/if}
