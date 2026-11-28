<script lang="ts">
	// Overview's Active Users tile (ADR-0061, story web/002): the compact
	// rendering of the same active-users series the Analytics section charts
	// at full size (ADR-0059), linking to that screen.
	import ActiveUsersChart, { type ActiveUsersPoint } from './ActiveUsersChart.svelte'

	let {
		result,
	}: { result: Promise<{ state: 'loaded'; data: ActiveUsersPoint[] } | { state: 'unavailable' }> } = $props()
</script>

<section data-testid="tile-active-users" class="rounded border border-slate-200 p-4">
	<header class="flex items-baseline justify-between">
		<h2 class="text-sm font-semibold text-slate-900">Active users</h2>
		<a href="/analytics#active-users" class="text-xs text-slate-600 underline">View analytics</a>
	</header>
	<div class="mt-3">
		{#await result}
			<p data-testid="tile-loading" class="text-sm text-slate-500">Loading…</p>
		{:then tile}
			{#if tile.state === 'loaded'}
				<ActiveUsersChart series={tile.data} compact label="Daily active users" />
			{:else}
				<p data-testid="tile-unavailable" class="text-sm text-slate-500">Unavailable: analytics did not answer.</p>
			{/if}
		{/await}
	</div>
</section>
