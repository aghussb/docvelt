<script lang="ts">
  import { goto } from '$app/navigation'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import type { DocDocument } from '$lib/types/docs'

  let { doc }: { doc: DocDocument } = $props()

  let activeDoc = $state<DocDocument | null>(null)

  $effect(() => {
    activeDoc = doc
  })

  const currentDoc = $derived(activeDoc ?? doc)

  function backToDoc() {
    const target = currentDoc.slug === 'index' ? '/docs/index' : `/docs/${currentDoc.slug}`
    void goto(target)
  }
</script>

<svelte:boundary>
  {#await import('$lib/components/pages/docs/DocEditor.svelte')}
    <div class="flex h-[calc(100vh-4rem)] items-center justify-center gap-2 text-sm text-fg-muted">
      <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
      <span>Memuat CodeMirror Editor...</span>
    </div>
  {:then { default: DocEditor }}
    <DocEditor
      doc={currentDoc}
      onClose={backToDoc}
      onSaved={(updated) => {
        activeDoc = updated
      }}
    />
  {/await}

  {#snippet failed(_error, reset)}
    <div class="mx-auto max-w-lg px-6 py-16 text-center">
      <h2 class="text-lg font-semibold text-fg">Editor mengalami kendala</h2>
      <p class="mt-2 text-sm text-fg-muted">Gagal memuat panel editor. Silakan coba lagi.</p>
      <div class="mt-5 flex justify-center gap-2">
        <UIButton variant="outline" onclick={backToDoc}>Kembali</UIButton>
        <UIButton variant="primary" onclick={reset}>Muat ulang editor</UIButton>
      </div>
    </div>
  {/snippet}
</svelte:boundary>
