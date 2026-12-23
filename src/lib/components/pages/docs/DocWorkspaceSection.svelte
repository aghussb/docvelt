<script lang="ts">
  import MobileDocsBottomBar from '$lib/components/layouts/MobileDocsBottomBar.svelte'
  import Sidebar from '$lib/components/layouts/Sidebar.svelte'
  import TableOfContents from '$lib/components/layouts/TableOfContents.svelte'
  import DocViewer from '$lib/components/pages/docs/DocViewer.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import type { DocDocument, DocNode } from '$lib/types/docs'

  let {
    doc,
    backlinks = [],
    prevDoc = null,
    nextDoc = null
  }: {
    doc: DocDocument
    backlinks?: Array<{ slug: string; title: string }>
    prevDoc?: DocNode | null
    nextDoc?: DocNode | null
  } = $props()

  let contentWrapEl = $state<HTMLElement | null>(null)
  let readProgress = $state(0)
  let targetScrollTop = 0
  let wheelRafId: number | null = null

  $effect(() => {
    const _slug = doc.slug
    readProgress = 0
    const host = contentWrapEl
    if (!host) return

    let scrollEl: HTMLElement | null = null
    let cleanup: (() => void) | null = null

    const bind = () => {
      scrollEl = host.querySelector<HTMLElement>('.simplebar-content-wrapper')
      if (!scrollEl) return false
      const update = () => {
        if (!scrollEl) return
        const max = scrollEl.scrollHeight - scrollEl.clientHeight
        readProgress = max > 0 ? Math.min(100, Math.max(0, (scrollEl.scrollTop / max) * 100)) : 0
      }
      update()
      scrollEl.addEventListener('scroll', update, { passive: true })
      cleanup = () => scrollEl?.removeEventListener('scroll', update)
      return true
    }

    if (!bind()) {
      const timer = setTimeout(bind, 120)
      return () => {
        clearTimeout(timer)
        cleanup?.()
      }
    }

    return () => cleanup?.()
  })

  function normalizeWheelDelta(event: WheelEvent, container: HTMLElement): number {
    if (event.deltaMode === 1) return event.deltaY * 16
    if (event.deltaMode === 2) return event.deltaY * container.clientHeight
    return event.deltaY
  }

  function handleOuterWheel(event: WheelEvent) {
    const contentScroll = contentWrapEl?.querySelector<HTMLElement>('.simplebar-content-wrapper')
    if (!contentScroll) return

    const target = event.target as HTMLElement | null
    if (target && contentWrapEl?.contains(target)) {
      if (wheelRafId !== null) {
        cancelAnimationFrame(wheelRafId)
        wheelRafId = null
      }
      return
    }

    const otherScroll = target?.closest<HTMLElement>('.simplebar-content-wrapper')
    if (otherScroll && otherScroll !== contentScroll) {
      const canScrollDown =
        event.deltaY > 0 &&
        otherScroll.scrollTop + otherScroll.clientHeight < otherScroll.scrollHeight - 1
      const canScrollUp = event.deltaY < 0 && otherScroll.scrollTop > 1
      if (canScrollDown || canScrollUp) return
    }

    event.preventDefault()
    const maxScroll = Math.max(0, contentScroll.scrollHeight - contentScroll.clientHeight)
    const delta = normalizeWheelDelta(event, contentScroll)

    if (wheelRafId === null) {
      targetScrollTop = contentScroll.scrollTop
    }
    targetScrollTop = Math.max(0, Math.min(maxScroll, targetScrollTop + delta))

    const animateStep = () => {
      const current = contentScroll.scrollTop
      const diff = targetScrollTop - current
      if (Math.abs(diff) < 0.5) {
        contentScroll.scrollTop = targetScrollTop
        wheelRafId = null
        return
      }
      contentScroll.scrollTop = current + diff * 0.22
      wheelRafId = requestAnimationFrame(animateStep)
    }

    if (wheelRafId === null) {
      wheelRafId = requestAnimationFrame(animateStep)
    }
  }
</script>

<div onwheel={handleOuterWheel} class="relative h-[calc(100dvh-4rem)] w-full overflow-hidden">
  <div
    aria-hidden="true"
    class="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-accent/35 to-transparent"
  ></div>
  <div
    aria-hidden="true"
    class="pointer-events-none absolute top-0 left-0 z-30 h-[2px] bg-accent-strong transition-[width] duration-100 ease-out motion-reduce:transition-none"
    style={`width: ${readProgress}%`}
  ></div>

  <div class="mx-auto flex h-full w-full max-w-[90rem] overflow-hidden">
    <Sidebar />

    <div
      bind:this={contentWrapEl}
      data-doc-scroll="true"
      class="relative min-h-0 min-w-0 flex-1 overflow-hidden"
    >
      <UIScrollArea class="h-full">
        <svelte:boundary>
          <DocViewer {doc} {backlinks} {prevDoc} {nextDoc} />

          {#snippet failed(_error, reset)}
            <div class="mx-auto max-w-lg px-6 py-16 text-center">
              <h2 class="text-lg font-semibold text-fg">Gagal menampilkan halaman</h2>
              <p class="mt-2 text-sm text-fg-muted">Terjadi kesalahan saat merender konten.</p>
              <div class="mt-5">
                <UIButton variant="primary" onclick={reset}>Coba lagi</UIButton>
              </div>
            </div>
          {/snippet}
        </svelte:boundary>
      </UIScrollArea>
    </div>

    <TableOfContents headings={doc.headings} />
  </div>

  <MobileDocsBottomBar {doc} />
</div>
