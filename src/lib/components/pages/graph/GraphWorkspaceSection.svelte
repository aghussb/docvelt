<script lang="ts">
  import { goto } from '$app/navigation'
  import { page } from '$app/state'
  import { fade, slide } from 'svelte/transition'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideBrain from '$lib/components/icons/lucide/LucideBrain.svelte'
  import LucideCheck from '$lib/components/icons/lucide/LucideCheck.svelte'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideGitBranch from '$lib/components/icons/lucide/LucideGitBranch.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideRotateCcw from '$lib/components/icons/lucide/LucideRotateCcw.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import type { DocGraphData, DocGraphTreeNode } from '$lib/types/docs'
  import { cn } from '$lib/utils/cn'
  import { fuzzyFilter } from '$lib/utils/fuzzy'

  let { graph }: { graph: DocGraphData } = $props()

  type ViewMode = 'force' | 'mindmap'

  let viewMode = $state<ViewMode>('force')
  let selectedCollection = $state<string>('all')
  let showStructureEdges = $state(true)
  let mobilePanelOpen = $state(false)
  let comboOpen = $state(false)
  let desktopComboOpen = $state(false)
  let comboQuery = $state('')
  let chartEl = $state<HTMLDivElement | null>(null)
  let isLoadingChart = $state(true)

  const selectedCollectionName = $derived(
    selectedCollection === 'all'
      ? 'Semua Koleksi'
      : (graph.categories.find((c) => c.id === selectedCollection)?.name ?? 'Koleksi')
  )

  const fromParam = $derived.by(() => {
    const raw = page.url.searchParams.get('from') ?? ''
    return raw.startsWith('/docs/') ? raw : null
  })
  const backHref = $derived(fromParam ?? uiStore.lastDocPath)
  const backLabel = $derived(
    fromParam && fromParam !== uiStore.lastDocPath
      ? 'Kembali'
      : uiStore.lastDocTitle
        ? `Kembali`
        : 'Kembali'
  )

  const filteredCategories = $derived(
    comboQuery.trim()
      ? fuzzyFilter(graph.categories, comboQuery, (c) => `${c.name} ${c.id}`)
      : graph.categories
  )

  function closeMobilePanel() {
    mobilePanelOpen = false
    comboOpen = false
    comboQuery = ''
  }

  function closeDesktopCombo() {
    desktopComboOpen = false
    comboQuery = ''
  }

  function selectMobileCollection(id: string) {
    selectedCollection = id
    comboOpen = false
    desktopComboOpen = false
    comboQuery = ''
  }

  function attachDesktopComboOutside(node: HTMLElement) {
    const onPointerDown = (e: PointerEvent) => {
      if (desktopComboOpen && !node.contains(e.target as Node)) {
        closeDesktopCombo()
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }

  const PALETTE_DARK = ['#f472b6', '#ff6b3d', '#38bdf8', '#34d399', '#a78bfa', '#fbbf24']
  const PALETTE_LIGHT = ['#db2777', '#e03700', '#0284c7', '#059669', '#7c3aed', '#d97706']

  const filteredNodes = $derived(
    selectedCollection === 'all'
      ? graph.nodes
      : graph.nodes.filter((n) => n.collection === selectedCollection)
  )

  const filteredNodeIds = $derived(new Set(filteredNodes.map((n) => n.id)))

  const filteredEdges = $derived(
    graph.edges.filter((e) => {
      if (!filteredNodeIds.has(e.source) || !filteredNodeIds.has(e.target)) return false
      if (!showStructureEdges && e.type === 'structure') return false
      return true
    })
  )

  const filteredTreeRoot = $derived.by((): DocGraphTreeNode => {
    if (selectedCollection === 'all') return graph.treeRoot
    const match = graph.treeRoot.children?.find((c) => c.collection === selectedCollection)
    return match ?? graph.treeRoot
  })

  interface ZrElement {
    type?: string
    silent?: boolean
    parent?: ZrElement
    stopAnimation?: () => void
    animateTo?: (
      target: Record<string, unknown>,
      cfgOrDuration?: number | Record<string, unknown>,
      easing?: string
    ) => void
    [key: string]: unknown
  }

  let chartInstance: {
    setOption: (option: Record<string, unknown>, notMerge?: boolean) => void
    resize: () => void
    dispose: () => void
    on: (eventName: string, handler: (params: Record<string, unknown>) => void) => void
    dispatchAction: (payload: Record<string, unknown>) => void
    getZr: () => {
      storage: { getDisplayList: () => ZrElement[] }
    }
  } | null = null

  // Maps nodeId -> array of adjacent edge indices so hovering a node highlights all its connected edges
  let adjacentEdgesByNodeId = new Map<string, number[]>()
  let edgeStyleByIndex = new Map<number, { vivid: string; muted: string; width: number }>()
  let hoverTimer: ReturnType<typeof setTimeout> | null = null
  let replayTimer: ReturnType<typeof setTimeout> | null = null
  let activeEdgeIndices: number[] = []
  let activeNodeIdx: number | null = null
  let isDraggingNode = false
  let draggedNode: { idx: number; id: string } | null = null

  function stopReplay() {
    if (replayTimer) {
      clearTimeout(replayTimer)
      replayTimer = null
    }
  }

  function getEdgeMeta(el: ZrElement): { dataType?: string; dataIndex?: number } | undefined {
    const readFrom = (target: ZrElement | undefined) => {
      if (!target) return undefined
      for (const key of Object.keys(target)) {
        if (key.startsWith('__ec_inner_')) {
          const meta = target[key] as { dataType?: string; dataIndex?: number } | undefined
          if (meta?.dataType === 'edge' && typeof meta.dataIndex === 'number') {
            return meta
          }
        }
      }
      return undefined
    }
    return readFrom(el) ?? readFrom(el.parent)
  }

  function isLineElement(el: ZrElement): boolean {
    return (
      el.type === 'ec-line' ||
      el.type === 'line' ||
      el.type === 'bezier-curve' ||
      el.type === 'polyline'
    )
  }

  function getEdgeElementMap(): Map<number, ZrElement> {
    const map = new Map<number, ZrElement>()
    if (!chartInstance) return map
    try {
      const list = chartInstance.getZr().storage.getDisplayList()
      for (const el of list) {
        if (!isLineElement(el)) continue
        const meta = getEdgeMeta(el)
        if (meta && typeof meta.dataIndex === 'number') {
          map.set(meta.dataIndex, el)
        }
      }
    } catch {
      // ignore if chart already disposed
    }
    return map
  }

  function silenceAllEdges() {
    if (!chartInstance) return
    try {
      const list = chartInstance.getZr().storage.getDisplayList()
      for (const el of list) {
        if (isLineElement(el) || getEdgeMeta(el)) {
          el.silent = true
        }
      }
    } catch {
      // ignore if chart already disposed
    }
  }

  function attachLegendDragScroll(node: HTMLDivElement) {
    let isDown = false
    let startX = 0
    let startScrollLeft = 0
    let moved = false

    const onPointerDown = (e: PointerEvent) => {
      isDown = true
      moved = false
      startX = e.clientX
      startScrollLeft = node.scrollLeft
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isDown) return
      const dx = e.clientX - startX
      if (Math.abs(dx) > 4) moved = true
      node.scrollLeft = startScrollLeft - dx
    }

    const onPointerUp = () => {
      isDown = false
    }

    const onClickCapture = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault()
        e.stopPropagation()
        moved = false
      }
    }

    node.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    node.addEventListener('click', onClickCapture, true)

    return () => {
      node.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      node.removeEventListener('click', onClickCapture, true)
    }
  }

  function truncateLabel(text: string, maxLen = 28): string {
    return text.length > maxLen ? `${text.slice(0, maxLen - 1).trimEnd()}…` : text
  }

  function buildOption(
    visibleLimit?: number,
    treeDepthOverride?: number,
    preserveRoam = false
  ): Record<string, unknown> {
    const isDark = themeStore.mode === 'dark'
    const palette = isDark ? PALETTE_DARK : PALETTE_LIGHT
    const textColor = isDark ? '#f4f4f5' : '#18181b'
    const subtleColor = isDark ? '#a1a1aa' : '#52525b'
    const mutedLineColor = isDark ? 'rgba(161, 161, 170, 0.24)' : 'rgba(113, 113, 122, 0.26)'
    const tooltipBg = isDark ? 'rgba(24, 24, 27, 0.96)' : 'rgba(255, 255, 255, 0.96)'
    const borderColor = isDark ? '#3f3f46' : '#e4e4e7'

    if (viewMode === 'mindmap') {
      const colorTree = (node: DocGraphTreeNode, depth = 0): Record<string, unknown> => {
        const catIdx = Math.max(
          0,
          graph.categories.findIndex((c) => c.id === node.collection)
        )
        const color =
          depth === 0 ? (isDark ? '#f472b6' : '#db2777') : palette[catIdx % palette.length]
        return {
          name: truncateLabel(node.name, 34),
          fullName: node.name,
          href: node.href,
          itemStyle: {
            color,
            borderColor: isDark ? '#18181b' : '#ffffff',
            borderWidth: 1.5
          },
          children: node.children?.map((child) => colorTree(child, depth + 1))
        }
      }

      return {
        backgroundColor: 'transparent',
        stateAnimation: { duration: 260, easing: 'cubicOut' },
        tooltip: {
          trigger: 'item',
          triggerOn: 'mousemove',
          backgroundColor: tooltipBg,
          borderColor,
          textStyle: { color: textColor, fontSize: 12 },
          formatter: (params: { name?: string; data?: { fullName?: string; href?: string } }) => {
            const label = params.data?.fullName ?? params.name ?? ''
            const hint = params.data?.href
              ? `<div style="color:${subtleColor};font-size:11px;margin-top:2px;">Klik untuk membuka dokumen</div>`
              : ''
            return `<div style="font-weight:600">${label}</div>${hint}`
          }
        },
        series: [
          {
            type: 'tree',
            data: [colorTree(filteredTreeRoot)],
            top: '6%',
            left: '6%',
            bottom: '6%',
            right: '18%',
            layout: 'orthogonal',
            orient: 'LR',
            roam: true,
            roamTrigger: 'global',
            symbol: 'circle',
            symbolSize: 8,
            initialTreeDepth: typeof treeDepthOverride === 'number' ? treeDepthOverride : 2,
            expandAndCollapse: true,
            lineStyle: {
              color: mutedLineColor,
              width: 1.4,
              curveness: 0.45
            },
            label: {
              position: 'left',
              verticalAlign: 'middle',
              align: 'right',
              fontSize: 12,
              color: textColor,
              backgroundColor: 'transparent'
            },
            leaves: {
              label: {
                position: 'right',
                verticalAlign: 'middle',
                align: 'left',
                fontSize: 11.5,
                color: subtleColor
              }
            },
            emphasis: {
              focus: 'descendant',
              lineStyle: {
                color: isDark ? '#f472b6' : '#db2777',
                width: 2
              }
            },
            animationDuration: 720,
            animationDurationUpdate: 820,
            animationEasing: 'cubicOut',
            animationEasingUpdate: 'cubicOut'
          }
        ]
      }
    }

    // Force Graph mode (clean Obsidian-style: straight muted gray lines, full vivid color on hover)
    const categoryIndexMap = new Map(graph.categories.map((c, idx) => [c.id, idx]))
    const isDense = filteredNodes.length > 100

    // Sort by collection hub + degree so replay animation blooms outward from core like Obsidian
    const orderedNodes =
      typeof visibleLimit === 'number'
        ? [...filteredNodes]
            .sort((a, b) => {
              if (a.isCollection !== b.isCollection) return a.isCollection ? -1 : 1
              return b.degree - a.degree
            })
            .slice(0, visibleLimit)
        : filteredNodes

    const visibleIds = new Set(orderedNodes.map((n) => n.id))
    const visibleEdges =
      typeof visibleLimit === 'number'
        ? filteredEdges.filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
        : filteredEdges

    const nodes = orderedNodes.map((n) => {
      const catIdx = categoryIndexMap.get(n.collection) ?? 0
      const baseSize = isDense
        ? n.isCollection
          ? 16
          : 3.5 + Math.min(8, n.degree * 0.55)
        : n.isCollection
          ? 22
          : 7 + Math.min(12, n.degree * 1.6)
      return {
        id: n.id,
        name: truncateLabel(n.title, n.isCollection ? 32 : 26),
        fullTitle: n.title,
        href: n.href,
        category: catIdx,
        symbolSize: baseSize,
        degree: n.degree,
        value: n.id,
        label: {
          show: n.isCollection || filteredNodes.length <= 16,
          position: 'bottom',
          distance: 6,
          fontSize: n.isCollection ? 12 : 10.5,
          fontWeight: n.isCollection ? 600 : 400,
          color: n.isCollection ? textColor : subtleColor
        },
        emphasis: {
          focus: 'adjacency',
          scale: isDense ? 1.8 : 1.25,
          label: {
            show: true,
            fontSize: 12,
            fontWeight: 600,
            color: textColor
          }
        }
      }
    })

    const adjMap = new Map<string, number[]>()
    const styleMap = new Map<number, { vivid: string; muted: string; width: number }>()
    const addAdj = (id: string, edgeIdx: number) => {
      const list = adjMap.get(id)
      if (list) list.push(edgeIdx)
      else adjMap.set(id, [edgeIdx])
    }

    const links = visibleEdges.map((e, edgeIdx) => {
      addAdj(e.source, edgeIdx)
      addAdj(e.target, edgeIdx)

      const vividColor =
        e.type === 'wiki'
          ? isDark
            ? '#f472b6'
            : '#db2777'
          : e.type === 'relative'
            ? isDark
              ? '#ff6b3d'
              : '#e03700'
            : isDark
              ? '#e4e4e7'
              : '#3f3f46'

      const emphasisWidth = e.type === 'structure' ? 1.5 : 2
      styleMap.set(edgeIdx, { vivid: vividColor, muted: mutedLineColor, width: emphasisWidth })

      return {
        source: e.source,
        target: e.target,
        silent: true,
        tooltip: { show: false },
        lineStyle: {
          color: mutedLineColor,
          width: 1,
          opacity: 0.72,
          curveness: 0
        },
        emphasis: {
          focus: 'none',
          lineStyle: {
            color: vividColor,
            width: emphasisWidth,
            opacity: 1
          }
        }
      }
    })

    adjacentEdgesByNodeId = adjMap
    edgeStyleByIndex = styleMap

    const isMobile = (chartEl?.clientWidth ?? 1024) < 640

    return {
      backgroundColor: 'transparent',
      color: palette,
      stateAnimation: { duration: 360, easing: 'cubicOut' },
      tooltip: {
        trigger: 'item',
        showDelay: 160,
        hideDelay: 80,
        backgroundColor: tooltipBg,
        borderColor,
        textStyle: { color: textColor, fontSize: 12 },
        formatter: (params: {
          dataType?: string
          name?: string
          data?: { fullTitle?: string; value?: string; degree?: number }
        }) => {
          if (params.dataType !== 'node') return ''
          const title = params.data?.fullTitle ?? params.name ?? ''
          const slug = params.data?.value ?? ''
          const deg = params.data?.degree ?? 0
          return `<div>
            <div style="font-weight:600">${title}</div>
            <div style="color:${subtleColor};font-size:11px;font-family:monospace;margin-top:2px">${slug}</div>
            <div style="color:${subtleColor};font-size:11px;margin-top:4px">${deg} relasi • Klik untuk buka</div>
          </div>`
        }
      },
      legend: [
        {
          show: !isMobile,
          bottom: 14,
          left: 'center',
          data: graph.categories.map((c) => c.name),
          textStyle: { color: subtleColor, fontSize: 12 },
          itemWidth: 10,
          itemHeight: 10
        }
      ],
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          roamTrigger: 'global',
          draggable: true,
          ...(preserveRoam ? {} : { zoom: isMobile ? 0.55 : 1 }),
          data: nodes,
          links,
          categories: graph.categories.map((c) => ({ name: c.name })),
          labelLayout: {
            hideOverlap: true
          },
          force: {
            repulsion: isDense
              ? isMobile
                ? 85
                : 135
              : isMobile
                ? 200
                : filteredNodes.length > 25
                  ? 520
                  : 340,
            edgeLength: isDense
              ? isMobile
                ? [22, 52]
                : [34, 88]
              : isMobile
                ? [42, 85]
                : [95, 175],
            gravity: isDense ? 0.14 : isMobile ? 0.14 : 0.055,
            friction: isDense ? 0.08 : 0.16,
            layoutAnimation: true
          },
          emphasis: {
            focus: 'none'
          },
          blur: {
            itemStyle: {
              opacity: 0.16
            },
            lineStyle: {
              opacity: 0.06
            },
            label: {
              opacity: 0.12
            }
          },
          itemStyle: {
            borderColor: isDark ? '#18181b' : '#ffffff',
            borderWidth: isDense ? 0.6 : 1.5
          },
          lineStyle: {
            curveness: 0,
            width: isDense ? 0.65 : 1,
            opacity: isDense ? 0.45 : 0.72
          },
          animation: true,
          animationDuration: 900,
          animationEasing: 'cubicOut',
          animationDurationUpdate: 1000,
          animationEasingUpdate: 'cubicOut'
        }
      ]
    }
  }

  function animateNewlyRevealed(prevNodeIdx: number, prevEdgeIdx: number, isDense: boolean) {
    if (!chartInstance) return
    const targetEdgeOpacity = isDense ? 0.45 : 0.72
    try {
      const list = chartInstance.getZr().storage.getDisplayList()
      for (const el of list) {
        if (typeof el.animateTo !== 'function') continue
        const style = el.style as { opacity?: number } | undefined

        if (isLineElement(el)) {
          const meta = getEdgeMeta(el)
          if (meta && typeof meta.dataIndex === 'number' && meta.dataIndex >= prevEdgeIdx) {
            el.stopAnimation?.()
            if (style) style.opacity = 0
            el.animateTo(
              { style: { opacity: targetEdgeOpacity } },
              { duration: 1150, easing: 'cubicOut' }
            )
          }
          continue
        }

        // Fade-in + gentle scale-in for newly appearing node circles
        if (el.type === 'circle') {
          let isNewNode = false
          for (const key of Object.keys(el)) {
            if (!key.startsWith('__ec_inner_')) continue
            const meta = el[key] as { dataType?: string; dataIndex?: number } | undefined
            if (meta?.dataType === 'node' && typeof meta.dataIndex === 'number') {
              isNewNode = meta.dataIndex >= prevNodeIdx
              break
            }
          }
          if (isNewNode) {
            el.stopAnimation?.()
            if (style) style.opacity = 0
            el.scaleX = 0.15
            el.scaleY = 0.15
            el.animateTo(
              { style: { opacity: 1 }, scaleX: 1, scaleY: 1 },
              { duration: 1200, easing: 'cubicOut' }
            )
          }
        }
      }
    } catch {
      // ignore if chart already disposed
    }
  }

  function animateTreeWave() {
    if (!chartInstance) return
    try {
      const list = chartInstance
        .getZr()
        .storage.getDisplayList()
        .filter((el) => typeof el.animateTo === 'function' && el.style)

      // Fisher-Yates shuffle so Mind Map nodes/branches appear one-by-one randomly
      const shuffled = [...list]
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const tmp = shuffled[i]
        shuffled[i] = shuffled[j]
        shuffled[j] = tmp
      }

      const maxTotalSpreadMs = Math.min(3600, Math.max(1600, shuffled.length * 45))
      const stepMs = shuffled.length > 1 ? maxTotalSpreadMs / (shuffled.length - 1) : 0

      shuffled.forEach((el, idx) => {
        const style = el.style as { opacity?: number } | undefined
        if (!style || typeof el.animateTo !== 'function') return
        const targetOpacity = typeof style.opacity === 'number' ? style.opacity : 1
        const delay = Math.round(idx * stepMs)
        el.stopAnimation?.()
        style.opacity = 0
        el.animateTo(
          { style: { opacity: targetOpacity } },
          { duration: 680, delay, easing: 'cubicOut' }
        )
      })
    } catch {
      // ignore if chart already disposed
    }
  }

  function resetView() {
    if (!chartInstance) return
    stopReplay()

    if (viewMode === 'mindmap') {
      // Render tree ONCE (zero blink/teardown) then stagger fade-in left-to-right
      chartInstance.setOption(buildOption(), true)
      requestAnimationFrame(() => {
        animateTreeWave()
      })
      return
    }

    if (viewMode !== 'force') {
      chartInstance.setOption(buildOption(), true)
      return
    }

    // Slow, dreamy Obsidian-style timelapse replay (~10-20s) that preserves live zoom/pan
    const total = filteredNodes.length
    const isDense = total > 100
    const steps = Math.min(90, Math.max(20, Math.ceil(total / 6.5)))
    const totalDurationMs = Math.max(10000, Math.min(20000, total * 34))
    const stepDelay = Math.max(185, Math.min(340, Math.round(totalDurationMs / steps)))

    let currentStep = 1
    let prevNodeCount = 0
    let prevEdgeCount = 0

    const tick = () => {
      if (!chartInstance) return
      const progress = currentStep / steps
      // Gentle ease-in-out curve so core opens slowly, blooms smoothly, and settles softly
      const eased =
        progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2
      const limit = currentStep >= steps ? total : Math.max(1, Math.round(1 + (total - 1) * eased))

      // preserveRoam = true after step 1 so user can scroll zoom in/out & pan during replay
      const opt = buildOption(limit, undefined, currentStep > 1)
      const nextSeries = (opt.series as Array<{ data?: unknown[]; links?: unknown[] }>)[0]
      const nextNodeCount = nextSeries?.data?.length ?? limit
      const nextEdgeCount = nextSeries?.links?.length ?? 0

      chartInstance.setOption(opt, currentStep === 1)
      silenceAllEdges()

      const fromNode = prevNodeCount
      const fromEdge = prevEdgeCount
      prevNodeCount = nextNodeCount
      prevEdgeCount = nextEdgeCount

      requestAnimationFrame(() => {
        animateNewlyRevealed(fromNode, fromEdge, isDense)
      })

      if (currentStep < steps) {
        currentStep += 1
        replayTimer = setTimeout(tick, stepDelay)
      } else {
        replayTimer = null
      }
    }

    tick()
  }

  $effect(() => {
    const el = chartEl
    if (!el) return

    let disposed = false
    let resizeObserver: ResizeObserver | null = null
    let cleanupListeners: (() => void) | null = null

    void (async () => {
      const [echartsCore, charts, components, renderers] = await Promise.all([
        import('echarts/core'),
        import('echarts/charts'),
        import('echarts/components'),
        import('echarts/renderers')
      ])
      if (disposed || !chartEl) return

      echartsCore.use([
        charts.GraphChart,
        charts.TreeChart,
        components.TooltipComponent,
        components.LegendComponent,
        renderers.CanvasRenderer
      ])

      const instance = echartsCore.init(chartEl)
      chartInstance = instance as unknown as typeof chartInstance
      isLoadingChart = false

      instance.setOption(buildOption(), true)
      silenceAllEdges()

      const applyNodeHighlight = (nodeIdx: number, nodeId: string) => {
        if (disposed || !chartInstance) return
        const edgeIndices = adjacentEdgesByNodeId.get(nodeId) ?? []
        const activeSet = new Set(edgeIndices)
        activeNodeIdx = nodeIdx
        activeEdgeIndices = edgeIndices

        const elMap = getEdgeElementMap()
        for (const [idx, el] of elMap.entries()) {
          const info = edgeStyleByIndex.get(idx)
          if (!info || typeof el.animateTo !== 'function') continue
          el.stopAnimation?.()
          if (activeSet.has(idx)) {
            el.animateTo(
              { style: { stroke: info.vivid, opacity: 1, lineWidth: info.width } },
              { duration: 320, easing: 'cubicOut' }
            )
          } else {
            el.animateTo(
              { style: { stroke: info.muted, opacity: 0.08, lineWidth: 1 } },
              { duration: 240, easing: 'cubicOut' }
            )
          }
        }
      }

      const clearActiveHover = () => {
        if (hoverTimer) {
          clearTimeout(hoverTimer)
          hoverTimer = null
        }
        const elMap = getEdgeElementMap()
        for (const [idx, el] of elMap.entries()) {
          const info = edgeStyleByIndex.get(idx)
          if (!info || typeof el.animateTo !== 'function') continue
          el.stopAnimation?.()
          el.animateTo(
            { style: { stroke: info.muted, opacity: 0.72, lineWidth: 1 } },
            { duration: 240, easing: 'cubicOut' }
          )
        }
        activeEdgeIndices = []
        if (chartInstance && activeNodeIdx !== null) {
          chartInstance.dispatchAction({
            type: 'downplay',
            seriesIndex: 0,
            dataType: 'node',
            dataIndex: activeNodeIdx
          })
          activeNodeIdx = null
        }
      }

      instance.on('rendered', () => {
        if (viewMode === 'force') silenceAllEdges()
      })

      instance.on('mousedown', (params: Record<string, unknown>) => {
        if (viewMode !== 'force') return
        if (params.dataType !== 'node') return
        const nodeIdx = typeof params.dataIndex === 'number' ? params.dataIndex : null
        const nodeData = params.data as { id?: string } | undefined
        const nodeId = nodeData?.id
        if (nodeIdx === null || !nodeId) return

        isDraggingNode = true
        draggedNode = { idx: nodeIdx, id: nodeId }
        if (hoverTimer) {
          clearTimeout(hoverTimer)
          hoverTimer = null
        }
        applyNodeHighlight(nodeIdx, nodeId)
      })

      const onWindowMouseUp = () => {
        if (!isDraggingNode) return
        isDraggingNode = false
        draggedNode = null
        clearActiveHover()
      }
      window.addEventListener('mouseup', onWindowMouseUp)

      instance.on('mouseover', (params: Record<string, unknown>) => {
        if (viewMode !== 'force') return
        if (isDraggingNode) return
        if (params.dataType !== 'node') return
        const nodeIdx = typeof params.dataIndex === 'number' ? params.dataIndex : null
        const nodeData = params.data as { id?: string } | undefined
        const nodeId = nodeData?.id
        if (nodeIdx === null || !nodeId) return

        clearActiveHover()
        hoverTimer = setTimeout(() => {
          applyNodeHighlight(nodeIdx, nodeId)
        }, 120)
      })

      instance.on('mouseout', (params: Record<string, unknown>) => {
        if (viewMode !== 'force') return
        if (isDraggingNode && draggedNode) {
          const locked = draggedNode
          requestAnimationFrame(() => {
            if (!isDraggingNode || !chartInstance) return
            chartInstance.dispatchAction({
              type: 'highlight',
              seriesIndex: 0,
              dataType: 'node',
              dataIndex: locked.idx
            })
            applyNodeHighlight(locked.idx, locked.id)
          })
          return
        }
        if (params.dataType !== 'node') return
        clearActiveHover()
      })

      instance.on('click', (params: Record<string, unknown>) => {
        const data = params.data as { href?: string } | undefined
        if (data?.href) {
          void goto(data.href)
        }
      })

      resizeObserver = new ResizeObserver(() => {
        instance.resize()
      })
      resizeObserver.observe(chartEl)

      cleanupListeners = () => {
        window.removeEventListener('mouseup', onWindowMouseUp)
      }
    })()

    return () => {
      disposed = true
      stopReplay()
      if (hoverTimer) {
        clearTimeout(hoverTimer)
        hoverTimer = null
      }
      cleanupListeners?.()
      resizeObserver?.disconnect()
      chartInstance?.dispose()
      chartInstance = null
    }
  })

  $effect(() => {
    // Reactively update option whenever filters, mode, or theme change
    const _mode = viewMode
    const _col = selectedCollection
    const _struct = showStructureEdges
    const _theme = themeStore.mode
    if (chartInstance) {
      stopReplay()
      chartInstance.setOption(buildOption(), true)
    }
  })
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape') {
      if (desktopComboOpen) closeDesktopCombo()
      if (mobilePanelOpen) closeMobilePanel()
    }
  }}
