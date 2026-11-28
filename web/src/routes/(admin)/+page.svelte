<script lang="ts">
	import type { PageData } from './$types'
	import ActiveUsersTile from '$lib/components/ActiveUsersTile.svelte'
	import RevenueSummaryTile from '$lib/components/RevenueSummaryTile.svelte'
	import RecentActivityTile from '$lib/components/RecentActivityTile.svelte'

	// Story web/002 (Overview): three tiles, each present only when the session
	// holds its permission, each streamed from its own source and showing its
	// own loading and unavailable states. An account with none of the three
	// sees an empty Overview, still the landing page.
	let { data }: { data: PageData } = $props()

	let hasTiles = $derived(Boolean(data.tiles.activeUsers || data.tiles.revenueSummary || data.tiles.recentActivity))
</script>

<h1 class="text-xl font-semibold">Overview</h1>
<p class="mt-2 text-sm text-slate-600">Signed in to <strong>{data.session.tenantSlug}</strong>.</p>

{#if hasTiles}
	<div class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
		{#if data.tiles.activeUsers}
			<ActiveUsersTile result={data.tiles.activeUsers} />
		{/if}
		{#if data.tiles.revenueSummary}
			<RevenueSummaryTile result={data.tiles.revenueSummary} />
		{/if}
		{#if data.tiles.recentActivity}
			<RecentActivityTile result={data.tiles.recentActivity} />
		{/if}
	</div>
{:else}
	<p data-testid="overview-empty" class="mt-6 text-sm text-slate-500">Nothing to show for this account's permissions.</p>
{/if}
