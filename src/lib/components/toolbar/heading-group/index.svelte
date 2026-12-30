<script lang="ts">
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'
  import { cn } from '$lib/utils/cn'

  let {
    showFrontmatterForm = false,
    onOpenMeta,
    onInsertPrefix
  }: {
    showFrontmatterForm: boolean
    onOpenMeta: () => void
    onInsertPrefix: (prefix: string, placeholder: string) => void
  } = $props()
</script>

<!-- Meta (Frontmatter) Modal Trigger -->
<UITooltip text="Edit Metadata & Tags (Frontmatter)" align="start">
  <button
    type="button"
    aria-haspopup="dialog"
    aria-expanded={showFrontmatterForm}
    onclick={onOpenMeta}
    class={cn(
      'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
      showFrontmatterForm
        ? 'border-accent-strong/50 bg-accent-soft text-accent-strong'
        : 'border-border bg-bg text-fg-muted hover:text-fg'
    )}
  >
    <LucideTag class="size-3.5" />
    <span class="hidden sm:inline">Meta</span>
  </button>
</UITooltip>

<!-- Heading H1-H6 segmented bar -->
<div
  role="group"
  aria-label="Heading H1 sampai H6"
  class="inline-flex h-7 items-center divide-x divide-border rounded-md border border-border bg-bg"
>
  {#each [1, 2, 3, 4, 5, 6] as lvl (lvl)}
    <UITooltip text={`Heading ${lvl} (${'#'.repeat(lvl)})`} align={lvl <= 2 ? 'start' : 'center'}>
      <button
        type="button"
        aria-label={`Heading ${lvl}`}
        onclick={() => onInsertPrefix(`${'#'.repeat(lvl)} `, `Heading ${lvl}`)}
        class={cn(
          'inline-flex h-full w-7 cursor-pointer items-center justify-center font-mono text-[11px] font-semibold text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none',
          lvl === 1 && 'rounded-l-md',
          lvl === 6 && 'rounded-r-md'
        )}
      >
        H{lvl}
      </button>
    </UITooltip>
  {/each}
</div>
