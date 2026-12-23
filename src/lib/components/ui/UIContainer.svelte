<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn, type ClassValue } from '$lib/utils/cn'

  let {
    el = 'section',
    fluid = false,
    class: className,
    children
  }: {
    el?: 'section' | 'div'
    fluid?: boolean
    class?: ClassValue
    children: Snippet
  } = $props()
</script>

<svelte:element this={el} class={cn(fluid ? 'w-full' : 'container mx-auto px-4', className)}>
  {@render children()}
</svelte:element>
