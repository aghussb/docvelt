<script lang="ts">
  import { cn, type ClassValue } from '$lib/utils/cn'

  let props: { class?: ClassValue } = $props()
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 32 32"
  fill="none"
  class={cn('size-7', props.class)}
>
  <rect width="32" height="32" rx="8" class="fill-accent" />
  <circle cx="6.75" cy="21" r="2.1" fill="#FFFFFF" opacity="0.92" />
  <text
    x="10.2"
    y="22.4"
    fill="#FFFFFF"
    font-family="'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    font-size="14.5"
    font-weight="800"
    letter-spacing="-0.8"
  >
    dv
  </text>
</svg>
