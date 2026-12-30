<script lang="ts">
  import { toast } from 'svelte-sonner'
  import { fade, scale } from 'svelte/transition'
  import LucideArrowRight from '$lib/components/icons/lucide/LucideArrowRight.svelte'
  import LucideDownload from '$lib/components/icons/lucide/LucideDownload.svelte'
  import LucideRotateCcw from '$lib/components/icons/lucide/LucideRotateCcw.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import LucideZoomIn from '$lib/components/icons/lucide/LucideZoomIn.svelte'
  import LucideZoomOut from '$lib/components/icons/lucide/LucideZoomOut.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { cn } from '$lib/utils/cn'

  const item = $derived(uiStore.lightbox)

  let zoom = $state(1)
  let panX = $state(0)
  let panY = $state(0)
  let dragging = $state(false)
  let dragStartX = 0
  let dragStartY = 0
  let startPanX = 0
  let startPanY = 0
  let mermaidHostEl = $state<HTMLElement | null>(null)
  let renderedSvgMarkup = $state('')
  let baseSvgWidth = $state(0)
  let baseSvgHeight = $state(0)
  let videoError = $state<string | null>(null)
  let lightboxMermaidCounter = 0

  const isVectorDiagram = $derived(item?.type === 'mermaid' || item?.type === 'excalidraw')
  const isVideoMedia = $derived(item?.type === 'video' || item?.type === 'youtube')

  $effect(() => {
    const _current = item
    zoom = 1
    panX = 0
    panY = 0
    dragging = false
    videoError = null
  })

  function attachVideoAutoplay(el: HTMLVideoElement) {
    el.load()
    const attempt = el.play()
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => {
        // Browser blocked unmuted autoplay — leave video paused with controls visible
      })
    }
  }

  function fitRenderedSvg(host: HTMLElement) {
    const svgEl = host.querySelector('svg')
    if (!svgEl) return
    const vb = svgEl.getAttribute('viewBox')
    let w = 0
    let h = 0
    if (vb) {
      const parts = vb.split(/[\s,]+/).map(Number)
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        w = parts[2]
        h = parts[3]
      }
    }
    if (!w || !h) {
      const rect = svgEl.getBoundingClientRect()
      w = rect.width || 800
      h = rect.height || 600
    }
    const maxW = window.innerWidth * 0.85
    const maxH = window.innerHeight * 0.78
    const fit = Math.min(1, maxW / w, maxH / h)
    baseSvgWidth = w * fit
    baseSvgHeight = h * fit
    svgEl.style.maxWidth = 'none'
    svgEl.style.maxHeight = 'none'
    svgEl.style.width = `${baseSvgWidth}px`
    svgEl.style.height = `${baseSvgHeight}px`
  }

  // Render Mermaid or Excalidraw directly with crisp vector zoom (no card box, no blur)
  $effect(() => {
    const current = item
    const host = mermaidHostEl
    const isDark = themeStore.mode === 'dark'
    if (!current || (current.type !== 'mermaid' && current.type !== 'excalidraw') || !host) {
      renderedSvgMarkup = ''
      return
    }

    let cancelled = false
    host.textContent = 'Memuat diagram...'

    if (current.type === 'mermaid') {
      import('mermaid').then(async ({ default: mermaid }) => {
        if (cancelled) return
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: isDark ? 'dark' : 'default',
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
        })

        try {
          const id = `docvelt-lightbox-mermaid-${++lightboxMermaidCounter}`
          const { svg } = await mermaid.render(id, current.source)
          if (cancelled || !host) return
          host.innerHTML = svg
          renderedSvgMarkup = svg
          fitRenderedSvg(host)
        } catch (err) {
          if (cancelled || !host) return
          host.textContent = err instanceof Error ? err.message : 'Gagal merender diagram Mermaid'
        }
      })
    } else {
      import('@excalidraw/excalidraw').then(async ({ exportToSvg }) => {
        if (cancelled) return
        try {
          const parsed = JSON.parse(current.source || '{}') as {
            elements?: unknown[]
            appState?: Record<string, unknown>
            files?: Record<string, unknown>
          }
          const svgEl = await exportToSvg({
            elements: (Array.isArray(parsed.elements) ? parsed.elements : []) as never,
            appState: {
              ...(parsed.appState ?? {}),
              exportWithDarkMode: isDark,
              exportBackground: false,
              viewBackgroundColor: isDark ? '#111113' : '#f8fafc'
            },
            files: (parsed.files ?? null) as never,
            exportPadding: 20
          })
          if (cancelled || !host) return
          host.innerHTML = ''
          host.appendChild(svgEl)
          renderedSvgMarkup = svgEl.outerHTML
          fitRenderedSvg(host)
        } catch (err) {
          if (cancelled || !host) return
          host.textContent =
            err instanceof Error ? err.message : 'Gagal merender preview Excalidraw'
        }
      })
    }

    return () => {
      cancelled = true
    }
  })

  // Apply true vector width/height scaling on Mermaid SVG so zooming is razor-sharp (never blurry)
  $effect(() => {
    const z = zoom
    const host = mermaidHostEl
    const w = baseSvgWidth
    const h = baseSvgHeight
    if (!host || !w || !h) return
    const svgEl = host.querySelector('svg')
    if (!svgEl) return
    svgEl.style.width = `${Math.round(w * z)}px`
    svgEl.style.height = `${Math.round(h * z)}px`
  })

  function clampZoom(value: number): number {
    return Math.min(5, Math.max(0.25, Number(value.toFixed(2))))
  }

  function zoomIn() {
    zoom = clampZoom(zoom + 0.25)
  }

  function zoomOut() {
    zoom = clampZoom(zoom - 0.25)
  }

  function resetView() {
    zoom = 1
    panX = 0
    panY = 0
  }

  function handleWheel(event: WheelEvent) {
    if (isVideoMedia) return
    event.preventDefault()
    const step = event.deltaY < 0 ? 0.15 : -0.15
    zoom = clampZoom(zoom + step)
  }

  function handlePointerDown(event: PointerEvent) {
    if (isVideoMedia) return
    if (event.button !== 0) return
    dragging = true
    dragStartX = event.clientX
    dragStartY = event.clientY
    startPanX = panX
    startPanY = panY
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  function handlePointerMove(event: PointerEvent) {
    if (!dragging) return
    panX = startPanX + (event.clientX - dragStartX)
    panY = startPanY + (event.clientY - dragStartY)
  }

  function handlePointerUp() {
    dragging = false
  }

  function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  function downloadSvg() {
    if (!item || (item.type !== 'mermaid' && item.type !== 'excalidraw') || !renderedSvgMarkup)
      return
    const blob = new Blob([renderedSvgMarkup], { type: 'image/svg+xml;charset=utf-8' })
    triggerDownload(blob, `${item.title || 'diagram'}.svg`)
    toast.success('Diagram SVG berhasil diunduh')
  }

  async function downloadPng() {
    if (!item || (item.type !== 'mermaid' && item.type !== 'excalidraw') || !renderedSvgMarkup)
      return
    try {
      const parser = new DOMParser()
      const svgDoc = parser.parseFromString(renderedSvgMarkup, 'image/svg+xml')
      const svgEl = svgDoc.documentElement

      const viewBox = svgEl.getAttribute('viewBox')
      let width = 1200
      let height = 800
      if (viewBox) {
        const parts = viewBox.split(/[\s,]+/).map(Number)
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
          width = parts[2]
          height = parts[3]
        }
      } else {
        width = parseFloat(svgEl.getAttribute('width') || '1200') || 1200
        height = parseFloat(svgEl.getAttribute('height') || '800') || 800
      }

      svgEl.setAttribute('width', String(width))
      svgEl.setAttribute('height', String(height))

      const serialized = new XMLSerializer().serializeToString(svgEl)
      const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`

      const img = new Image()
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('Gagal memuat SVG'))
        img.src = svgDataUrl
      })

      const scaleFactor = 2
      const padding = 32
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil((width + padding * 2) * scaleFactor)
      canvas.height = Math.ceil((height + padding * 2) * scaleFactor)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas tidak tersedia')

      ctx.fillStyle = themeStore.mode === 'dark' ? '#111113' : '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.scale(scaleFactor, scaleFactor)
      ctx.drawImage(img, padding, padding, width, height)

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Gagal mengonversi ke PNG')
      triggerDownload(blob, `${item.title || 'diagram'}.png`)
      toast.success('Diagram PNG berhasil diunduh')
    } catch {
      toast.error('Gagal mengekspor diagram ke PNG')
    }
  }

  function downloadImage() {
    if (!item || (item.type !== 'image' && item.type !== 'video')) return
    try {
      const targetHref = item.type === 'video' ? (item.downloadUrl ?? item.src) : item.src
      const link = document.createElement('a')
      link.href = targetHref
      link.download =
        item.type === 'video'
          ? item.title || targetHref.split('?')[0].split('/').pop() || 'video.mp4'
          : item.src.split('/').pop() || 'image'
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success(item.type === 'video' ? 'Video berhasil diunduh' : 'Gambar berhasil diunduh')
    } catch {
      toast.error(item.type === 'video' ? 'Gagal mengunduh video' : 'Gagal mengunduh gambar')
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (!item) return
    if (e.key === 'Escape') uiStore.closeLightbox()
    else if (isVideoMedia) return
    else if (e.key === '+' || e.key === '=') zoomIn()
    else if (e.key === '-') zoomOut()
    else if (e.key === '0') resetView()
  }}
/>

{#if item}
  <div
    transition:fade={{ duration: 150 }}
    role="dialog"
    aria-modal="true"
    aria-label="Pratinjau media"
    class="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-sm"
  >
    <!-- Top Lightbox Toolbar (mobile: 2 clean full-width rows, zero trailing gap) -->
    <div
      class="flex flex-col gap-2 border-b border-white/10 bg-zinc-950/90 px-3 py-2.5 text-zinc-100 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4"
    >
      <div class="flex min-w-0 items-center gap-2.5">
        <span
          class="shrink-0 rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
        >
          {item.type === 'mermaid'
            ? 'Mermaid'
            : item.type === 'excalidraw'
              ? 'Excalidraw'
              : item.type === 'video'
                ? 'Video'
                : item.type === 'youtube'
                  ? 'YouTube'
                  : 'Image'}
        </span>
        <span class="truncate text-sm font-medium">
          {item.type === 'image' ? item.alt || 'Preview Gambar' : item.title}
        </span>
      </div>

      <div class="hidden items-center gap-1.5 sm:flex">
        {#if !isVideoMedia}
          <!-- Zoom controls -->
          <div
            class="inline-flex h-8 flex-1 items-center justify-between gap-0.5 rounded-lg border border-white/15 bg-white/5 p-0.5 sm:mr-1 sm:flex-none sm:justify-start sm:gap-1"
          >
            <button
              type="button"
              onclick={zoomOut}
              title="Perkecil (-)"
              aria-label="Perkecil"
              class="cursor-pointer rounded-md p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
            >
              <LucideZoomOut class="size-3.5 sm:size-4" />
            </button>
            <span
              class="min-w-10 text-center font-mono text-[11px] text-zinc-200 sm:min-w-12 sm:text-xs"
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onclick={zoomIn}
              title="Perbesar (+)"
              aria-label="Perbesar"
              class="cursor-pointer rounded-md p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
            >
              <LucideZoomIn class="size-3.5 sm:size-4" />
            </button>
            <button
              type="button"
              onclick={resetView}
              title="Reset posisi & zoom (0)"
              aria-label="Reset zoom"
              class="cursor-pointer rounded-md p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
            >
              <LucideRotateCcw class="size-3.5" />
            </button>
          </div>
        {/if}

        <!-- Download / External controls -->
        {#if isVectorDiagram}
          <UIButton
            variant="outline"
            size="sm"
            disabled={!renderedSvgMarkup}
            class="h-8 border-white/20 bg-white/10 px-2.5 text-white hover:bg-white/20"
            onclick={downloadSvg}
          >
            <LucideDownload class="size-3.5" />
            <span>SVG</span>
          </UIButton>
          <UIButton
            variant="primary"
            size="sm"
            class="h-8 px-2.5"
            disabled={!renderedSvgMarkup}
            onclick={() => void downloadPng()}
          >
            <LucideDownload class="size-3.5" />
            <span>PNG</span>
          </UIButton>
        {:else if item.type === 'youtube'}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/20 motion-reduce:transition-none"
          >
            <span>Buka YouTube</span>
            <LucideArrowRight class="size-3.5" />
          </a>
        {:else}
          <UIButton variant="primary" size="sm" class="h-8 px-2.5" onclick={downloadImage}>
            <LucideDownload class="size-3.5" />
            <span>Download</span>
          </UIButton>
        {/if}

        <button
          type="button"
          onclick={() => uiStore.closeLightbox()}
          title="Tutup (Esc)"
          aria-label="Tutup lightbox"
          class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none sm:ml-1"
        >
          <LucideX class="size-4" />
        </button>
      </div>
    </div>

    <!-- Interactive Pan & Zoom Canvas -->
    <div
      role="presentation"
      onwheel={handleWheel}
      onpointerdown={handlePointerDown}
      onpointermove={handlePointerMove}
      onpointerup={handlePointerUp}
      onpointercancel={handlePointerUp}
      ondblclick={(e) => {
        if (e.target === e.currentTarget) uiStore.closeLightbox()
      }}
      class={cn(
        'relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8',
        isVideoMedia
          ? 'cursor-default'
          : dragging
            ? 'cursor-grabbing touch-none select-none'
            : 'cursor-grab touch-none select-none'
      )}
    >
      {#if item.type === 'video'}
        <div
          transition:scale={{ duration: 150, start: 0.96 }}
          class="flex h-[78dvh] w-full max-w-[94vw] flex-col items-center justify-center gap-3 sm:h-[82dvh] sm:max-w-[92vw]"
        >
          {#if videoError}
            <div
              class="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-200"
            >
              {videoError}
            </div>
          {:else}
            <!-- svelte-ignore a11y_media_has_caption -->
            <video
              {@attach attachVideoAutoplay}
              src={item.src}
              controls
              preload="auto"
              playsinline
              onerror={() => {
                videoError =
                  'Video gagal diputar. Pastikan file MP4 valid (codec H.264/AAC) atau coba tombol Download.'
              }}
              class="h-full max-h-full w-auto max-w-full rounded-xl bg-black shadow-2xl"
            ></video>
          {/if}
        </div>
      {:else if item.type === 'youtube'}
        <div
          transition:scale={{ duration: 150, start: 0.96 }}
          class="aspect-video max-h-[82dvh] w-[min(94vw,calc(78dvh*16/9))] overflow-hidden rounded-xl bg-black shadow-2xl sm:w-[min(92vw,calc(82dvh*16/9))]"
        >
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1&rel=0`}
            title={item.title || 'Video YouTube'}
            class="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
          ></iframe>
        </div>
      {:else}
        <div
          transition:scale={{ duration: 150, start: 0.94 }}
          class="origin-center"
          style={isVectorDiagram
            ? `transform: translate(${panX}px, ${panY}px);`
            : `transform: translate(${panX}px, ${panY}px) scale(${zoom});`}
        >
          {#if item.type !== 'image'}
            <div
              bind:this={mermaidHostEl}
              class="doc-lightbox-mermaid flex items-center justify-center text-sm text-zinc-300"
            ></div>
          {:else}
            <img
              src={item.src}
              alt={item.alt}
              draggable="false"
              class="max-h-[80vh] max-w-[88vw] rounded-xl shadow-2xl"
            />
          {/if}
        </div>
      {/if}

      <p
        class="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 rounded-full border border-white/15 bg-zinc-950/75 px-3 py-1 text-[11px] text-zinc-300 backdrop-blur-xs sm:block"
      >
        {isVideoMedia
          ? 'Klik area gelap atau Esc untuk tutup'
          : 'Scroll untuk zoom • Seret untuk geser • Esc untuk tutup'}
      </p>
    </div>

    <!-- Mobile Bottom Action Bar (easy thumb reach, full-width aligned) -->
    <div
      role="toolbar"
      aria-label="Kontrol lightbox mobile"
      class="flex w-full shrink-0 items-center justify-between gap-1.5 border-t border-white/10 bg-zinc-950/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] text-zinc-100 backdrop-blur-md sm:hidden"
    >
      {#if !isVideoMedia}
        <div
          class="inline-flex h-9 flex-1 items-center justify-between gap-0.5 rounded-lg border border-white/15 bg-white/5 p-0.5"
        >
          <button
            type="button"
            onclick={zoomOut}
            title="Perkecil (-)"
            aria-label="Perkecil"
            class="cursor-pointer rounded-md p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
          >
            <LucideZoomOut class="size-4" />
          </button>
          <span class="min-w-10 text-center font-mono text-[11px] text-zinc-200">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onclick={zoomIn}
            title="Perbesar (+)"
            aria-label="Perbesar"
            class="cursor-pointer rounded-md p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
          >
            <LucideZoomIn class="size-4" />
          </button>
          <button
            type="button"
            onclick={resetView}
            title="Reset posisi & zoom (0)"
            aria-label="Reset zoom"
            class="cursor-pointer rounded-md p-1.5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
          >
            <LucideRotateCcw class="size-3.5" />
          </button>
        </div>
      {/if}

      {#if isVectorDiagram}
        <UIButton
          variant="outline"
          size="sm"
          disabled={!renderedSvgMarkup}
          class="h-9 border-white/20 bg-white/10 px-2.5 text-white hover:bg-white/20"
          onclick={downloadSvg}
        >
          <LucideDownload class="size-3.5" />
          <span>SVG</span>
        </UIButton>
        <UIButton
          variant="primary"
          size="sm"
          class="h-9 px-2.5"
          disabled={!renderedSvgMarkup}
          onclick={() => void downloadPng()}
        >
          <LucideDownload class="size-3.5" />
          <span>PNG</span>
        </UIButton>
      {:else if item.type === 'youtube'}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20 motion-reduce:transition-none"
        >
          <span>Buka YouTube</span>
          <LucideArrowRight class="size-3.5" />
        </a>
      {:else}
        <UIButton
          variant="primary"
          size="sm"
          class={cn('h-9 px-3', isVideoMedia && 'flex-1')}
          onclick={downloadImage}
        >
          <LucideDownload class="size-3.5" />
          <span>Download</span>
        </UIButton>
      {/if}

      <button
        type="button"
        onclick={() => uiStore.closeLightbox()}
        title="Tutup (Esc)"
        aria-label="Tutup lightbox"
        class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white motion-reduce:transition-none"
      >
        <LucideX class="size-4" />
      </button>
    </div>
  </div>
{/if}