/>

<div class="relative flex h-[calc(100dvh-4rem)] w-full flex-col overflow-hidden bg-bg">
  <!-- Desktop Controls Toolbar (hidden on mobile; mobile uses unified bottom bar) -->
  <div
    class="relative z-30 hidden items-center justify-between gap-3 border-b border-border bg-bg/90 px-6 py-2.5 backdrop-blur-xs sm:flex sm:flex-wrap"
  >
    <div class="flex items-center gap-3">
      <div
        class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-pink-500/12 text-pink-500"
      >
        <LucideBrain class="size-4" />
      </div>
      <div>
        <h1 class="text-sm font-semibold text-fg">Graph &amp; Mind Map</h1>
        <p class="text-[11px] text-fg-subtle">
          {filteredNodes.length} node • {filteredEdges.length} relasi • Klik node untuk membuka
        </p>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      {#if backHref}
        <a
          href={backHref}
          title={uiStore.lastDocTitle ? `Kembali ke ${uiStore.lastDocTitle}` : 'Kembali ke dokumen'}
          aria-label={uiStore.lastDocTitle
            ? `Kembali ke ${uiStore.lastDocTitle}`
            : 'Kembali ke dokumen'}
          class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-bg px-2.5 text-xs font-medium text-fg-muted transition-colors hover:border-border-strong hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
        >
          <LucideArrowLeft class="size-3.5 shrink-0" />
          <span>{backLabel}</span>
        </a>
      {/if}

      <!-- Mode Toggle (desktop: Graph, Mind Map) -->
      <div
        role="group"
        aria-label="Mode visualisasi"
        class="inline-flex h-8 shrink-0 items-center rounded-lg border border-border bg-bg-muted/70 p-0.5"
      >
        {#each [{ id: 'force', label: 'Graph' }, { id: 'mindmap', label: 'Mind Map' }] as mode (mode.id)}
          <button
            type="button"
            onclick={() => (viewMode = mode.id as ViewMode)}
            class={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors motion-reduce:transition-none',
              viewMode === mode.id ? 'bg-bg text-pink-500 shadow-xs' : 'text-fg-muted hover:text-fg'
            )}
          >
            {#if mode.id === 'force'}
              <LucideBrain class="size-3.5" />
            {:else if mode.id === 'mindmap'}
              <LucideGitBranch class="size-3.5" />
            {/if}
            <span>{mode.label}</span>
          </button>
        {/each}
      </div>

      <!-- Collection Filter (Floating Combobox with Fuzzy Search) -->
      <div class="relative" {@attach attachDesktopComboOutside}>
        <button
          type="button"
          onclick={() => {
            desktopComboOpen = !desktopComboOpen
            if (!desktopComboOpen) comboQuery = ''
          }}
          aria-haspopup="listbox"
          aria-expanded={desktopComboOpen}
          aria-label="Filter koleksi dokumen"
          class={cn(
            'inline-flex h-8 max-w-52 cursor-pointer items-center justify-between gap-2 rounded-lg border bg-bg px-2.5 text-xs font-medium text-fg transition-colors hover:border-border-strong motion-reduce:transition-none',
            desktopComboOpen ? 'border-pink-500/60' : 'border-border'
          )}
        >
          <span class="flex min-w-0 items-center gap-1.5">
            <LucideFolder class="size-3.5 shrink-0 text-pink-500" />
            <span class="truncate">
              {selectedCollection === 'all'
                ? `Semua (${graph.categories.length})`
                : selectedCollectionName}
            </span>
          </span>
          <LucideChevronDown
            class={cn(
              'size-3.5 shrink-0 text-fg-subtle transition-transform duration-200 motion-reduce:transition-none',
              desktopComboOpen && 'rotate-180'
            )}
          />
        </button>

        {#if desktopComboOpen}
          <div
            transition:fade={{ duration: 120 }}
            role="listbox"
            aria-label="Pilih koleksi dokumen"
            class="absolute top-full right-0 z-50 mt-1.5 w-64 overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-xl backdrop-blur-md"
          >
            <div class="relative flex items-center border-b border-border/70 px-2.5 py-2">
              <LucideSearch class="pointer-events-none absolute left-4 size-3.5 text-fg-subtle" />
              <input
                type="text"
                bind:value={comboQuery}
                placeholder="Cari koleksi..."
                aria-label="Cari koleksi dokumen"
                class="h-7 w-full rounded-md border border-border bg-bg pr-7 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-pink-500 focus:outline-none"
              />
              {#if comboQuery}
                <button
                  type="button"
                  onclick={() => (comboQuery = '')}
                  aria-label="Hapus pencarian koleksi"
                  class="absolute right-4 cursor-pointer rounded p-0.5 text-fg-subtle hover:bg-bg-muted hover:text-fg"
                >
                  <LucideX class="size-3" />
                </button>
              {/if}
            </div>

            <div class="max-h-60 p-1">
              <UIScrollArea class="max-h-56">
                {#if !comboQuery.trim()}
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedCollection === 'all'}
                    onclick={() => selectMobileCollection('all')}
                    class={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors motion-reduce:transition-none',
                      selectedCollection === 'all'
                        ? 'bg-pink-500/12 text-pink-500'
                        : 'text-fg hover:bg-bg-muted'
                    )}
                  >
                    <span class="truncate text-xs font-medium">
                      Semua Koleksi ({graph.categories.length})
                    </span>
                    {#if selectedCollection === 'all'}
                      <LucideCheck class="size-3.5 shrink-0" />
                    {/if}
                  </button>
                {/if}

                {#if filteredCategories.length === 0}
                  <p class="px-3 py-3 text-center text-[11px] text-fg-subtle">
                    Tidak ada koleksi yang cocok.
                  </p>
                {:else}
                  {#each filteredCategories as cat (cat.id)}
                    <button
                      type="button"
                      role="option"
                      aria-selected={cat.id === selectedCollection}
                      onclick={() => selectMobileCollection(cat.id)}
                      class={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors motion-reduce:transition-none',
                        cat.id === selectedCollection
                          ? 'bg-pink-500/12 text-pink-500'
                          : 'text-fg hover:bg-bg-muted'
                      )}
                    >
                      <div class="min-w-0">
                        <div class="truncate text-xs font-medium">{cat.name}</div>
                        <div class="truncate font-mono text-[10px] opacity-70">
                          content/{cat.id}/
                        </div>
                      </div>
                      {#if cat.id === selectedCollection}
                        <LucideCheck class="size-3.5 shrink-0" />
                      {/if}
                    </button>
                  {/each}
                {/if}
              </UIScrollArea>
            </div>
          </div>
        {/if}
      </div>

      {#if viewMode === 'force'}
        <button
          type="button"
          aria-pressed={showStructureEdges}
          onclick={() => (showStructureEdges = !showStructureEdges)}
          class={cn(
            'h-8 shrink-0 cursor-pointer rounded-lg border px-2.5 text-xs font-medium transition-colors motion-reduce:transition-none',
            showStructureEdges
              ? 'border-pink-500/40 bg-pink-500/10 text-pink-500'
              : 'border-border bg-bg text-fg-muted hover:text-fg'
          )}
        >
          Garis Struktur
        </button>
      {/if}

      <button
        type="button"
        onclick={resetView}
        aria-label="Reset tampilan graph"
        title="Reset tampilan"
        class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-bg px-2.5 text-xs font-medium text-fg-muted transition-colors hover:bg-bg-muted hover:text-fg motion-reduce:transition-none"
      >
        <LucideRotateCcw class="size-3.5" />
        <span>Reset</span>
      </button>
    </div>
  </div>

  <!-- ECharts Canvas Container -->
  <div class="relative min-h-0 flex-1">
    {#if isLoadingChart}
      <div class="absolute inset-0 flex items-center justify-center gap-2 text-sm text-fg-muted">
        <LucideLoaderCircle class="size-4 animate-spin text-pink-500" />
        <span>Memuat visualisasi ECharts...</span>
      </div>
    {/if}

    <div bind:this={chartEl} class="h-full w-full"></div>

    {#if viewMode === 'force'}
      <div
        class="pointer-events-none absolute top-3 left-4 hidden flex-wrap items-center gap-3 rounded-lg border border-border bg-bg-elevated/85 px-3 py-1.5 text-[11px] text-fg-muted backdrop-blur-xs sm:flex"
      >
        <span class="inline-flex items-center gap-1.5">
          <span class="h-0.5 w-3 rounded-full bg-pink-500"></span>
          Wiki-link
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-0.5 w-3 rounded-full bg-accent-strong"></span>
          Link .md relatif
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-0.5 w-3 rounded-full bg-zinc-400/60"></span>
          Struktur folder
        </span>
      </div>

      <!-- Mobile Horizontal Drag-Scroll Collection Legend -->
      <div
        {@attach attachLegendDragScroll}
        aria-label="Legenda koleksi dokumen"
        class="graph-legend-scroll absolute inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.35rem)] z-20 flex cursor-grab items-center gap-2 px-3 py-1 select-none active:cursor-grabbing sm:hidden"
      >
        {#each graph.categories as cat, idx (cat.id)}
          <button
            type="button"
            onclick={() => (selectedCollection = selectedCollection === cat.id ? 'all' : cat.id)}
            class={cn(
              'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] whitespace-nowrap backdrop-blur-xs transition-colors motion-reduce:transition-none',
              selectedCollection === cat.id
                ? 'border-pink-500/50 bg-bg-elevated text-fg shadow-xs'
                : 'border-border/80 bg-bg-elevated/85 text-fg-muted hover:text-fg'
            )}
          >
            <span
              class="size-2.5 shrink-0 rounded-[3px]"
              style="background-color: {(themeStore.mode === 'dark' ? PALETTE_DARK : PALETTE_LIGHT)[
                idx % PALETTE_DARK.length
              ]}"
            ></span>
            <span>{cat.name}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Mobile Unified Expandable Bottom Bar -->
  {#if mobilePanelOpen}
    <button
      type="button"
      aria-label="Tutup panel filter graph"
      transition:fade={{ duration: 150 }}
      onclick={closeMobilePanel}
      class="fixed inset-0 z-30 cursor-default border-0 bg-black/45 p-0 backdrop-blur-[1px] sm:hidden"
    ></button>
  {/if}

  <nav
    aria-label="Kontrol graph mobile"
    class={cn(
      'fixed inset-x-0 bottom-0 z-40 flex flex-col border-t border-border bg-bg-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-[border-radius,box-shadow] duration-250 motion-reduce:transition-none sm:hidden',
      mobilePanelOpen ? 'rounded-t-2xl shadow-2xl' : 'rounded-t-none shadow-none'
    )}
  >
    <!-- Top Control Row (slides UP when panel opens below it) -->
    <div class="flex h-14 shrink-0 items-center gap-2 px-2.5">
      <!-- Mode Segmented Toggle (icon-only) -->
      <div
        role="group"
        aria-label="Mode visualisasi"
        class="inline-flex h-9 shrink-0 items-center rounded-lg border border-border bg-bg p-0.5"
      >
        <button
          type="button"
          aria-label="Mode Graph"
          onclick={() => (viewMode = 'force')}
          class={cn(
            'inline-flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors motion-reduce:transition-none',
            viewMode === 'force' ? 'bg-pink-500/15 text-pink-500' : 'text-fg-muted hover:text-fg'
          )}
        >
          <LucideBrain class="size-4" />
        </button>
        <button
          type="button"
          aria-label="Mode Mind Map"
          onclick={() => (viewMode = 'mindmap')}
          class={cn(
            'inline-flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors motion-reduce:transition-none',
            viewMode === 'mindmap' ? 'bg-pink-500/15 text-pink-500' : 'text-fg-muted hover:text-fg'
          )}
        >
          <LucideGitBranch class="size-4" />
        </button>
      </div>

      <!-- Center Info Button -> Opens Filter & Legend Panel -->
      <button
        type="button"
        onclick={() => {
          if (mobilePanelOpen) {
            closeMobilePanel()
          } else {
            mobilePanelOpen = true
          }
        }}
        aria-expanded={mobilePanelOpen}
        class={cn(
          'flex h-10 min-w-0 flex-1 cursor-pointer flex-col items-start justify-center rounded-lg px-2.5 text-left transition-colors focus:outline-none motion-reduce:transition-none',
          mobilePanelOpen ? 'bg-pink-500/12 text-pink-500' : 'hover:bg-bg-muted/60'
        )}
      >
        <span class="truncate text-xs leading-tight font-semibold text-fg">
          {selectedCollectionName}
        </span>
        <span class="truncate text-[10px] leading-tight text-fg-subtle">
          {filteredNodes.length} node • {filteredEdges.length} relasi
        </span>
      </button>

      <!-- Right: Reset Button -->
      <button
        type="button"
        onclick={resetView}
        aria-label="Reset tampilan graph"
        title="Reset tampilan"
        class="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-bg text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
      >
        <LucideRotateCcw class="size-4" />
      </button>
    </div>

    <!-- Expandable Filter & Legend Area (fixed height to prevent jumping) -->
    {#if mobilePanelOpen}
      <div
        transition:slide={{ duration: 240 }}
        role="dialog"
        aria-modal="true"
        aria-label="Filter koleksi graph"
        class="flex h-[52dvh] flex-col overflow-hidden border-t border-border/80"
      >
        <div class="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-2">
          <p class="text-[11px] font-semibold tracking-wider text-fg-subtle uppercase">
            Filter Koleksi
          </p>
          <button
            type="button"
            aria-label="Tutup panel"
            onclick={closeMobilePanel}
            class="cursor-pointer rounded-md p-1 text-fg-subtle hover:bg-bg-muted hover:text-fg"
          >
            <LucideX class="size-3.5" />
          </button>
        </div>

        <UIScrollArea class="min-h-0 flex-1 px-4 py-3">
          <div class="space-y-3">
            <!-- Collection Combobox (same pattern & >3 fuzzy search rule as MobileDocsBottomBar) -->
            <div class="flex flex-col gap-1">
              <span class="text-[10px] font-medium text-fg-subtle uppercase">Koleksi</span>
              <button
                type="button"
                onclick={() => (comboOpen = !comboOpen)}
                aria-haspopup="listbox"
                aria-expanded={comboOpen}
                class="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-bg px-2.5 text-left text-xs font-medium text-fg transition-colors hover:border-border-strong motion-reduce:transition-none"
              >
                <span class="flex min-w-0 items-center gap-2">
                  <LucideFolder class="size-3.5 shrink-0 text-pink-500" />
                  <span class="truncate">{selectedCollectionName}</span>
                </span>
                <LucideChevronDown
                  class={cn(
                    'size-3.5 shrink-0 text-fg-subtle transition-transform duration-200 motion-reduce:transition-none',
                    comboOpen && 'rotate-180'
                  )}
                />
              </button>

              {#if comboOpen}
                <div
                  transition:slide={{ duration: 200 }}
                  role="listbox"
                  aria-label="Pilih koleksi dokumen"
                  class="mt-1 overflow-hidden rounded-xl border border-border bg-bg shadow-lg"
                >
                  {#if graph.categories.length > 3}
                    <div class="relative flex items-center border-b border-border/70 px-2.5 py-2">
                      <LucideSearch
                        class="pointer-events-none absolute left-4 size-3.5 text-fg-subtle"
                      />
                      <input
                        type="text"
                        bind:value={comboQuery}
                        placeholder="Cari koleksi..."
                        aria-label="Cari koleksi dokumen"
                        class="h-7 w-full rounded-md border border-border bg-bg-muted/50 pr-7 pl-7 text-xs text-fg placeholder:text-fg-subtle focus:border-pink-500 focus:outline-none"
                      />
                      {#if comboQuery}
                        <button
                          type="button"
                          onclick={() => (comboQuery = '')}
                          aria-label="Hapus pencarian koleksi"
                          class="absolute right-4 cursor-pointer rounded p-0.5 text-fg-subtle hover:bg-bg-muted hover:text-fg"
                        >
                          <LucideX class="size-3" />
                        </button>
                      {/if}
                    </div>
                  {/if}

                  <div class="max-h-44 p-1">
                    <UIScrollArea class="max-h-40">
                      {#if !comboQuery.trim()}
                        <button
                          type="button"
                          role="option"
                          aria-selected={selectedCollection === 'all'}
                          onclick={() => selectMobileCollection('all')}
                          class={cn(
                            'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors motion-reduce:transition-none',
                            selectedCollection === 'all'
                              ? 'bg-pink-500/12 text-pink-500'
                              : 'text-fg hover:bg-bg-muted'
                          )}
                        >
                          <div class="min-w-0">
                            <div class="truncate text-xs font-medium">
                              Semua Koleksi ({graph.categories.length})
                            </div>
                          </div>
                          {#if selectedCollection === 'all'}
                            <LucideCheck class="size-3.5 shrink-0" />
                          {/if}
                        </button>
                      {/if}

                      {#if filteredCategories.length === 0}
                        <p class="px-3 py-3 text-center text-[11px] text-fg-subtle">
                          Tidak ada koleksi yang cocok.
                        </p>
                      {:else}
                        {#each filteredCategories as cat (cat.id)}
                          <button
                            type="button"
                            role="option"
                            aria-selected={cat.id === selectedCollection}
                            onclick={() => selectMobileCollection(cat.id)}
                            class={cn(
                              'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors motion-reduce:transition-none',
                              cat.id === selectedCollection
                                ? 'bg-pink-500/12 text-pink-500'
                                : 'text-fg hover:bg-bg-muted'
                            )}
                          >
                            <div class="min-w-0">
                              <div class="truncate text-xs font-medium">{cat.name}</div>
                              <div class="truncate font-mono text-[10px] opacity-70">
                                content/{cat.id}/
                              </div>
                            </div>
                            {#if cat.id === selectedCollection}
                              <LucideCheck class="size-3.5 shrink-0" />
                            {/if}
                          </button>
                        {/each}
                      {/if}
                    </UIScrollArea>
                  </div>
                </div>
              {/if}
            </div>
          </div>
        </UIScrollArea>
      </div>
    {/if}
  </nav>
</div>

<style>
  .graph-legend-scroll {
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
    -webkit-overflow-scrolling: touch;
  }

  .graph-legend-scroll::-webkit-scrollbar {
    display: none;
  }
</style>
