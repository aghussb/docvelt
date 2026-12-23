<script lang="ts">
  import GraphWorkspaceSection from '$lib/components/pages/graph/GraphWorkspaceSection.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
</script>

<svelte:head>
  <title>Graph &amp; Mind Map — docvelt</title>
  <meta
    name="description"
    content="Visualisasi jaringan relasi dan mind map struktur dokumentasi lokal di docvelt."
  />
</svelte:head>

<div>
  <GraphWorkspaceSection graph={data.graph} />
</div>
