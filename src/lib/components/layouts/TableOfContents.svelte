<script lang="ts">
  import LucideList from '$lib/components/icons/lucide/LucideList.svelte'
  import TocRailSvg from '$lib/components/svg/TocRailSvg.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import type { DocHeading } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'

  let { headings = [] }: { headings?: DocHeading[] } = $props()

  let activeId = $state('')
  let tocAsideRef = $state<HTMLElement | null>(null)
  let listRef = $state<HTMLUListElement | null>(null)
  let railPath = $state('')
  let railHeight = $state(0)
  let railWidth = $state(32)
  let activeTop = $state<number | undefined>(undefined)
  let activeBottom = $state<number | undefined>(undefined)
  let ignoreScrollSpyUntil = 0

  const baseDepth = $derived(headings.length > 0 ? Math.min(...headings.map((h) => h.depth)) : 2)

  const tocItems = $derived(
    headings.map((heading) => ({
      ...heading,
      level: Math.max(0, Math.min(2, heading.depth - baseDepth))
    }))
  )

  function measureRail() {
    if (!listRef || tocItems.length === 0) {
      railPath = ''
      railHeight = 0
      activeTop = undefined
      activeBottom = undefined
      return
    }

    const listRect = listRef.getBoundingClientRect()
    const itemEls = listRef.querySelectorAll<HTMLLIElement>('li[data-toc-id]')
    if (itemEls.length === 0) return

    const stepX = 12
    const startX = 2
    const slopeHalf = 6

    const points: Array<{
      x: number
      top: number
      bottom: number
      segTop: number
      segBottom: number
      id: string
    }> = []
    let maxX = startX

    itemEls.forEach((el, idx) => {
      const rect = el.getBoundingClientRect()
      const level = tocItems[idx]?.level ?? 0
      const x = startX + level * stepX
      if (x > maxX) maxX = x
      points.push({
        x,
        top: rect.top - listRect.top,
        bottom: rect.bottom - listRect.top,
        segTop: rect.top - listRect.top,
        segBottom: rect.bottom - listRect.top,
        id: el.dataset.tocId ?? ''
      })
    })

    const d: string[] = []
    points.forEach((p, idx) => {
      const prev = points[idx - 1]
      const next = points[idx + 1]
      const startY = prev && prev.x !== p.x ? p.top + slopeHalf : p.top
      const endY = next && next.x !== p.x ? p.bottom - slopeHalf : p.bottom
      p.segTop = startY
      p.segBottom = Math.max(startY + 4, endY)

      if (idx === 0) {
        d.push(`M ${p.x} ${p.top}`)
        d.push(`L ${p.x} ${p.segBottom}`)
        return
      }
      if (prev && p.x !== prev.x) {
        d.push(`L ${p.x} ${startY}`)
      }
      d.push(`L ${p.x} ${p.segBottom}`)
    })

    railPath = d.join(' ')
    railHeight = Math.ceil(listRect.height)
    railWidth = Math.max(24, maxX + 6)

    const activePoint = points.find((p) => p.id === activeId)
    if (activePoint) {
      activeTop = activePoint.segTop
      activeBottom = activePoint.segBottom
    } else {
      activeTop = undefined
      activeBottom = undefined
    }
  }

  function scrollToHeading(event: MouseEvent, id: string) {
    event.preventDefault()
    const targetEl = document.getElementById(id)
    if (!targetEl) return

    activeId = id
    ignoreScrollSpyUntil = Date.now() + 650
    window.history.replaceState(null, '', `${window.location.pathname}#${id}`)

    const scrollContainer = document.querySelector<HTMLElement>(
      '[data-doc-scroll] .simplebar-content-wrapper'
    )
    if (scrollContainer) {
      const top =
        targetEl.getBoundingClientRect().top -
        scrollContainer.getBoundingClientRect().top +
        scrollContainer.scrollTop -
        28
      scrollContainer.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    } else {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  $effect(() => {
    const _items = tocItems
    const currentActiveId = activeId
    queueMicrotask(measureRail)

    if (!currentActiveId || !tocAsideRef || !listRef) return
    const tocScroll = tocAsideRef.querySelector<HTMLElement>('.simplebar-content-wrapper')
    const activeItem = listRef.querySelector<HTMLElement>(
      `li[data-toc-id="${CSS.escape(currentActiveId)}"]`
    )
    if (!tocScroll || !activeItem) return

    const containerRect = tocScroll.getBoundingClientRect()
    const itemRect = activeItem.getBoundingClientRect()
    const pad = 40

    if (itemRect.top < containerRect.top + pad) {
      const nextTop = tocScroll.scrollTop - (containerRect.top + pad - itemRect.top)
      tocScroll.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' })
    } else if (itemRect.bottom > containerRect.bottom - pad) {
      const nextTop = tocScroll.scrollTop + (itemRect.bottom - (containerRect.bottom - pad))
      tocScroll.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' })
    }
  })

  $effect(() => {
    const list = listRef
    if (!list || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measureRail())
    ro.observe(list)
    return () => ro.disconnect()
  })

  $effect(() => {
    if (headings.length === 0) {
      activeId = ''
      return
    }

    let scrollEl: HTMLElement | null = null
    let rafId: number | null = null

    const computeActive = () => {
      rafId = null
      if (Date.now() < ignoreScrollSpyUntil) return
      if (!scrollEl) return

      const containerTop = scrollEl.getBoundingClientRect().top
      const threshold = containerTop + 120
      let nextActive = headings[0]?.id ?? ''

      for (const heading of headings) {
        const el = document.getElementById(heading.id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= threshold) {
          nextActive = heading.id
        } else {
          break
        }
      }

      // If scrolled to the very bottom, activate the last heading
      const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 8
      if (atBottom && headings.length > 0) {
        nextActive = headings[headings.length - 1].id
      }

      if (nextActive && nextActive !== activeId) {
        activeId = nextActive
      }
    }

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(computeActive)
      }
    }

    const bind = () => {
      scrollEl = document.querySelector<HTMLElement>('[data-doc-scroll] .simplebar-content-wrapper')
      if (!scrollEl) return false
      computeActive()
      scrollEl.addEventListener('scroll', onScroll, { passive: true })
      return true
    }

    if (!activeId && headings[0]) {
      activeId = headings[0].id
    }

    let timer: ReturnType<typeof setTimeout> | undefined
    if (!bind()) {
      timer = setTimeout(bind, 120)
    }

    return () => {
      if (timer) clearTimeout(timer)
      if (rafId !== null) cancelAnimationFrame(rafId)
      scrollEl?.removeEventListener('scroll', onScroll)
    }
  })
