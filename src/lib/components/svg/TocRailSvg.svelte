<script lang="ts">
  import { cn, type ClassValue } from '$lib/utils/cn'

  let props: {
    class?: ClassValue
    width?: number
    height: number
    path: string
    activeTop?: number
    activeBottom?: number
  } = $props()
  const hasActive = $derived(
    props.activeTop !== undefined &&
      props.activeBottom !== undefined &&
      props.activeBottom > props.activeTop
  )
  const clipY = $derived(props.activeTop ?? 0)
  const clipHeight = $derived(
    hasActive ? Math.max(0, (props.activeBottom ?? 0) - (props.activeTop ?? 0)) : 0
  )
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={props.width ?? 28}
  height={props.height}
  viewBox={`0 0 ${props.width ?? 28} ${Math.max(props.height, 1)}`}
  fill="none"
  aria-hidden="true"
  class={cn('pointer-events-none shrink-0', props.class)}
>
  <defs>
    <clipPath id="toc-active-clip">
      <rect
        x="0"
        y="0"
        width={props.width ?? 28}
        height={clipHeight}
        style={`transform: translateY(${clipY}px); transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1), height 240ms cubic-bezier(0.22, 1, 0.36, 1);`}
      />
    </clipPath>
  </defs>

  <!-- Base stepped rail -->
  <path
    d={props.path}
    stroke="var(--doc-border)"
    stroke-width="1.25"
    stroke-linejoin="round"
    stroke-linecap="round"
  />

  <!-- Highlighted active segment following the exact stepped path smoothly -->
  <path
    d={props.path}
    stroke="var(--doc-accent-strong)"
    stroke-width="2"
    stroke-linejoin="round"
    stroke-linecap="round"
    clip-path="url(#toc-active-clip)"
    style={`opacity: ${hasActive ? 1 : 0}; transition: opacity 180ms ease;`}
  />
</svg>
