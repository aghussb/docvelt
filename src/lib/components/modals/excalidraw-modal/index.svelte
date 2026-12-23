<script lang="ts">
  import { invalidateAll } from '$app/navigation'
  import { toast } from 'svelte-sonner'
  import { fade } from 'svelte/transition'
  import { apiUpdateDoc } from '$lib/api/docs'
  import LucideCopy from '$lib/components/icons/lucide/LucideCopy.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucidePenTool from '$lib/components/icons/lucide/LucidePenTool.svelte'
  import LucideSave from '$lib/components/icons/lucide/LucideSave.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { replaceExcalidrawBlock } from '$lib/utils/excalidraw-render'

  const payload = $derived(uiStore.excalidrawModal)

  let hostEl = $state<HTMLElement | null>(null)
  let loading = $state(false)
  let saving = $state(false)
  let latestElements: unknown[] = []
  let latestViewBg = '#ffffff'

  $effect(() => {
    const current = payload
    const host = hostEl
    const isDark = themeStore.mode === 'dark'
    if (!current || !host) return

    let cancelled = false
    let unmountFn: (() => void) | null = null
    loading = true

    let initialElements: unknown[] = []
    let initialBg = isDark ? '#121212' : '#ffffff'
    try {
      const parsed = JSON.parse(current.source || '{}') as {
        elements?: unknown[]
        appState?: { viewBackgroundColor?: string }
      }
      if (Array.isArray(parsed.elements)) initialElements = parsed.elements
      if (typeof parsed.appState?.viewBackgroundColor === 'string') {
        initialBg = parsed.appState.viewBackgroundColor
      }
    } catch {
      initialElements = []
    }

    latestElements = initialElements
    latestViewBg = initialBg

    Promise.all([
      import('react'),
      import('react-dom/client'),
      import('@excalidraw/excalidraw'),
      import('@excalidraw/excalidraw/index.css')
    ])
      .then(([React, ReactDOMClient, ExcalidrawPkg]) => {
        if (cancelled || !host) return

        const Excalidraw = ExcalidrawPkg.Excalidraw
        const root = ReactDOMClient.createRoot(host)

        root.render(
          React.createElement(Excalidraw as never, {
            theme: isDark ? 'dark' : 'light',
            initialData: {
              elements: initialElements,
              appState: {
                viewBackgroundColor: initialBg
              }
            },
            onChange: (
              elements: readonly unknown[],
              appState: { viewBackgroundColor?: string }
            ) => {
              latestElements = elements.filter((el) => !(el as { isDeleted?: boolean })?.isDeleted)
              if (appState?.viewBackgroundColor) {
                latestViewBg = appState.viewBackgroundColor
              }
            }
          })
        )

        unmountFn = () => {
          root.unmount()
        }
      })
      .catch(() => {
        if (!cancelled) toast.error('Gagal memuat whiteboard Excalidraw')
      })
      .finally(() => {
        if (!cancelled) loading = false
      })

    return () => {
      cancelled = true
      unmountFn?.()
    }
  })

  function buildSerializedJson(): string {
    return JSON.stringify(
      {
        type: 'excalidraw',
        version: 2,
        elements: latestElements,
        appState: {
          viewBackgroundColor: latestViewBg
        }
      },
      null,
      2
    )
  }

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(buildSerializedJson())
      toast.success('JSON Excalidraw disalin ke clipboard')
    } catch {
      toast.error('Gagal menyalin JSON Excalidraw')
    }
  }

  async function saveToDocument() {
    if (!payload || saving) return
    const nextJson = buildSerializedJson()

    // If opened inside editor (has onSave callback), sync directly to editor draft
    if (payload.onSave) {
      payload.onSave(nextJson)
      toast.success('Perubahan whiteboard diterapkan ke draf editor')
      uiStore.closeExcalidraw()
      return
    }

    // If opened from reading mode (/docs/...), save straight back to content/*.md
    if (payload.slug && payload.rawDoc) {
      saving = true
      try {
        const updatedRaw = replaceExcalidrawBlock(payload.rawDoc, payload.blockIndex, nextJson)
        const res = await apiUpdateDoc(payload.slug, updatedRaw)
        if (!res.success) {
          toast.error(res.message || 'Gagal menyimpan Excalidraw')
          return
        }
        toast.success('Whiteboard Excalidraw berhasil disimpan ke Markdown')
        uiStore.closeExcalidraw()
        await invalidateAll()
      } catch {
        toast.error('Terjadi kesalahan saat menyimpan whiteboard')
      } finally {
        saving = false
      }
      return
    }

    await copyJson()
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape' && !saving) uiStore.closeExcalidraw()
  }}
