<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { onClickOutside } from 'runed'
  import { toast } from 'svelte-sonner'
  import { fade, scale } from 'svelte/transition'
  import { apiDeleteDoc } from '$lib/api/docs'
  import LucideAlertTriangle from '$lib/components/icons/lucide/LucideAlertTriangle.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'

  let panelRef = $state<HTMLElement>()
  let pending = $state(false)

  const target = $derived(uiStore.deleteTarget)

  onClickOutside(
    () => panelRef,
    () => {
      if (target && !pending) uiStore.closeDelete()
    }
  )

  async function confirmDelete() {
    if (!target || pending) return
    pending = true
    const currentSlug = target.slug
    const currentTitle = target.title

    try {
      const res = await apiDeleteDoc(currentSlug)
      if (!res.success) {
        toast.error(res.message)
        return
      }

      toast.success(`Halaman "${currentTitle}" berhasil dihapus`)
      uiStore.closeDelete()

      const isCurrentPage = page.url.pathname === `/docs/${currentSlug}`
      await invalidateAll()
      if (isCurrentPage) {
        await goto('/docs')
      }
    } catch {
      toast.error('Terjadi kesalahan saat menghapus halaman')
    } finally {
      pending = false
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (target && e.key === 'Escape' && !pending) uiStore.closeDelete()
  }}
/>

{#if target}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label="Konfirmasi hapus halaman"
      class="w-full max-w-sm rounded-2xl border border-border bg-bg-elevated p-6 shadow-2xl"
    >
      <div class="mb-4 flex items-start gap-3">
        <div
          class="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500"
        >
          <LucideAlertTriangle class="size-5" />
        </div>
        <div>
          <h2 class="text-base font-semibold text-fg">Hapus Halaman?</h2>
          <p class="mt-1 text-sm text-fg-muted">
            File <strong>{target.title}</strong> (<code>content/{target.slug}.md</code>) akan
            dihapus permanen.
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 pt-2">
        <UIButton
          variant="outline"
          size="md"
          disabled={pending}
          onclick={() => uiStore.closeDelete()}
        >
          Batal
        </UIButton>
        <UIButton variant="danger" size="md" disabled={pending} onclick={confirmDelete}>
          {#if pending}
            <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
            <span>Menghapus...</span>
          {:else}
            <span>Hapus</span>
          {/if}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
