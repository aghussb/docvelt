<script lang="ts">
  import { scale } from 'svelte/transition'
  import LucideChevronDown from '$lib/components/icons/lucide/LucideChevronDown.svelte'
  import LucideGitBranch from '$lib/components/icons/lucide/LucideGitBranch.svelte'
  import LucidePenTool from '$lib/components/icons/lucide/LucidePenTool.svelte'
  import LucideSigma from '$lib/components/icons/lucide/LucideSigma.svelte'
  import { cn } from '$lib/utils/cn'

  let {
    open = false,
    onToggle,
    onClose,
    onOpenDiagram,
    onWrapSelection
  }: {
    open: boolean
    onToggle: () => void
    onClose: () => void
    onOpenDiagram: () => void
    onWrapSelection: (before: string, after: string, placeholder: string) => void
  } = $props()
</script>

<div class="relative">
  <button
    type="button"
    aria-expanded={open}
    aria-haspopup="menu"
    onclick={onToggle}
    class={cn(
      'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors motion-reduce:transition-none',
      open
        ? 'border-accent-strong bg-accent-soft text-accent-strong'
        : 'border-border bg-bg text-fg hover:bg-bg-muted'
    )}
  >
    <LucideGitBranch class="size-3.5 text-accent-strong" />
    <span>Visual</span>
    <LucideChevronDown class="size-3 opacity-70" />
  </button>

  {#if open}
    <div
      transition:scale={{ duration: 110, start: 0.96 }}
      role="menu"
      class="absolute top-full left-0 z-40 mt-1.5 w-60 overflow-hidden rounded-xl border border-border-strong bg-bg-elevated p-1.5 shadow-xl"
    >
      <div class="space-y-0.5">
        <button
          type="button"
          role="menuitem"
          onclick={() => {
            onClose()
            onOpenDiagram()
          }}
          class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
        >
          <LucideGitBranch class="size-3.5 shrink-0 text-accent-strong" />
          <span class="truncate">Diagram (Mermaid / DBML)</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onclick={() => {
            onClose()
            onWrapSelection(
              '\n```excalidraw\n{\n  "type": "excalidraw",\n  "version": 2,\n  "elements": ',
              ',\n  "appState": {\n    "viewBackgroundColor": "#ffffff"\n  }\n}\n```\n',
              '[]'
            )
          }}
          class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
        >
          <LucidePenTool class="size-3.5 shrink-0 text-accent-strong" />
          <span class="truncate">Excalidraw Whiteboard</span>
        </button>

        <div class="my-1 h-px bg-border"></div>

        <button
          type="button"
          role="menuitem"
          onclick={() => {
            onClose()
            onWrapSelection('\n$$\n', '\n$$\n', 'E = mc^2')
          }}
          class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
        >
          <LucideSigma class="size-3.5 shrink-0 text-fg-subtle" />
          <span>LaTeX (Block)</span>
          <span class="ml-auto font-mono text-[10px] text-fg-subtle">$$</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onclick={() => {
            onClose()
            onWrapSelection('$', '$', 'E = mc^2')
          }}
          class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-fg hover:bg-bg-muted"
        >
          <LucideSigma class="size-3.5 shrink-0 text-fg-subtle" />
          <span>LaTeX (Inline)</span>
          <span class="ml-auto font-mono text-[10px] text-fg-subtle">$</span>
        </button>
      </div>
    </div>
  {/if}
</div>
