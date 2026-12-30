<script lang="ts">
  import { tick } from 'svelte'
  import { cubicOut } from 'svelte/easing'
  import { fade, fly } from 'svelte/transition'
  import { page } from '$app/state'
  import LucideArrowRight from '$lib/components/icons/lucide/LucideArrowRight.svelte'
  import LucideBookmark from '$lib/components/icons/lucide/LucideBookmark.svelte'
  import LucideBookOpen from '$lib/components/icons/lucide/LucideBookOpen.svelte'
  import LucideBrain from '$lib/components/icons/lucide/LucideBrain.svelte'
  import LucideColumns2 from '$lib/components/icons/lucide/LucideColumns2.svelte'
  import LucideDownload from '$lib/components/icons/lucide/LucideDownload.svelte'
  import LucideFileText from '$lib/components/icons/lucide/LucideFileText.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideKeyboard from '$lib/components/icons/lucide/LucideKeyboard.svelte'
  import LucideMoon from '$lib/components/icons/lucide/LucideMoon.svelte'
  import LucideMousePointer2 from '$lib/components/icons/lucide/LucideMousePointer2.svelte'
  import LucidePencil from '$lib/components/icons/lucide/LucidePencil.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideSparkles from '$lib/components/icons/lucide/LucideSparkles.svelte'
  import LucideSun from '$lib/components/icons/lucide/LucideSun.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { bookmarksStore } from '$lib/stores/bookmarks.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocCollection } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  const collections = $derived((page.data.collections ?? []) as DocCollection[])
  const totalPages = $derived(collections.reduce((sum, c) => sum + c.pageCount, 0))

  let filterQuery = $state('')
  const filteredCollections = $derived(
    fuzzyFilter(collections, filterQuery, (c) => `${c.title} ${c.id} ${c.description}`)
  )

  let rootEl = $state<HTMLElement | null>(null)

  // ===== Desktop hero: a cursor that demos real docvelt features =====
  // 1) Live 1:1 block edit  2) drag & drop reorder  3) light/dark toggle
  type TargetKey = 'a' | 'b'
  const TARGET_WORDS: Record<TargetKey, string[]> = {
    a: ['Dokumentasi', 'Catatan', 'Panduan', 'Wiki'],
    b: ['cepat', 'rapi', 'hidup', 'interaktif', 'ringan']
  }

  const CAPABILITIES = [
    { icon: LucideFileText, title: 'File Lokal .md', sub: 'Folder content/' },
    { icon: LucideColumns2, title: 'Split & Live 1:1', sub: 'Drag & drop blok' },
    { icon: LucideSearch, title: 'Search Fuzzy', sub: 'Highlight + neon' },
    { icon: LucideMoon, title: 'Light & Dark', sub: 'Sinkron instan' }
  ]

  let heroWords = $state<Record<TargetKey, string>>({ a: 'Dokumentasi', b: 'cepat' })
  let editingTarget = $state<TargetKey | null>(null)
  let typingTarget = $state<TargetKey | null>(null)
  let cursorState = $state({ visible: false, x: 0, y: 0, clicking: false })
  let targetAEl = $state<HTMLElement | null>(null)
  let targetBEl = $state<HTMLElement | null>(null)
  let cardEls = $state<HTMLElement[]>([])
  let cardFx = $state<Array<{ x: number; y: number; lifted: boolean }>>(
    CAPABILITIES.map(() => ({ x: 0, y: 0, lifted: false }))
  )

  // Crisp click ripple emitted on every cursor click
  let clickRipple = $state<{ id: number; x: number; y: number; active: boolean }>({
    id: 0,
    x: 0,
    y: 0,
    active: false
  })
  let rippleSeq = 0
  let docsBtnPressed = $state(false)
  let miniHeaderEl = $state<HTMLElement | null>(null)
  let miniGraphBtnEl = $state<HTMLElement | null>(null)
  let miniThemeBtnEl = $state<HTMLElement | null>(null)
  let miniHeaderVisible = $state(false)
  let miniGraphActive = $state(false)
  let graphPreview = $state<{
    visible: boolean
    open: boolean
    x: number
    y: number
    runId: number
  }>({
    visible: false,
    open: false,
    x: 0,
    y: 0,
    runId: 0
  })
  let graphPreviewSeq = 0

  // Large circular opposite-theme reveal lens right over the Hero area
  // (Uses backdrop-filter invert+hue-rotate so real hero text & dot-grid invert smoothly without changing global theme)
  let themeSpotlight = $state<{
    visible: boolean
    open: boolean
    x: number
    y: number
    previewDark: boolean
  }>({
    visible: false,
    open: false,
    x: 0,
    y: 0,
    previewDark: false
  })

  // Mobile: collections live in a bottom sheet opened from a FAB
  let sheetOpen = $state(false)

  $effect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches

    if (!isDesktop) {
      // Touch-native mobile animation: no mouse cursor, just live-edited words + soft button/FAB pulses
      let cancelledMobile = false
      const sleepMobile = (ms: number) =>
        new Promise<void>((resolve, reject) => {
          setTimeout(() => (cancelledMobile ? reject(new Error('cancelled')) : resolve()), ms)
        })
      const jitterMobile = (min: number, max: number) => min + Math.random() * (max - min)
      const mobileWordIdx: Record<TargetKey, number> = { a: 0, b: 0 }

      const runMobileLoop = async () => {
        try {
          await sleepMobile(900)
          let turn = 0
          while (!cancelledMobile) {
            const key: TargetKey = turn % 2 === 0 ? 'a' : 'b'
            editingTarget = key
            await sleepMobile(460)

            const list = TARGET_WORDS[key]
            mobileWordIdx[key] = (mobileWordIdx[key] + 1) % list.length
            const next = list[mobileWordIdx[key]]

            heroWords[key] = ''
            typingTarget = key
            for (let i = 1; i <= next.length; i++) {
              heroWords[key] = next.slice(0, i)
              await sleepMobile(jitterMobile(75, 145))
            }
            await sleepMobile(420)
            typingTarget = null
            editingTarget = null

            // Subtle press cue on the Dokumentasi CTA
            await sleepMobile(280)
            docsBtnPressed = true
            await sleepMobile(220)
            docsBtnPressed = false

            turn += 1
            await sleepMobile(1800)
          }
        } catch {
          // cancelled
        } finally {
          editingTarget = null
          typingTarget = null
          docsBtnPressed = false
        }
      }

      void runMobileLoop()
      return () => {
        cancelledMobile = true
      }
    }

    let cancelled = false
    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        setTimeout(() => (cancelled ? reject(new Error('cancelled')) : resolve()), ms)
      })
    const jitter = (min: number, max: number) => min + Math.random() * (max - min)
    const wordIdx: Record<TargetKey, number> = { a: 0, b: 0 }

    // Cursor tip is the icon's top-left corner, so nudge by a few px
    const pointOf = (el: Element, ax = 0.5, ay = 0.6) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width * ax - 3, y: r.top + r.height * ay - 3 }
    }

    const triggerRipple = (x: number, y: number) => {
      rippleSeq += 1
      clickRipple = { id: rippleSeq, x, y, active: true }
      const id = rippleSeq
      setTimeout(() => {
        if (clickRipple.id === id) clickRipple = { ...clickRipple, active: false }
      }, 340)
    }

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

    const moveCursor = (
      toX: number,
      toY: number,
      duration = 720,
      arcSign = 1,
      onFrame?: (x: number, y: number) => void
    ) =>
      new Promise<void>((resolve, reject) => {
        if (cancelled) return reject(new Error('cancelled'))
        const fromX = cursorState.x
        const fromY = cursorState.y
        const dx = toX - fromX
        const dy = toY - fromY
        const dist = Math.hypot(dx, dy)
        if (dist < 2) {
          cursorState = { ...cursorState, x: toX, y: toY }
          onFrame?.(toX, toY)
          resolve()
          return
        }
        const bend = Math.min(62, dist * 0.16) * arcSign
        const nx = -dy / dist
        const ny = dx / dist
        const cx = (fromX + toX) / 2 + nx * bend
        const cy = (fromY + toY) / 2 + ny * bend

        const start = performance.now()
        const step = (now: number) => {
          if (cancelled) return reject(new Error('cancelled'))
          const raw = Math.min(1, (now - start) / duration)
          const t = easeInOutCubic(raw)
          const u = 1 - t
          const x = u * u * fromX + 2 * u * t * cx + t * t * toX
          const y = u * u * fromY + 2 * u * t * cy + t * t * toY
          cursorState = { ...cursorState, x, y }
          onFrame?.(x, y)
          if (raw < 1) {
            requestAnimationFrame(step)
          } else {
            resolve()
          }
        }
        requestAnimationFrame(step)
      })

    const press = (down: boolean) => {
      cursorState = { ...cursorState, clicking: down }
    }
    const click = async (hold = 135) => {
      triggerRipple(cursorState.x, cursorState.y)
      press(true)
      await sleep(hold)
      press(false)
    }
    const enter = async (toward: { x: number; y: number }) => {
      if (cursorState.visible) return
      cursorState = { visible: false, x: toward.x + 240, y: toward.y + 150, clicking: false }
      await sleep(50)
      cursorState = { ...cursorState, visible: true }
      await sleep(50)
    }
    const leave = async () => {
      await moveCursor(cursorState.x + 190, cursorState.y + 110, 620, -1)
      cursorState = { ...cursorState, visible: false }
      await sleep(420)
    }

    // --- Scenario 1: Live 1:1 block edit -> immediate ripple press on Collections button
    const editHeadline = async (key: TargetKey) => {
      const el = key === 'a' ? targetAEl : targetBEl
      if (!el) return
      let p = pointOf(el, 0.5)
      await enter(p)
      await moveCursor(p.x, p.y, 820, -1)

      await click()
      editingTarget = key
      await sleep(360)

      await click(80)
      await sleep(75)
      await click(80)
      await sleep(260)

      const list = TARGET_WORDS[key]
      wordIdx[key] = (wordIdx[key] + 1) % list.length
      const next = list[wordIdx[key]]
      heroWords[key] = ''
      typingTarget = key
      p = pointOf(el, 0.5)
      await moveCursor(p.x + 48, p.y + 60, 480, 1)
      for (let i = 1; i <= next.length; i++) {
        heroWords[key] = next.slice(0, i)
        await sleep(jitter(68, 138))
      }
      await sleep(320)
      typingTarget = null
      editingTarget = null

      // Immediately glide to the "Dokumentasi" / Collections button and press with ripple (no dead pause)
      const colBtn = document.querySelector<HTMLElement>('[data-home-col-btn]')
      if (colBtn) {
        const bp = pointOf(colBtn, 0.5, 0.5)
        await moveCursor(bp.x, bp.y, 640, 1)
        docsBtnPressed = true
        await click(180)
        docsBtnPressed = false
        await sleep(240)
      }
    }

    // --- Scenario 2: frame-locked drag-and-drop (cursor + grabbed card + sibling move in 1 rAF loop)
    const dragCards = async (from: number, to: number) => {
      const a = cardEls[from]
      const b = cardEls[to]
      if (!a || !b) return
      const ra = a.getBoundingClientRect()
      const rb = b.getBoundingClientRect()
      const dx = rb.left - ra.left
      const dy = rb.top - ra.top
      const pa = pointOf(a, 0.5, 0.5)
      await enter(pa)
      await moveCursor(pa.x, pa.y, 720, 1)

      for (const [fx, fy, fromIdx, toIdx] of [
        [dx, dy, from, to],
        [0, 0, from, to]
      ] as Array<[number, number, number, number]>) {
        if (fx === 0 && fy === 0) {
          await sleep(560)
        }
        const grabbedAt = pointOf(cardEls[fromIdx], 0.5, 0.5)
        const baseFromX = cardFx[fromIdx].x
        const baseFromY = cardFx[fromIdx].y
        const baseToX = cardFx[toIdx].x
        const baseToY = cardFx[toIdx].y
        const startCursorX = cursorState.x
        const startCursorY = cursorState.y

        // Press & lift cleanly (no ripple during drag)
        press(true)
        cardFx[fromIdx].lifted = true
        cardFx[toIdx].lifted = false
        await sleep(90)

        const targetX = grabbedAt.x + (fx === 0 ? -dx : dx)
        const targetY = grabbedAt.y + (fx === 0 ? -dy : dy)
        const totalDx = targetX - startCursorX
        const totalDy = targetY - startCursorY

        // Both dragged card AND displaced sibling card interpolate in the EXACT same rAF tick as cursor
        await moveCursor(targetX, targetY, 760, fx === 0 ? -0.35 : 0.35, (cx, cy) => {
          const offsetX = cx - startCursorX
          const offsetY = cy - startCursorY
          cardFx[fromIdx].x = baseFromX + offsetX
          cardFx[fromIdx].y = baseFromY + offsetY
          const t =
            Math.abs(totalDx) >= Math.abs(totalDy)
              ? totalDx === 0
                ? 1
                : Math.max(0, Math.min(1, offsetX / totalDx))
              : totalDy === 0
                ? 1
                : Math.max(0, Math.min(1, offsetY / totalDy))
          cardFx[toIdx].x = baseToX + (-fx - baseToX) * t
          cardFx[toIdx].y = baseToY + (-fy - baseToY) * t
        })

        cardFx[fromIdx].x = fx
        cardFx[fromIdx].y = fy
        cardFx[toIdx].x = -fx
        cardFx[toIdx].y = -fy
        press(false)
        cardFx[fromIdx].lifted = false
        await sleep(300)
      }
      await sleep(200)
    }

    // --- Scenario 3: Local mini-header pill -> Graph (brain) mini diagram -> large circular theme lens
    const previewThemeCircle = async () => {
      miniHeaderVisible = true
      await sleep(340)

      // 3a. Move to Graph (brain) icon, click, and pop open an animated mini Knowledge Graph diagram
      if (miniGraphBtnEl) {
        const gp = pointOf(miniGraphBtnEl, 0.5, 0.5)
        const gr = miniGraphBtnEl.getBoundingClientRect()
        await enter(gp)
        await moveCursor(gp.x, gp.y, 700, -1)
        await click(150)
        miniGraphActive = true

        graphPreview = {
          visible: true,
          open: false,
          x: gr.left + gr.width / 2,
          y: gr.top,
          runId: ++graphPreviewSeq
        }
        await sleep(40)
        graphPreview = { ...graphPreview, open: true }
        await sleep(2200)

        graphPreview = { ...graphPreview, open: false }
        miniGraphActive = false
        await sleep(320)
        graphPreview = { ...graphPreview, visible: false }
        await sleep(140)
      }

      // 3b. Glide next door to Theme icon, click, and expand the large circular opposite-theme lens
      if (!miniThemeBtnEl) return
      const btn = miniThemeBtnEl
      const p = pointOf(btn, 0.5, 0.5)
      const r = btn.getBoundingClientRect()
      const previewDark = themeStore.mode !== 'dark'

      themeSpotlight = {
        visible: true,
        open: false,
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        previewDark
      }

      await enter(p)
      await moveCursor(p.x, p.y, 520, -1)
      await click(150)

      // Expand a LARGE circular opposite-theme lens affecting "Dokumentasi lokal..." & surroundings
      themeSpotlight = { ...themeSpotlight, open: true }
      await sleep(2200)

      await click(150)
      themeSpotlight = { ...themeSpotlight, open: false }
      await sleep(600)
      themeSpotlight = { ...themeSpotlight, visible: false }
      miniHeaderVisible = false
      await sleep(260)
    }

    const runLoop = async () => {
      try {
        await sleep(850)
        let turn = 0
        while (!cancelled) {
          await editHeadline(turn % 2 === 0 ? 'a' : 'b')
          await dragCards(turn % 2 === 0 ? 0 : 2, turn % 2 === 0 ? 3 : 1)
          await previewThemeCircle()
          await leave()
          turn += 1
          await sleep(1100)
        }
      } catch {
        // cancelled
      } finally {
        editingTarget = null
        typingTarget = null
        docsBtnPressed = false
        miniHeaderVisible = false
        miniGraphActive = false
        graphPreview = { ...graphPreview, open: false, visible: false }
        themeSpotlight = { ...themeSpotlight, open: false, visible: false }
        cursorState = { ...cursorState, visible: false, clicking: false }
        cardFx = CAPABILITIES.map(() => ({ x: 0, y: 0, lifted: false }))
      }
    }

    void runLoop()
    return () => {
      cancelled = true
    }
  })

  $effect(() => {
    const root = rootEl
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let cancelled = false
    let revertFn: (() => void) | null = null

    import('animejs').then(({ animate, createScope, stagger }) => {
      if (cancelled || !root) return

      const scope = createScope({ root }).add(() => {
        // Staggered entrance for left column
        animate('[data-home-stagger]', {
          opacity: [0, 1],
          translateY: [18, 0],
          duration: 620,
          delay: stagger(75),
          ease: 'out(3)'
        })

        // Smooth entrance for right Collections panel
        animate('[data-home-panel]', {
          opacity: [0, 1],
          translateY: [22, 0],
          scale: [0.98, 1],
          duration: 680,
          delay: 140,
          ease: 'out(3)'
        })

        // Clear, smooth stagger for collection cards
        animate('[data-home-col]', {
          opacity: [0, 1],
          translateY: [20, 0],
          scale: [0.96, 1],
          duration: 580,
          delay: stagger(90, { start: 180 }),
          ease: 'out(4)'
        })

        // Mobile FAB: pop-in + soft pulsing ring so the collections entry point feels alive
        animate('[data-home-fab]', {
          opacity: [0, 1],
          scale: [0.4, 1],
          duration: 620,
          delay: 520,
          ease: 'out(4)'
        })
        animate('[data-home-fab-ring]', {
          scale: [1, 1.55],
          opacity: [0.55, 0],
          duration: 1900,
          delay: 1200,
          loop: true,
          ease: 'out(2)'
        })

        // Slow drifting ambient glow orbs
        animate('[data-home-orb="1"]', {
          translateX: [0, 36, -12, 0],
          translateY: [0, -24, 18, 0],
          duration: 14000,
          loop: true,
          ease: 'inOut(2)'
        })

        animate('[data-home-orb="2"]', {
          translateX: [0, -32, 16, 0],
          translateY: [0, 22, -16, 0],
          duration: 16000,
          loop: true,
          ease: 'inOut(2)'
        })

        // Gentle idle float on subtle monospaced micro-badges
        animate('[data-home-float="1"]', {
          translateY: [0, -8, 0],
          rotate: [-2, 1, -2],
          duration: 6500,
          loop: true,
          ease: 'inOut(2)'
        })

        animate('[data-home-float="2"]', {
          translateY: [0, 9, 0],
          rotate: [2, -1, 2],
          duration: 7800,
          loop: true,
          ease: 'inOut(2)'
        })

        animate('[data-home-float="3"]', {
          translateY: [0, -6, 0],
          rotate: [-1, 2, -1],
          duration: 7100,
          loop: true,
          ease: 'inOut(2)'
        })
      })

      revertFn = () => scope.revert()
    })

    return () => {
      cancelled = true
      revertFn?.()
    }
  })
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && sheetOpen) sheetOpen = false
  }}
