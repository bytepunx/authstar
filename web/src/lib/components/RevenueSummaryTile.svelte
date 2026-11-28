<script lang="ts">
	// Overview's Revenue Summary tile (ADR-0061, story web/002): keep's MRR and
	// subscription counts, linking to Billing. Keep gives MRR in the minor unit
	// of the tenant's Stripe prices and no currency, so the tile shows the
	// decimal amount and names no currency symbol it cannot know.
	import type { RevenueSummary } from '../server/clients/keep'

	let { result }: { result: Promise<{ state: 'loaded'; data: RevenueSummary } | { state: 'unavailable' }> } =
		$props()

	function amount(minor: number): string {
		return (minor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
	}

	function counts(byKey: Record<string, number>): [string, number][] {
		return Object.entries(byKey).sort(([a], [b]) => a.localeCompare(b))
	}
</script>

<section data-testid="tile-revenue-summary" class="rounded border border-slate-200 p-4">
	<header class="flex items-baseline justify-between">
		<h2 class="text-sm font-semibold text-slate-900">Revenue</h2>
		<a href="/billing" class="text-xs text-slate-600 underline">View billing</a>
	</header>
	<div class="mt-3">
		{#await result}
			<p data-testid="tile-loading" class="text-sm text-slate-500">Loading…</p>
		{:then tile}
			{#if tile.state === 'loaded'}
				<p data-testid="revenue-mrr" class="text-3xl font-semibold text-slate-900">{amount(tile.data.mrr)}</p>
				<p class="text-xs text-slate-500">Monthly recurring revenue, in your Stripe prices' currency</p>
				<p data-testid="revenue-active" class="mt-2 text-sm text-slate-700">
					{tile.data.activeCount.toLocaleString('en-US')} active subscriptions
				</p>
				{#if counts(tile.data.byStatus).length > 0}
					<ul data-testid="revenue-by-status" class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
						{#each counts(tile.data.byStatus) as [status, count] (status)}
							<li data-testid="revenue-status">{status}: {count}</li>
						{/each}
					</ul>
				{/if}
				{#if counts(tile.data.byPlan).length > 0}
					<ul data-testid="revenue-by-plan" class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
						{#each counts(tile.data.byPlan) as [plan, count] (plan)}
							<li data-testid="revenue-plan">{plan}: {count}</li>
						{/each}
					</ul>
				{/if}
			{:else}
				<p data-testid="tile-unavailable" class="text-sm text-slate-500">Unavailable: billing did not answer.</p>
			{/if}
		{/await}
	</div>
</section>