</script>

<aside bind:this={tocAsideRef} class="hidden h-full w-60 shrink-0 xl:flex xl:flex-col">
  <div class="px-4 pt-6 pb-3">
    <p class="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-fg uppercase">
      <LucideList class="size-3.5 shrink-0 text-fg-subtle" />
      <span>On this page</span>
    </p>
  </div>

  <UIScrollArea class="flex-1 px-4 pb-8">
    {#if tocItems.length === 0}
      <p class="text-xs text-fg-subtle">Tidak ada sub-judul.</p>
    {:else}
      <div class="relative">
        {#if railPath && railHeight > 0}
          <TocRailSvg
            class="absolute top-0 left-0"
            width={railWidth}
            height={railHeight}
            path={railPath}
            {activeTop}
            {activeBottom}
          />
        {/if}

        <ul bind:this={listRef} class="relative">
          {#each tocItems as item (item.id)}
            <li data-toc-id={item.id}>
              <a
                href={`#${item.id}`}
                onclick={(e) => scrollToHeading(e, item.id)}
                class={cn(
                  'block py-1.5 text-xs leading-snug transition-colors duration-150 motion-reduce:transition-none',
                  activeId === item.id
                    ? 'font-medium text-accent-strong'
                    : 'text-fg-muted hover:text-fg'
                )}
                style={`padding-left: ${item.level * 12 + 16}px;`}
              >
                {item.text}
              </a>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </UIScrollArea>
</aside>