/>

<div bind:this={rootEl} class="relative isolate flex h-[calc(100vh-4rem)] flex-col overflow-hidden">
  <!-- Subtle Dot-Grid Texture -->
  <div aria-hidden="true" class="home-dot-grid pointer-events-none absolute inset-0 z-0"></div>

  <!-- Slow Drifting Ambient SvelteKit Orbs -->
  <div
    data-home-orb="1"
    aria-hidden="true"
    class="pointer-events-none absolute -top-28 -left-20 z-0 h-[26rem] w-[26rem] rounded-full bg-accent/18 blur-3xl dark:bg-accent/16"
  ></div>
  <div
    data-home-orb="2"
    aria-hidden="true"
    class="pointer-events-none absolute -right-20 -bottom-28 z-0 h-[26rem] w-[26rem] rounded-full bg-accent/14 blur-3xl dark:bg-accent/12"
  ></div>

  <!-- Minimalist Floating Monospaced Micro-Badges (desktop only, non-cluttering) -->
  <span
    data-home-float="1"
    aria-hidden="true"
    class="pointer-events-none absolute top-10 left-10 z-0 hidden rounded-md border border-border bg-bg-elevated/85 px-2.5 py-1 font-mono text-[11px] text-fg-subtle shadow-xs backdrop-blur-xs xl:inline-flex"
  >
    content/*.md
  </span>
  <span
    data-home-float="2"
    aria-hidden="true"
    class="pointer-events-none absolute bottom-10 left-16 z-0 hidden rounded-md border border-border bg-bg-elevated/85 px-2.5 py-1 font-mono text-[11px] text-fg-subtle shadow-xs backdrop-blur-xs xl:inline-flex"
  >
    Live 1:1
  </span>

  <UIContainer
    el="section"
    class="relative z-10 flex min-h-0 flex-1 items-stretch justify-center px-4 py-5 sm:px-6 lg:items-center lg:px-10 lg:py-8"
  >
    <div
      class="flex min-h-0 w-full flex-col gap-5 max-sm:flex-1 max-sm:justify-center lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-12"
    >
      <!-- Left Column: Focused Hero (aligned top & bottom with right panel on desktop) -->
      <div class="flex shrink-0 flex-col justify-between gap-4 lg:col-span-6 lg:h-[480px] lg:gap-6">
        <div>
          <div
            data-home-stagger
            class="mb-5 hidden w-fit items-center gap-2 rounded-full border border-border bg-bg-muted/80 px-3 py-1 font-mono text-xs font-medium text-fg-muted sm:inline-flex"
          >
            <LucideSparkles class="size-3.5 text-accent-strong" />
            <span><span class="text-accent-strong">.</span>docvelt • SvelteKit 3 • Live 1:1</span>
          </div>

          <h1
            data-home-stagger
            class="text-3xl leading-[1.15] font-bold tracking-[-0.03em] text-fg sm:text-5xl sm:leading-[1.1]"
          >
            <span
              bind:this={targetAEl}
              class={cn(
                'inline-block rounded-md px-0.5 outline-1 outline-offset-4 transition-[outline-color,background-color] duration-200',
                editingTarget === 'a'
                  ? 'bg-accent-soft/60 outline-dashed outline-accent-strong'
                  : 'outline-transparent'
              )}
            >
              {heroWords.a || '\u00a0'}{#if typingTarget === 'a'}<span
                  aria-hidden="true"
                  class="ml-px inline-block h-[0.85em] w-[2px] translate-y-[0.1em] animate-pulse bg-accent-strong"
                ></span>{/if}
            </span>
            lokal yang
            <span
              bind:this={targetBEl}
              class={cn(
                'inline-block rounded-md px-0.5 text-accent-strong outline-1 outline-offset-4 transition-[outline-color,background-color] duration-200',
                editingTarget === 'b'
                  ? 'bg-accent-soft/60 outline-dashed outline-accent-strong'
                  : 'outline-transparent'
              )}
            >
              {heroWords.b || '\u00a0'}{#if typingTarget === 'b'}<span
                  aria-hidden="true"
                  class="ml-px inline-block h-[0.85em] w-[2px] translate-y-[0.1em] animate-pulse bg-accent-strong"
                ></span>{/if}
            </span>
            &amp; siap diedit
          </h1>

          <p
            data-home-stagger
            class="mt-3 max-w-xl text-sm leading-relaxed text-fg-muted sm:mt-4 sm:text-base"
          >
            Kelola banyak koleksi dokumen Markdown di folder <code>content/</code> dengan editor
            <strong>Split</strong> &amp; <strong>Live 1:1</strong>, drag &amp; drop blok, pencarian
            fuzzy cepat, serta tema light &amp; dark.
          </p>

          <div
            data-home-stagger
            class="mt-6 grid grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-3"
          >
            <a
              href="/docs"
              data-home-col-btn
              class={cn(
                'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent-strong px-3.5 text-xs font-semibold text-white shadow-sm transition-all duration-150 hover:opacity-90 motion-reduce:transition-none sm:gap-2 sm:px-5 sm:text-sm dark:bg-accent dark:text-white',
                docsBtnPressed && 'scale-95 ring-4 ring-accent-strong/35'
              )}
            >
              <LucideBookOpen class="size-4 shrink-0" />
              <span class="truncate">Dokumentasi</span>
              <LucideArrowRight class="hidden size-4 shrink-0 sm:inline" />
            </a>

            <div class="relative inline-flex">
              <UIButton
                variant="outline"
                size="md"
                class="h-10 w-full justify-center rounded-xl px-3.5 text-xs sm:w-auto sm:px-4 sm:text-sm"
                onclick={() => uiStore.openCreateModal()}
              >
                <LucidePlus class="size-4 shrink-0" />
                <span class="truncate">Halaman Baru</span>
              </UIButton>

              <!-- Representative circular lens cutout of the real Header right-side actions (absolute so it adds 0px layout height) -->
              <div
                bind:this={miniHeaderEl}
                aria-hidden="true"
                class={cn(
                  'absolute top-1/2 left-full z-20 ml-6 hidden size-[148px] shrink-0 -translate-y-3/4 flex-col overflow-hidden rounded-full border border-border-strong/70 bg-bg/90 shadow-lg ring-1 ring-white/5 backdrop-blur-md transition-all duration-300 lg:inline-flex',
                  miniHeaderVisible
                    ? 'scale-100 opacity-100'
                    : 'pointer-events-none scale-90 opacity-0'
                )}
                style="background-image: radial-gradient(color-mix(in srgb, var(--color-fg-subtle) 35%, transparent) 1px, transparent 1px); background-size: 16px 16px;"
              >
                <div
                  class="flex h-[82px] w-full items-end justify-center gap-1.5 border-b border-border bg-bg/92 pb-2.5"
                >
                  <!-- <span
                    class="inline-flex size-9 items-center justify-center rounded-lg text-fg-muted"
                  >
                    <LucideKeyboard class="size-[18px]" />
                  </span> -->
                  <span
                    bind:this={miniGraphBtnEl}
                    class={cn(
                      'inline-flex size-9 items-center justify-center rounded-lg text-pink-500 transition-colors duration-200',
                      miniGraphActive && 'bg-pink-500/15 ring-1 ring-pink-500/35'
                    )}
                  >
                    <LucideBrain class="size-[18px]" />
                  </span>
                  <span
                    bind:this={miniThemeBtnEl}
                    class="inline-flex size-9 items-center justify-center rounded-lg text-fg-muted transition-colors"
                  >
                    {#if themeStore.mode === 'dark'}
                      <LucideSun class="size-[18px] text-amber-400" />
                    {:else}
                      <LucideMoon class="size-[18px]" />
                    {/if}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div
            data-home-stagger
            class="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-fg-subtle"
          >
            <a
              href="/tags"
              class="inline-flex items-center gap-1 transition-colors hover:text-accent-strong"
            >
              <span>Explorer #Tag</span>
              <LucideArrowRight class="size-3 shrink-0" />
            </a>
            <span aria-hidden="true">•</span>
            <a
              href="/health"
              class="inline-flex items-center gap-1 transition-colors hover:text-accent-strong"
            >
              <span>Kesehatan Docs</span>
              <LucideArrowRight class="size-3 shrink-0" />
            </a>
          </div>
        </div>

        {#if bookmarksStore.favorites.length > 0 || bookmarksStore.recents.length > 0}
          <div data-home-stagger class="mt-4 hidden max-w-lg space-y-2.5 sm:block">
            {#if bookmarksStore.favorites.length > 0}
              <div class="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center">
                <span
                  class="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold tracking-wider text-amber-500 uppercase"
                >
                  <LucideBookmark class="size-3" filled />
                  Favorit
                </span>
                <div class="flex flex-wrap gap-1.5">
                  {#each bookmarksStore.favorites.slice(0, 3) as fav (fav.slug)}
                    <a
                      href={fav.slug === 'index' ? '/docs/index' : `/docs/${fav.slug}`}
                      class="max-w-full truncate rounded-full border border-border bg-bg-elevated/80 px-2.5 py-0.5 text-[11px] font-medium text-fg transition-colors hover:border-amber-500/60 hover:text-amber-500 motion-reduce:transition-none sm:max-w-44"
                    >
                      {fav.title}
                    </a>
                  {/each}
                </div>
              </div>
            {/if}

            {#if bookmarksStore.recents.length > 0}
              <div class="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center">
                <span
                  class="shrink-0 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
                >
                  Terakhir
                </span>
                <div class="flex flex-wrap gap-1.5">
                  {#each bookmarksStore.recents.slice(0, 3) as rec (rec.slug)}
                    <a
                      href={rec.slug === 'index' ? '/docs/index' : `/docs/${rec.slug}`}
                      class="max-w-full truncate rounded-full border border-border bg-bg-elevated/80 px-2.5 py-0.5 text-[11px] text-fg-muted transition-colors hover:border-accent-strong hover:text-accent-strong motion-reduce:transition-none sm:max-w-44"
                    >
                      {rec.title}
                    </a>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
        {/if}

        <!-- Compact 2x2 capability cards (hidden on mobile); the desktop demo cursor drags these -->
        <div data-home-stagger class="mt-2 hidden max-w-lg grid-cols-2 gap-3 sm:grid">
          {#each CAPABILITIES as cap, i (cap.title)}
            <div
              bind:this={cardEls[i]}
              class={cn(
                'relative flex items-center gap-2.5 rounded-xl border bg-bg-elevated/75 px-3 py-2.5 backdrop-blur-xs',
                cardFx[i].lifted
                  ? 'z-20 scale-[1.04] border-accent-strong/60 shadow-xl'
                  : 'z-0 border-border/80 hover:border-border-strong'
              )}
              style={`transform: translate(${cardFx[i].x}px, ${cardFx[i].y}px) ${cardFx[i].lifted ? 'rotate(-1.5deg)' : ''}; transition: box-shadow 180ms ease, border-color 180ms ease;`}
            >
              <cap.icon class="size-4 shrink-0 text-accent-strong" />
              <div class="min-w-0">
                <div class="truncate text-xs font-semibold text-fg">{cap.title}</div>
                <div class="truncate text-[11px] text-fg-subtle">{cap.sub}</div>
              </div>
            </div>
          {/each}
        </div>
      </div>

      <!-- Right Column: Collections Panel (only inner list scrolls on mobile & desktop) -->
      <div
        data-home-panel
        class="hidden min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated/92 shadow-sm backdrop-blur-xs sm:flex lg:col-span-6 lg:h-[480px] lg:flex-none"
      >
        {@render collectionsPanel(false)}
      </div>
    </div>
  </UIContainer>

  <!-- Desktop: floating animated mini Knowledge Graph diagram popped from the Brain icon -->
  {#if graphPreview.visible}
    {#key graphPreview.runId}
      <div
        aria-hidden="true"
        class={cn(
          'pointer-events-none fixed z-[76] hidden w-64 -translate-x-1/2 -translate-y-full flex-col gap-2 rounded-2xl border border-pink-500/30 bg-bg-elevated/95 p-3 shadow-2xl backdrop-blur-md transition-all duration-300 ease-out lg:flex',
          graphPreview.open ? 'scale-100 opacity-100' : 'translate-y-[-92%] scale-90 opacity-0'
        )}
        style={`left: ${graphPreview.x}px; top: ${Math.max(185, graphPreview.y - 12)}px;`}
      >
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5 text-[11px] font-semibold text-fg">
            <LucideBrain class="size-3.5 text-pink-500" />
            <span>Graph View</span>
          </div>
          <span
            class="rounded-full bg-pink-500/12 px-1.5 py-0.5 font-mono text-[9px] font-medium text-pink-500"
          >
            Live Diagram
          </span>
        </div>

        <svg
          viewBox="0 0 220 120"
          class="h-28 w-full rounded-xl border border-border/70 bg-bg/75"
          fill="none"
        >
          <!-- Animated connecting edges -->
          <g stroke-linecap="round">
            <line
              x1="110"
              y1="60"
              x2="46"
              y2="32"
              stroke="#ec4899"
              stroke-opacity="0.7"
              stroke-width="1.5"
              class="home-graph-edge"
              style="animation-delay: 120ms"
            />
            <line
              x1="110"
              y1="60"
              x2="176"
              y2="28"
              stroke="#ff3e00"
              stroke-opacity="0.75"
              stroke-width="1.5"
              class="home-graph-edge"
              style="animation-delay: 240ms"
            />
            <line
              x1="110"
              y1="60"
              x2="180"
              y2="88"
              stroke="#38bdf8"
              stroke-opacity="0.7"
              stroke-width="1.5"
              class="home-graph-edge"
              style="animation-delay: 360ms"
            />
            <line
              x1="110"
              y1="60"
              x2="48"
              y2="92"
              stroke="#f59e0b"
              stroke-opacity="0.7"
              stroke-width="1.5"
              class="home-graph-edge"
              style="animation-delay: 480ms"
            />
            <line
              x1="46"
              y1="32"
              x2="176"
              y2="28"
              stroke="#a855f7"
              stroke-opacity="0.45"
              stroke-width="1.1"
              class="home-graph-edge"
              style="animation-delay: 640ms"
            />
            <line
              x1="176"
              y1="28"
              x2="180"
              y2="88"
              stroke="#38bdf8"
              stroke-opacity="0.45"
              stroke-width="1.1"
              class="home-graph-edge"
              style="animation-delay: 760ms"
            />
            <line
              x1="48"
              y1="92"
              x2="110"
              y2="104"
              stroke="#f59e0b"
              stroke-opacity="0.5"
              stroke-width="1.1"
              class="home-graph-edge"
              style="animation-delay: 860ms"
            />
            <line
              x1="110"
              y1="60"
              x2="110"
              y2="104"
              stroke="#ec4899"
              stroke-opacity="0.45"
              stroke-width="1.1"
              class="home-graph-edge"
              style="animation-delay: 920ms"
            />
          </g>

          <!-- Animated nodes popping in one-by-one -->
          <circle
            cx="110"
            cy="60"
            r="9"
            fill="#ff3e00"
            class="home-graph-node"
            style="animation-delay: 40ms"
          />
          <circle
            cx="110"
            cy="60"
            r="14"
            stroke="#ff3e00"
            stroke-opacity="0.35"
            stroke-width="1.5"
            class="home-graph-pulse"
          />
          <circle
            cx="46"
            cy="32"
            r="6"
            fill="#ec4899"
            class="home-graph-node"
            style="animation-delay: 200ms"
          />
          <circle
            cx="176"
            cy="28"
            r="6.5"
            fill="#a855f7"
            class="home-graph-node"
            style="animation-delay: 320ms"
          />
          <circle
            cx="180"
            cy="88"
            r="6"
            fill="#38bdf8"
            class="home-graph-node"
            style="animation-delay: 440ms"
          />
          <circle
            cx="48"
            cy="92"
            r="5.5"
            fill="#f59e0b"
            class="home-graph-node"
            style="animation-delay: 560ms"
          />
          <circle
            cx="110"
            cy="104"
            r="4.5"
            fill="#ec4899"
            class="home-graph-node"
            style="animation-delay: 720ms"
          />
        </svg>

        <div class="flex items-center justify-between text-[10px] text-fg-subtle">
          <span>6 catatan terhubung</span>
          <span class="font-mono text-pink-500">[[wikilinks]]</span>
        </div>
      </div>
    {/key}
  {/if}

  <!-- Desktop: HUGE circular opposite-theme reveal lens affecting real hero elements underneath -->
  {#if themeSpotlight.visible}
    <div
      aria-hidden="true"
      class="pointer-events-none fixed z-[75] hidden rounded-full border border-white/25 shadow-2xl lg:block"
      style={`left: ${themeSpotlight.x - 640}px; top: ${themeSpotlight.y - 640}px; width: 1280px; height: 1280px; backdrop-filter: invert(0.92) hue-rotate(180deg); -webkit-backdrop-filter: invert(0.92) hue-rotate(180deg); clip-path: circle(${themeSpotlight.open ? 50 : 0}% at 50% 50%); transition: clip-path 780ms cubic-bezier(0.22, 1, 0.36, 1);`}
    ></div>
  {/if}

  <!-- Desktop: instant crisp click ripple ring at exact cursor tip on every click -->
  {#if clickRipple.active}
    {#key clickRipple.id}
      <span
        aria-hidden="true"
        class="pointer-events-none fixed z-[79] hidden size-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-strong/85 bg-accent-strong/20 lg:block"
        style={`left: ${clickRipple.x + 2}px; top: ${clickRipple.y + 2}px; animation: home-cursor-ripple 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards;`}
      ></span>
    {/key}
  {/if}

  <!-- Desktop: neutral OS-style cursor (curved rAF trajectory, sits above all elements) -->
  <span
    aria-hidden="true"
    class="pointer-events-none fixed top-0 left-0 z-[80] hidden lg:block"
    style={`opacity: ${cursorState.visible ? 1 : 0}; transform-origin: top left; transition: opacity 280ms ease; transform: translate(${cursorState.x}px, ${cursorState.y}px) scale(${cursorState.clicking ? 0.86 : 1});`}
  >
    <LucideMousePointer2
      class="size-5 text-zinc-900 drop-shadow-[0_0_1.5px_rgba(255,255,255,0.95)] dark:text-white dark:drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
    />
  </span>

  <!-- Mobile: FAB that opens the collections bottom sheet -->
  <button
    type="button"
    data-home-fab
    aria-label="Buka daftar koleksi dokumen"
    aria-expanded={sheetOpen}
    onclick={() => (sheetOpen = true)}
    class="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 inline-flex size-14 cursor-pointer items-center justify-center rounded-full bg-accent-strong text-white shadow-xl active:scale-95 sm:hidden"
  >
    <span
      data-home-fab-ring
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 rounded-full bg-accent-strong/50"
    ></span>
    <LucideFolder class="relative size-6" />
    <span
      class="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full border-2 border-bg bg-fg px-1 text-[10px] leading-4 font-bold text-bg"
    >
      {collections.length}
    </span>
  </button>
</div>

{#if sheetOpen}
  <button
    type="button"
    aria-label="Tutup daftar koleksi"
    transition:fade={{ duration: 180 }}
    onclick={() => (sheetOpen = false)}
    class="fixed inset-0 z-50 cursor-default border-0 bg-black/50 p-0 backdrop-blur-[1px] sm:hidden"
  ></button>

  <div
    role="dialog"
    aria-modal="true"
    aria-label="Daftar koleksi dokumen"
    transition:fly={{ y: 520, duration: 340, easing: cubicOut }}
    class="fixed inset-x-0 bottom-0 z-[60] flex h-[74dvh] flex-col overflow-hidden rounded-t-2xl border-t border-border bg-bg-elevated pb-[env(safe-area-inset-bottom)] shadow-2xl sm:hidden"
  >
    <div class="flex shrink-0 justify-center pt-2">
      <span aria-hidden="true" class="h-1 w-10 rounded-full bg-border-strong"></span>
    </div>
    {@render collectionsPanel(true)}
  </div>
{/if}

{#snippet collectionsPanel(sheet: boolean)}
  <div
    class="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3 sm:gap-3 sm:px-5"
  >
    <div class="flex shrink-0 items-center gap-2">
      <h2 class="text-sm font-semibold whitespace-nowrap text-fg">
        Koleksi<span class="hidden sm:ml-1 sm:inline">Dokumen</span>
      </h2>
      <span
        class="hidden rounded-full border border-border bg-bg-muted px-2 py-0.5 text-[11px] font-medium text-fg-muted sm:inline"
      >
        {collections.length} • {totalPages} hal
      </span>
    </div>

    <div class="flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:gap-2">
      <div class="relative flex min-w-0 flex-1 items-center sm:max-w-48">
        <LucideSearch class="pointer-events-none absolute left-2.5 size-3.5 text-fg-subtle" />
        <input
          type="text"
          bind:value={filterQuery}
          placeholder="Cari..."
          aria-label="Cari judul koleksi dokumen"
          class="h-8 w-full min-w-0 rounded-lg border border-border bg-bg-muted/60 pr-7 pl-8 text-xs text-fg transition-colors placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none motion-reduce:transition-none"
        />
        {#if filterQuery}
          <button
            type="button"
            onclick={() => (filterQuery = '')}
            aria-label="Hapus pencarian"
            class="absolute right-1.5 cursor-pointer rounded p-0.5 text-fg-subtle transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
          >
            <LucideX class="size-3.5" />
          </button>
        {/if}
      </div>

      <UIButton
        variant="ghost"
        size="sm"
        ariaLabel="Tambah koleksi baru"
        title="Tambah koleksi baru"
        class="h-8 w-8 shrink-0 px-0 sm:w-auto sm:px-2.5"
        onclick={() => uiStore.openCollectionModal({ mode: 'create' })}
      >
        <LucidePlus class="size-3.5" />
        <span class="hidden sm:inline">Koleksi</span>
      </UIButton>

      {#if sheet}
        <button
          type="button"
          aria-label="Tutup daftar koleksi"
          onclick={() => (sheetOpen = false)}
          class="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
        >
          <LucideX class="size-4" />
        </button>
      {/if}
    </div>
  </div>

  <UIScrollArea class="min-h-0 flex-1 p-3">
    {#if collections.length === 0}
      <div class="px-4 py-12 text-center text-sm text-fg-muted">
        Belum ada subfolder koleksi di dalam <code>content/</code>.
      </div>
    {:else if filteredCollections.length === 0}
      <div class="px-4 py-12 text-center text-xs text-fg-muted">
        Tidak ada koleksi yang cocok dengan <strong>"{filterQuery}"</strong>.
      </div>
    {:else}
      <div class="space-y-2">
        {#each filteredCollections as col, i (col.id)}
          <div
            data-home-col
            in:fly|global={{
              y: sheet ? 18 : 0,
              duration: sheet ? 340 : 0,
              delay: sheet ? 90 + i * 55 : 0,
              easing: cubicOut
            }}
            class="group flex items-center justify-between gap-2 rounded-xl border border-transparent bg-bg-muted/40 p-4 transition-all duration-150 hover:border-accent-strong/50 hover:bg-bg-muted motion-reduce:transition-none"
          >
            <a href={col.href} class="flex min-w-0 flex-1 items-start gap-3.5">
              <div
                class={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                  !col.color && 'bg-accent-soft text-accent-strong'
                )}
                style={col.color
                  ? `background-color: color-mix(in srgb, ${col.color} 15%, transparent); color: ${col.color};`
                  : undefined}
              >
                {#if col.icon?.startsWith('lucide:')}
                  <span
                    class="size-5 bg-current"
                    style={`-webkit-mask-image:url('/api/icons/lucide/${col.icon.slice(7)}');mask-image:url('/api/icons/lucide/${col.icon.slice(7)}');-webkit-mask-position:center;mask-position:center;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:contain;mask-size:contain;`}
                    aria-hidden="true"
                  ></span>
                {:else if col.icon?.startsWith('devicon:')}
                  <img
                    src={`/api/icons/devicon/${col.icon.slice(8)}`}
                    alt=""
                    width="20"
                    height="20"
                    loading="lazy"
                    class="size-5 object-contain"
                  />
                {:else}
                  <LucideFolder class="size-5" />
                {/if}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <h3
                    class="truncate text-sm font-semibold text-fg transition-colors group-hover:text-accent-strong"
                  >
                    {col.title}
                  </h3>
                  <span
                    class={cn(
                      'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium',
                      !col.color && 'border-border bg-bg text-fg-subtle'
                    )}
                    style={col.color
                      ? `border-color: color-mix(in srgb, ${col.color} 35%, transparent); background-color: color-mix(in srgb, ${col.color} 12%, transparent); color: ${col.color};`
                      : undefined}
                  >
                    {col.pageCount} hal
                  </span>
                </div>
                <p class="mt-0.5 truncate font-mono text-[11px] text-fg-subtle">
                  content/{col.id}/
                </p>
                {#if col.description}
                  <p class="mt-1 line-clamp-1 text-xs text-fg-muted">{col.description}</p>
                {/if}
              </div>
            </a>

            <div class="flex shrink-0 items-center gap-1">
              <a
                href={`/api/collections/${encodeURIComponent(col.id)}/export`}
                download={`${col.id}.zip`}
                title={`Ekspor ${col.title} (.zip)`}
                aria-label={`Ekspor koleksi ${col.title} ke ZIP`}
                class="hidden size-7 cursor-pointer items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-bg hover:text-accent-strong group-hover:flex motion-reduce:transition-none"
              >
                <LucideDownload class="size-3.5" />
              </a>

              <button
                type="button"
                title="Edit / Hapus Koleksi"
                aria-label={`Kelola koleksi ${col.title}`}
                onclick={() =>
                  uiStore.openCollectionModal({
                    mode: 'edit',
                    collection: {
                      id: col.id,
                      title: col.title,
                      description: col.description,
                      icon: col.icon,
                      color: col.color,
                      pageCount: col.pageCount
                    }
                  })}
                class="hidden size-7 cursor-pointer items-center justify-center rounded-lg text-fg-subtle transition-colors hover:bg-bg hover:text-fg group-hover:flex motion-reduce:transition-none"
              >
                <LucidePencil class="size-3.5" />
              </button>

              <a
                href={col.href}
                aria-label={`Buka ${col.title}`}
                class="flex size-7 items-center justify-center text-fg-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent-strong motion-reduce:transition-none"
              >
                <LucideArrowRight class="size-4" />
              </a>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </UIScrollArea>
{/snippet}

<style>
  @keyframes home-cursor-ripple {
    0% {
      transform: translate(-50%, -50%) scale(0.25);
      opacity: 0.9;
    }
    100% {
      transform: translate(-50%, -50%) scale(1.9);
      opacity: 0;
    }
  }

  .home-graph-edge {
    stroke-dasharray: 180;
    stroke-dashoffset: 180;
    animation: home-graph-draw 560ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .home-graph-node {
    transform-box: fill-box;
    transform-origin: center;
    opacity: 0;
    transform: scale(0.2);
    animation: home-graph-pop 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .home-graph-pulse {
    transform-box: fill-box;
    transform-origin: center;
    animation: home-graph-ring 1.6s ease-out infinite;
  }

  @keyframes home-graph-draw {
    to {
      stroke-dashoffset: 0;
    }
  }

  @keyframes home-graph-pop {
    0% {
      opacity: 0;
      transform: scale(0.2);
    }
    70% {
      opacity: 1;
      transform: scale(1.15);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes home-graph-ring {
    0% {
      transform: scale(0.9);
      opacity: 0.65;
    }
    100% {
      transform: scale(1.6);
      opacity: 0;
    }
  }
</style>
