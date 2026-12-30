import { dbmlSchemaToMermaid, parseDbmlSchema } from '$lib/utils/dbml'

let mermaidCounter = 0
const mermaidSvgCache = new Map<string, string>()
const containerRenderSeq = new WeakMap<HTMLElement, number>()
let mermaidQueue: Promise<void> = Promise.resolve()

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

function getMermaidConfig(isDark: boolean) {
  return {
    startOnLoad: false,
    securityLevel: 'strict' as const,
    theme: 'base' as const,
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    themeVariables: isDark
      ? {
          darkMode: true,
          background: 'transparent',
          primaryColor: '#1f1f23',
          primaryTextColor: '#f4f4f5',
          primaryBorderColor: '#3f3f46',
          secondaryColor: '#27272a',
          secondaryTextColor: '#e4e4e7',
          secondaryBorderColor: '#52525b',
          tertiaryColor: '#18181b',
          tertiaryTextColor: '#d4d4d8',
          tertiaryBorderColor: '#3f3f46',
          lineColor: '#71717a',
          textColor: '#f4f4f5',
          mainBkg: '#1f1f23',
          nodeBorder: '#3f3f46',
          clusterBkg: '#141417',
          clusterBorder: '#3f3f46',
          edgeLabelBackground: '#18181b',
          actorBkg: '#1f1f23',
          actorBorder: '#52525b',
          actorTextColor: '#f4f4f5',
          actorLineColor: '#52525b',
          signalColor: '#a1a1aa',
          signalTextColor: '#e4e4e7',
          labelBoxBkgColor: '#1f1f23',
          labelBoxBorderColor: '#3f3f46',
          labelTextColor: '#f4f4f5',
          loopTextColor: '#e4e4e7',
          noteBkgColor: '#2a1f16',
          noteTextColor: '#fed7aa',
          noteBorderColor: '#9a3412',
          activationBkgColor: '#27272a',
          activationBorderColor: '#ff6b3d',
          attributeBackgroundColorOdd: '#18181b',
          attributeBackgroundColorEven: '#1f1f23',
          rowOdd: '#18181b',
          rowEven: '#1f1f23',
          entityBorder: '#52525b',
          entityBkg: '#1f1f23',
          relationLabelColor: '#e4e4e7',
          relationLabelBackground: '#18181b'
        }
      : {
          darkMode: false,
          background: 'transparent',
          primaryColor: '#f4f4f5',
          primaryTextColor: '#18181b',
          primaryBorderColor: '#d4d4d8',
          secondaryColor: '#fafafa',
          secondaryTextColor: '#27272a',
          secondaryBorderColor: '#e4e4e7',
          tertiaryColor: '#ffffff',
          tertiaryTextColor: '#3f3f46',
          tertiaryBorderColor: '#d4d4d8',
          lineColor: '#71717a',
          textColor: '#18181b',
          mainBkg: '#f4f4f5',
          nodeBorder: '#d4d4d8',
          clusterBkg: '#fafafa',
          clusterBorder: '#e4e4e7',
          edgeLabelBackground: '#ffffff',
          actorBkg: '#ffffff',
          actorBorder: '#d4d4d8',
          actorTextColor: '#18181b',
          actorLineColor: '#a1a1aa',
          signalColor: '#52525b',
          signalTextColor: '#18181b',
          labelBoxBkgColor: '#f4f4f5',
          labelBoxBorderColor: '#d4d4d8',
          labelTextColor: '#18181b',
          loopTextColor: '#27272a',
          noteBkgColor: '#fff7ed',
          noteTextColor: '#9a3412',
          noteBorderColor: '#fdba74',
          activationBkgColor: '#f4f4f5',
          activationBorderColor: '#ff3e00',
          attributeBackgroundColorOdd: '#ffffff',
          attributeBackgroundColorEven: '#f4f4f5',
          rowOdd: '#ffffff',
          rowEven: '#f4f4f5',
          entityBorder: '#d4d4d8',
          entityBkg: '#ffffff',
          relationLabelColor: '#18181b',
          relationLabelBackground: '#ffffff'
        }
  }
}

/**
 * Lazily imports `@dbml/core` and `mermaid` to render both `.doc-dbml` (converted to
 * Mermaid ER diagram) and `.doc-mermaid` placeholders inside `container`.
 * Uses the real DOM `<html>.dark` class on hydration, serializes global Mermaid calls
 * through a queue, and guards every await with a monotonic per-container sequence
 * number so rapid theme toggles or SSR hydration mismatches can never render stale SVG.
 */
