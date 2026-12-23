<script lang="ts">
  import { cn, type ClassValue } from '$lib/utils/cn'

  let props: { class?: ClassValue; filled?: boolean } = $props()
</script>

<!-- Icon from Lucide - https://github.com/lucide-icons/lucide/blob/main/LICENSE -->
<svg
  class={cn(props.class)}
  xmlns="http://www.w3.org/2000/svg"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
>
  <path
    fill={props.filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="2"
    d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"
  />
</svg>
