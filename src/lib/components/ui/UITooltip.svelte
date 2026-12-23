<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn, type ClassValue } from '$lib/utils/cn'

  let {
    text,
    position = 'bottom',
    align = 'center',
    class: className,
    children
  }: {
    text: string
    position?: 'top' | 'bottom'
    align?: 'start' | 'center' | 'end'
    class?: ClassValue
    children: Snippet
  } = $props()

  const alignClasses: Record<string, string> = {
    start: 'left-0',
    center: 'left-1/2 -translate-x-1/2',
    end: 'right-0'
  }
</script>

<span class={cn('group/tooltip relative inline-flex', className)}>
  {@render children()}
  <span
    role="tooltip"
    class={cn(
      'pointer-events-none absolute z-50 rounded-md border border-border-strong bg-bg-elevated px-2 py-1 text-[11px] font-medium whitespace-nowrap text-fg opacity-0 shadow-xl backdrop-blur-xs transition-all duration-150 group-focus-within/tooltip:opacity-100 group-hover/tooltip:opacity-100 motion-reduce:transition-none',
      alignClasses[align],
      position === 'bottom'
        ? 'top-full mt-1.5 translate-y-0.5 group-focus-within/tooltip:translate-y-0 group-hover/tooltip:translate-y-0'
        : 'bottom-full mb-1.5 -translate-y-0.5 group-focus-within/tooltip:translate-y-0 group-hover/tooltip:translate-y-0'
    )}
  >
    {text}
  </span>
</span>
