<script lang="ts">
  import { fade } from 'svelte/transition'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideArrowRight from '$lib/components/icons/lucide/LucideArrowRight.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { attachTableDragScroll } from '$lib/utils/drag-scroll'
  import { renderMarkdown } from '$lib/utils/markdown'
  import { renderMermaidDiagrams } from '$lib/utils/mermaid-render'

  const payload = $derived(uiStore.presentation)
  let currentIndex = $state(0)
  let slideArticleEl = $state<HTMLElement | null>(null)
  let scrollAreaHostEl = $state<HTMLElement | null>(null)
  let lastPayloadTitle = ''

  const slides = $derived.by(() => {
    if (!payload) return []
    const chunks = payload.body
      .replace(/\r\n/g, '\n')
      .split(/\n---\s*\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
    if (chunks.length === 0) {
      return [`# ${payload.title}`]
    }
    return chunks
  })

  const totalSlides = $derived(slides.length)
  const currentHtml = $derived(
    slides[currentIndex]
      ? renderMarkdown(slides[currentIndex], { currentFilePath: payload?.filePath }).html
      : ''
  )
  const progressPct = $derived(totalSlides > 0 ? ((currentIndex + 1) / totalSlides) * 100 : 0)

  $effect(() => {
    if (!payload) {
      lastPayloadTitle = ''
      return
    }
    const key = `${payload.filePath ?? ''}:${payload.title}`
    if (key !== lastPayloadTitle) {
      lastPayloadTitle = key
      currentIndex = 0
    }
  })

  function scrollSlideTop() {
    const wrapper = scrollAreaHostEl?.querySelector<HTMLElement>('.simplebar-content-wrapper')
    if (wrapper) wrapper.scrollTop = 0
  }

  $effect(() => {
    const container = slideArticleEl
    const _html = currentHtml
    const isDark = themeStore.mode === 'dark'
    if (!container) return
    void renderMermaidDiagrams(container, isDark)
    return attachTableDragScroll(container)
  })

  function nextSlide() {
    if (currentIndex < totalSlides - 1) {
      currentIndex += 1
      scrollSlideTop()
    }
  }

  function prevSlide() {
    if (currentIndex > 0) {
      currentIndex -= 1
      scrollSlideTop()
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!payload) return
    if (event.key === 'Escape') {
      uiStore.closePresentation()
    } else if (event.key === 'ArrowRight' || event.key === ' ') {
      event.preventDefault()
      nextSlide()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      prevSlide()
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    role="dialog"
    aria-modal="true"
    aria-label={`Presentasi: ${payload.title}`}
    class="fixed inset-0 z-50 flex flex-col overflow-hidden bg-bg text-fg"
  >
    <!-- Progress bar -->
    <div class="h-1 w-full bg-bg-muted">
      <div
        class="h-full bg-accent-strong transition-[width] duration-300 ease-out motion-reduce:transition-none"
        style={`width: ${progressPct}%`}
      ></div>
    </div>

    <!-- Top bar -->
    <div
      class="flex shrink-0 items-center justify-between gap-2.5 border-b border-border px-4 py-2.5 sm:px-6 sm:py-3"
    >
      <div class="flex min-w-0 items-center gap-2.5">
        <span
          class="shrink-0 rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold whitespace-nowrap text-accent-strong"
        >
          <span class="hidden sm:mr-1.5 sm:inline">SLIDE</span>{currentIndex + 1} / {totalSlides}
        </span>
        <span class="truncate text-xs font-medium text-fg-muted sm:text-sm">{payload.title}</span>
      </div>

      <UIButton
        variant="ghost"
        size="sm"
        class="shrink-0 px-2 sm:px-3"
        onclick={() => uiStore.closePresentation()}
        ariaLabel="Tutup presentasi"
      >
        <LucideX class="size-4" />
        <span class="hidden sm:inline">Tutup (Esc)</span>
      </UIButton>
    </div>

    <!-- Slide content -->
    <div bind:this={scrollAreaHostEl} class="relative z-10 min-h-0 min-w-0 flex-1 overflow-hidden">
      <UIScrollArea class="h-full w-full">
        <div
          class="mx-auto flex min-h-full w-full min-w-0 max-w-4xl flex-col overflow-x-hidden px-4 py-6 sm:px-8 sm:py-12"
        >
          {#key currentIndex}
            <article
              bind:this={slideArticleEl}
              in:fade={{ duration: 180 }}
              class="doc-prose my-auto w-full min-w-0 max-w-full overflow-x-hidden rounded-2xl border border-border/60 bg-bg-elevated/40 p-5 text-base leading-relaxed sm:border-transparent sm:bg-transparent sm:p-0 sm:text-lg"
            >
              {@html currentHtml}
            </article>
          {/key}
        </div>
      </UIScrollArea>
    </div>

    <!-- Bottom navigation bar -->
    <div
      class="relative z-20 flex shrink-0 items-center justify-between border-t border-border bg-bg px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6"
    >
      <p class="hidden text-xs text-fg-subtle sm:block">
        Gunakan <kbd class="rounded border border-border bg-bg px-1.5 py-0.5 font-mono">←</kbd>
        <kbd class="rounded border border-border bg-bg px-1.5 py-0.5 font-mono">→</kbd> atau
        <kbd class="rounded border border-border bg-bg px-1.5 py-0.5 font-mono">Spasi</kbd> untuk berpindah
        slide
      </p>

      <div class="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:items-center sm:gap-2">
        <UIButton
          variant="outline"
          size="sm"
          class="justify-center"
          disabled={currentIndex === 0}
          onclick={prevSlide}
        >
          <LucideArrowLeft class="size-4" />
          <span>Sebelumnya</span>
        </UIButton>
        <UIButton
          variant="primary"
          size="sm"
          class="justify-center"
          disabled={currentIndex >= totalSlides - 1}
          onclick={nextSlide}
        >
          <span>Berikutnya</span>
          <LucideArrowRight class="size-4" />
        </UIButton>
      </div>
    </div>
  </div>
{/if}
