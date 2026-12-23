<script lang="ts">
  import { cn, type ClassValue } from '$lib/utils/cn'

  let props: { class?: ClassValue } = $props()
</script>

<!-- Icon from Lucide - https://github.com/lucide-icons/lucide/blob/main/LICENSE -->
<svg
  class={cn(props.class)}
  xmlns="http://www.w3.org/2000/svg"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
>
  <g
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="2"
  >
    <circle cx="9" cy="12" r="1" /><circle cx="9" cy="5" r="1" /><circle
      cx="9"
      cy="19"
      r="1"
    /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="5" r="1" /><circle
      cx="15"
      cy="19"
      r="1"
    />
  </g>
</svg>
