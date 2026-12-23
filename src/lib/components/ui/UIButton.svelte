<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn, type ClassValue } from '$lib/utils/cn'

  let {
    variant = 'ghost',
    size = 'md',
    type = 'button',
    disabled = false,
    title,
    ariaLabel,
    class: className,
    onclick,
    children
  }: {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
    size?: 'sm' | 'md' | 'icon'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    title?: string
    ariaLabel?: string
    class?: ClassValue
    onclick?: (event: MouseEvent) => void
    children: Snippet
  } = $props()

  const variants: Record<string, string> = {
    primary:
      'bg-accent-strong text-white hover:opacity-90 dark:bg-accent dark:text-white font-medium shadow-xs',
    secondary: 'bg-bg-muted text-fg hover:bg-border/70 border border-border font-medium',
    outline: 'border border-border bg-bg text-fg hover:bg-bg-muted font-medium',
    ghost: 'text-fg-muted hover:text-fg hover:bg-bg-muted',
    danger: 'bg-red-600 text-white hover:bg-red-700 font-medium shadow-xs'
  }

  const sizes: Record<string, string> = {
    sm: 'h-8 px-2.5 text-xs rounded-md gap-1.5',
    md: 'h-9 px-3.5 text-sm rounded-lg gap-2',
    icon: 'h-9 w-9 rounded-lg justify-center'
  }
</script>

<button
  {type}
  {disabled}
  {title}
  aria-label={ariaLabel}
  {onclick}
  class={cn(
    'inline-flex cursor-pointer items-center whitespace-nowrap transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
    variants[variant],
    sizes[size],
    className
  )}
>
  {@render children()}
</button>
