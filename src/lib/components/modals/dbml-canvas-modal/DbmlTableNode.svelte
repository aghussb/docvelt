<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte'
  import LucideDatabase from '$lib/components/icons/lucide/LucideDatabase.svelte'
  import type { DbmlTable } from '$lib/utils/dbml'

  let { data }: { data: { table: DbmlTable } } = $props()
</script>

<div
  class="min-w-[210px] overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-lg transition-shadow hover:shadow-xl"
>
  <Handle type="target" position={Position.Left} class="!bg-accent-strong !border-bg" />
  <Handle type="source" position={Position.Right} class="!bg-accent-strong !border-bg" />

  <div
    class="flex items-center gap-2 border-b border-border bg-accent-soft px-3.5 py-2 text-accent-strong"
  >
    <LucideDatabase class="size-3.5 shrink-0" />
    <span class="truncate font-mono text-xs font-bold">{data.table.name}</span>
  </div>

  <div class="divide-y divide-border/60 py-1">
    {#each data.table.columns as col (col.name)}
      <div class="flex items-center justify-between gap-4 px-3.5 py-1.5 text-[11px]">
        <div class="flex min-w-0 items-center gap-1.5">
          {#if col.pk}
            <span
              class="shrink-0 rounded bg-amber-500/20 px-1 py-0 font-mono text-[9px] font-bold text-amber-600 dark:text-amber-400"
            >
              PK
            </span>
          {:else if col.fk}
            <span
              class="shrink-0 rounded bg-sky-500/20 px-1 py-0 font-mono text-[9px] font-bold text-sky-600 dark:text-sky-400"
            >
              FK
            </span>
          {/if}
          <span class="truncate font-mono font-medium text-fg">{col.name}</span>
        </div>
        <span class="shrink-0 font-mono text-[10px] text-fg-subtle">{col.type}</span>
      </div>
    {/each}
  </div>
</div>
