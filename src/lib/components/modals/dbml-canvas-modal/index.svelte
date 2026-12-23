<script lang="ts">
  import '@xyflow/svelte/dist/style.css'
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    SvelteFlow,
    type Edge,
    type Node
  } from '@xyflow/svelte'
  import { fade } from 'svelte/transition'
  import LucideDatabase from '$lib/components/icons/lucide/LucideDatabase.svelte'
  import LucideRotateCcw from '$lib/components/icons/lucide/LucideRotateCcw.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import DbmlTableNode from '$lib/components/modals/dbml-canvas-modal/DbmlTableNode.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { parseDbmlSchema, type DbmlSchema } from '$lib/utils/dbml'

  const payload = $derived(uiStore.dbmlCanvas)
  const nodeTypes = { dbmlTable: DbmlTableNode }

  let nodes = $state.raw<Node[]>([])
  let edges = $state.raw<Edge[]>([])
  let errorMsg = $state('')
  let loading = $state(false)
  let currentSchema = $state<DbmlSchema | null>(null)

  function buildFlowFromSchema(schema: DbmlSchema) {
    const cols = Math.max(2, Math.ceil(Math.sqrt(schema.tables.length)))
    const gapX = 320
    const gapY = 260

    nodes = schema.tables.map((table, idx) => ({
      id: table.name,
      type: 'dbmlTable',
      position: {
        x: (idx % cols) * gapX + 40,
        y: Math.floor(idx / cols) * gapY + 40
      },
      data: { table }
    }))

    edges = schema.refs.map((ref) => ({
      id: ref.id,
      source: ref.sourceTable,
      target: ref.targetTable,
      label: `${ref.relation} (${ref.sourceColumn})`,
      type: 'smoothstep',
      animated: false,
      style: 'stroke: var(--doc-accent-strong); stroke-width: 1.75;',
      labelStyle:
        'fill: var(--doc-fg); font-family: JetBrains Mono, monospace; font-size: 10px; font-weight: 600;',
      labelBgStyle: 'fill: var(--doc-bg-elevated); stroke: var(--doc-border);',
      labelBgPadding: [6, 3],
      labelBgBorderRadius: 6
    }))
  }

  $effect(() => {
    const current = payload
    if (!current) {
      nodes = []
      edges = []
      errorMsg = ''
      currentSchema = null
      return
    }

    let cancelled = false
    loading = true
    errorMsg = ''

    parseDbmlSchema(current.source)
      .then((schema) => {
        if (cancelled) return
        currentSchema = schema
        buildFlowFromSchema(schema)
      })
      .catch((err) => {
        if (cancelled) return
        errorMsg = err instanceof Error ? err.message : 'Gagal mem-parsing DBML'
      })
      .finally(() => {
        if (!cancelled) loading = false
      })

    return () => {
      cancelled = true
    }
  })

  function resetLayout() {
    if (currentSchema) buildFlowFromSchema(currentSchema)
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape') uiStore.closeDbmlCanvas()
  }}
/>

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    role="dialog"
    aria-modal="true"
    aria-label="Canvas Interaktif DBML"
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
          <LucideDatabase class="size-4" />
        </div>
        <div class="min-w-0">
          <div class="truncate text-sm font-semibold text-fg">{payload.title}</div>
          <p class="text-[11px] text-fg-subtle">
            Seret tabel untuk mengatur ulang • Scroll untuk zoom • Ala dbdiagram.io
          </p>
        </div>
      </div>

      <div class="hidden items-center gap-2 sm:flex">
        <UIButton variant="outline" size="sm" onclick={resetLayout} disabled={!currentSchema}>
          <LucideRotateCcw class="size-3.5" />
          <span>Reset Layout</span>
        </UIButton>

        <UIButton
          variant="outline"
          size="icon"
          ariaLabel="Tutup canvas DBML"
          onclick={() => uiStore.closeDbmlCanvas()}
        >
          <LucideX class="size-4" />
        </UIButton>
      </div>
    </div>

    <!-- Interactive Svelte Flow Canvas -->
    <div class="relative min-h-0 flex-1">
      {#if loading}
        <div class="flex h-full items-center justify-center text-sm text-fg-muted">
          Memuat canvas DBML...
        </div>
      {:else if errorMsg}
        <div class="flex h-full items-center justify-center p-6">
          <div
            class="max-w-md rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-600 dark:text-red-400"
          >
            <strong>DBML Error:</strong>
            {errorMsg}
          </div>
        </div>
      {:else}
        <SvelteFlow
          bind:nodes
          bind:edges
          {nodeTypes}
          fitView
          minZoom={0.2}
          maxZoom={2.5}
          proOptions={{ hideAttribution: true }}
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.5} />
          <Controls />
          <MiniMap class="hidden sm:block" />
        </SvelteFlow>
      {/if}
    </div>

    <!-- Mobile Bottom Action Bar (keeps Controls & MiniMap unobstructed above it) -->
    <div
      role="toolbar"
      aria-label="Kontrol canvas DBML mobile"
      class="flex w-full shrink-0 items-center gap-2 border-t border-border bg-bg-elevated/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden"
    >
      <UIButton
        variant="outline"
        size="sm"
        class="h-9 flex-1 text-xs"
        onclick={resetLayout}
        disabled={!currentSchema}
      >
        <LucideRotateCcw class="size-3.5" />
        <span>Reset Layout</span>
      </UIButton>

      <UIButton
        variant="outline"
        size="icon"
        class="size-9 shrink-0"
        ariaLabel="Tutup canvas DBML"
        onclick={() => uiStore.closeDbmlCanvas()}
      >
        <LucideX class="size-4" />
      </UIButton>
    </div>
  </div>
{/if}