export async function renderMermaidDiagrams(
  container: HTMLElement,
  requestedIsDark: boolean,
  options?: { skipSkeleton?: boolean }
): Promise<void> {
  const skipSkeleton = options?.skipSkeleton === true
  const isDark =
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : requestedIsDark
  const themeTag = isDark ? 'd' : 'l'

  const mySeq = (containerRenderSeq.get(container) ?? 0) + 1
  containerRenderSeq.set(container, mySeq)
  const isStale = () => containerRenderSeq.get(container) !== mySeq

  const dbmlNodes = Array.from(container.querySelectorAll<HTMLElement>('.doc-dbml[data-dbml]'))
  const allMermaidSlots = Array.from(
    container.querySelectorAll<HTMLElement>('.doc-mermaid[data-mermaid]')
  )
  if (dbmlNodes.length === 0 && allMermaidSlots.length === 0) return

  // Immediately show cached SVG for the CURRENT theme, or skeleton on cache miss
  let hasUncached = false
  for (const slot of allMermaidSlots) {
    const raw = (
      slot.dataset.mermaidSource ??
      slot.querySelector('code')?.textContent ??
      slot.textContent ??
      ''
    ).trim()
    if (!raw) continue

    const dbmlHost = slot.closest<HTMLElement>('.doc-dbml[data-dbml]')
    const isUnconvertedDbml = Boolean(dbmlHost && !dbmlHost.dataset.dbmlConverted)
    if (isUnconvertedDbml) {
      // Preserve raw DBML source BEFORE replacing slot.innerHTML with skeleton!
      if (dbmlHost && !dbmlHost.dataset.dbmlSource) {
        dbmlHost.dataset.dbmlSource = raw
      }
      hasUncached = true
      slot.classList.remove('is-error', 'is-rendered')
      if (!skipSkeleton) {
        slot.classList.add('is-loading')
        slot.innerHTML =
          '<div class="doc-diagram-skeleton" aria-hidden="true"><span>Menyiapkan diagram DBML…</span></div>'
      }
      continue
    }

    slot.dataset.mermaidSource = raw
    const key = `${themeTag}:${raw}`
    const cached = mermaidSvgCache.get(key)
    if (cached) {
      slot.innerHTML = cached
      slot.dataset.mermaidTheme = themeTag
      slot.classList.remove('is-error', 'is-loading')
      slot.classList.add('is-rendered')
    } else if (slot.dataset.mermaidTheme !== themeTag || !slot.classList.contains('is-rendered')) {
      hasUncached = true
      slot.classList.remove('is-error', 'is-rendered')
      if (!skipSkeleton) {
        slot.classList.add('is-loading')
        slot.innerHTML =
          '<div class="doc-diagram-skeleton" aria-hidden="true"><span>Memuat diagram…</span></div>'
      }
    }
  }

  // Yield a frame so page transition / theme toggle paints instantaneously
  if (hasUncached || dbmlNodes.length > 0) {
    await yieldFrame()
    if (isStale()) return
  }

  // 1. Convert any `.doc-dbml` source blocks to Mermaid ER diagrams first (cached)
  for (const dbmlEl of dbmlNodes) {
    const mermaidSlot = dbmlEl.querySelector<HTMLElement>('.doc-mermaid[data-mermaid]')
    if (!mermaidSlot) continue

    const rawDbml =
      dbmlEl.dataset.dbmlSource ??
      mermaidSlot.querySelector('code')?.textContent ??
      mermaidSlot.textContent ??
      ''
    const trimmedDbml = rawDbml.trim()
    if (!trimmedDbml) continue
    dbmlEl.dataset.dbmlSource = trimmedDbml

    if (!dbmlEl.dataset.dbmlConverted) {
      try {
        const schema = await parseDbmlSchema(trimmedDbml)
        if (isStale()) return
        const erSyntax = dbmlSchemaToMermaid(schema)
        mermaidSlot.dataset.mermaidSource = erSyntax
        dbmlEl.dataset.dbmlConverted = '1'
        mermaidSlot.classList.remove('is-error')
      } catch (err) {
        if (isStale()) return
        mermaidSlot.classList.remove('is-loading', 'is-rendered')
        mermaidSlot.classList.add('is-error')
        const message = err instanceof Error ? err.message : 'Sintaks DBML tidak valid'
        mermaidSlot.textContent = `DBML error: ${message}`
      }
    }
  }

  // 2. Render all `.doc-mermaid` nodes matching current theme
  const nodes = Array.from(container.querySelectorAll<HTMLElement>('.doc-mermaid[data-mermaid]'))
  if (nodes.length === 0) return

  const pendingNodes: Array<{ node: HTMLElement; trimmed: string; cacheKey: string }> = []
  for (const node of nodes) {
    if (node.classList.contains('is-error') && !node.dataset.mermaidSource) continue
    const trimmed = (
      node.dataset.mermaidSource ??
      node.querySelector('code')?.textContent ??
      node.textContent ??
      ''
    ).trim()
    if (!trimmed) continue
    node.dataset.mermaidSource = trimmed

    const cacheKey = `${themeTag}:${trimmed}`
    const cachedSvg = mermaidSvgCache.get(cacheKey)
    if (cachedSvg) {
      node.innerHTML = cachedSvg
      node.dataset.mermaidTheme = themeTag
      node.classList.remove('is-error', 'is-loading')
      node.classList.add('is-rendered')
      continue
    }
    pendingNodes.push({ node, trimmed, cacheKey })
  }

  if (pendingNodes.length === 0) return

  const { default: mermaid } = await import('mermaid')
  if (isStale()) return

  // Serialize global mermaid.initialize + render so concurrent light/dark renders never corrupt each other
  const runJob = async () => {
    if (isStale()) return
    mermaid.initialize(getMermaidConfig(isDark))

    for (const { node, trimmed, cacheKey } of pendingNodes) {
      if (isStale()) return
      try {
        const id = `docvelt-mermaid-${++mermaidCounter}`
        const { svg } = await mermaid.render(id, trimmed)
        mermaidSvgCache.set(cacheKey, svg)
        if (isStale()) return
        node.innerHTML = svg
        node.dataset.mermaidTheme = themeTag
        node.classList.remove('is-error', 'is-loading')
        node.classList.add('is-rendered')
      } catch (err) {
        if (isStale()) return
        node.classList.remove('is-loading', 'is-rendered')
        node.classList.add('is-error')
        const message = err instanceof Error ? err.message : 'Sintaks Mermaid tidak valid'
        node.textContent = `Mermaid error: ${message}`
      }
    }
  }

  mermaidQueue = mermaidQueue.then(runJob, runJob)
  await mermaidQueue
}
