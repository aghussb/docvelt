<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn, type ClassValue } from '$lib/utils/cn'

  let {
    class: className,
    children
  }: {
    class?: ClassValue
    children: Snippet
  } = $props()

  let containerEl = $state<HTMLElement | null>(null)

  $effect(() => {
    if (!containerEl) return
    let instance: { unMount: () => void } | null = null
    let cancelled = false

    import('simplebar').then(({ default: SimpleBar }) => {
      if (cancelled || !containerEl) return
      instance = new SimpleBar(containerEl, { autoHide: true })
    })

    return () => {
      cancelled = true
      instance?.unMount()
    }
  })
</script>

<div bind:this={containerEl} class={cn('min-h-0', className)}>
  {@render children()}
</div>
