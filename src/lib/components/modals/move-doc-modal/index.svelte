<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { toast } from 'svelte-sonner'
  import { fade, scale } from 'svelte/transition'
  import { apiMoveDoc } from '$lib/api/docs'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'

  let panelRef = $state<HTMLElement>()
  let newSlug = $state('')
  let order = $state(10)
  let pending = $state(false)
  let errorMsg = $state('')

  const target = $derived(uiStore.moveDocModal)

  $effect(() => {
    if (target) {
      newSlug = target.slug
      order = typeof target.order === 'number' && target.order < 999 ? target.order : 10
      errorMsg = ''
    }
  })

  onClickOutside(
    () => panelRef,
    () => {
      if (target && !pending) uiStore.closeMoveDoc()
    }
  )

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!target || pending) return

    const trimmedSlug = newSlug.trim().toLowerCase()
    if (!trimmedSlug || trimmedSlug.includes('..')) {
      errorMsg = 'Path tujuan tidak valid (gunakan huruf kecil, angka, -, atau /).'
      return
    }

    pending = true
    errorMsg = ''
    try {
      const res = await apiMoveDoc({
        oldSlug: target.slug,
        newSlug: trimmedSlug,
        order: Number(order)
      })
      if (!res.success) {
        errorMsg = res.message || 'Gagal memindahkan dokumen'
        return
      }

      toast.success(`Dokumen "${target.title}" diperbarui`)
      const wasActive = page.url.pathname === `/docs/${target.slug}`
      const movedTo = trimmedSlug
      uiStore.closeMoveDoc()
      await invalidateAll()
      if (wasActive && movedTo !== target.slug) {
        await goto(`/docs/${movedTo}`)
      }
    } catch {
      errorMsg = 'Terjadi kesalahan saat memindahkan dokumen'
    } finally {
      pending = false
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (target && e.key === 'Escape' && !pending) uiStore.closeMoveDoc()
  }}
/>

{#if target}
  <div
    transition:fade={{ duration: 140 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 140, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label="Pindah atau urutkan dokumen"
      class="w-full max-w-md rounded-2xl border border-border bg-bg-elevated p-5 shadow-2xl"
    >
      <div class="mb-4 flex items-start justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <div
            class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideFolder class="size-4" />
          </div>
          <div>
            <h2 class="text-sm font-semibold text-fg">Pindah / Urutkan Halaman</h2>
            <p class="text-[11px] text-fg-subtle">{target.title}</p>
          </div>
        </div>
        <UIButton
          variant="ghost"
          size="icon"
          ariaLabel="Tutup modal"
          disabled={pending}
          onclick={() => uiStore.closeMoveDoc()}
        >
          <LucideX class="size-4" />
        </UIButton>
      </div>

      <form onsubmit={handleSubmit} class="space-y-4">
        <div>
          <label for="move-doc-slug" class="mb-1.5 block text-xs font-medium text-fg">
            Path / Folder Baru
          </label>
          <input
            id="move-doc-slug"
            type="text"
            bind:value={newSlug}
            placeholder="Mis. docvelt/guide/halaman"
            class="h-10 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
          />
          <p class="mt-1 text-[11px] text-fg-subtle">
            File akan dipindahkan ke <code>content/{newSlug || 'path'}.md</code>
          </p>
        </div>

        <div>
          <label for="move-doc-order" class="mb-1.5 block text-xs font-medium text-fg">
            Urutan Sidebar (<code>order</code>)
          </label>
          <input
            id="move-doc-order"
            type="number"
            min="0"
            max="9999"
            bind:value={order}
            class="h-10 w-28 rounded-lg border border-border bg-bg px-3 text-sm text-fg focus:border-accent-strong focus:outline-none"
          />
        </div>

        {#if errorMsg}
          <p class="text-xs text-red-500">{errorMsg}</p>
        {/if}

        <div class="flex items-center justify-end gap-2 pt-1">
          <UIButton
            variant="outline"
            size="md"
            disabled={pending}
            onclick={() => uiStore.closeMoveDoc()}
          >
            Batal
          </UIButton>
          <UIButton variant="primary" size="md" type="submit" disabled={pending}>
            {#if pending}
              <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
              <span>Menyimpan...</span>
            {:else}
              <span>Simpan Perubahan</span>
            {/if}
          </UIButton>
        </div>
      </form>
    </div>
  </div>
{/if}