/>

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    role="dialog"
    aria-modal="true"
    aria-label="Canvas Whiteboard Excalidraw"
    class="fixed inset-0 z-50 flex flex-col bg-bg"
  >
    <!-- Header Bar -->
    <div
      class="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-bg-elevated px-4 py-2.5"
    >
      <div class="flex min-w-0 items-center gap-2.5">
        <div
          class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
        >
          <LucidePenTool class="size-4" />
        </div>
        <div class="min-w-0">
          <div class="truncate text-sm font-semibold text-fg">{payload.title}</div>
          <p class="text-[11px] text-fg-subtle">
            Gambar bebas &amp; diagram tangan • Perubahan disimpan langsung ke blok
            <code>```excalidraw</code>
          </p>
        </div>
      </div>

      <div class="hidden items-center gap-2 sm:flex">
        <UIButton variant="outline" size="sm" onclick={() => void copyJson()}>
          <LucideCopy class="size-3.5" />
          <span class="hidden sm:inline">Salin JSON</span>
        </UIButton>

        <UIButton
          variant="primary"
          size="sm"
          disabled={saving || loading}
          onclick={() => void saveToDocument()}
        >
          {#if saving}
            <LucideLoaderCircle class="size-3.5 motion-safe:animate-spin" />
            <span>Menyimpan...</span>
          {:else}
            <LucideSave class="size-3.5" />
            <span>Simpan ke MD</span>
          {/if}
        </UIButton>

        <UIButton
          variant="outline"
          size="icon"
          ariaLabel="Tutup Excalidraw"
          disabled={saving}
          onclick={() => uiStore.closeExcalidraw()}
        >
          <LucideX class="size-4" />
        </UIButton>
      </div>
    </div>

    <!-- Full-size Excalidraw Canvas -->
    <div class="relative min-h-0 flex-1">
      {#if loading}
        <div
          class="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-bg text-sm text-fg-muted"
        >
          <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
          <span>Memuat Excalidraw Whiteboard...</span>
        </div>
      {/if}
      <div bind:this={hostEl} class="h-full w-full"></div>
    </div>

    <!-- Mobile Bottom Action Bar (keeps Excalidraw's own bottom bar unobstructed above it) -->
    <div
      role="toolbar"
      aria-label="Kontrol Excalidraw mobile"
      class="flex w-full shrink-0 items-center gap-2 border-t border-border bg-bg-elevated/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden"
    >
      <UIButton
        variant="outline"
        size="icon"
        class="size-9 shrink-0"
        ariaLabel="Salin JSON Excalidraw"
        onclick={() => void copyJson()}
      >
        <LucideCopy class="size-4" />
      </UIButton>

      <UIButton
        variant="primary"
        size="sm"
        class="h-9 flex-1 text-xs"
        disabled={saving || loading}
        onclick={() => void saveToDocument()}
      >
        {#if saving}
          <LucideLoaderCircle class="size-3.5 motion-safe:animate-spin" />
          <span>Menyimpan...</span>
        {:else}
          <LucideSave class="size-3.5" />
          <span>Simpan ke MD</span>
        {/if}
      </UIButton>

      <UIButton
        variant="outline"
        size="icon"
        class="size-9 shrink-0"
        ariaLabel="Tutup Excalidraw"
        disabled={saving}
        onclick={() => uiStore.closeExcalidraw()}
      >
        <LucideX class="size-4" />
      </UIButton>
    </div>
  </div>
{/if}
