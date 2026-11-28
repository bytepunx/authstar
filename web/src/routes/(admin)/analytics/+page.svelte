<script lang="ts">
	import type { PageData } from './$types'
	// Relative, not `$lib`: the components tier renders this page without
	// SvelteKit's plugin, which is what resolves `$lib`.
	import ActiveUsersChart from '../../../lib/components/ActiveUsersChart.svelte'
	import AuthFunnelChart from '../../../lib/components/AuthFunnelChart.svelte'

	// The Analytics section (ADR 0059, story web/007): the auth funnel and
	// active users for the range in the query string. The controls are a
	// plain GET form, so they work without JavaScript. A report chronicle
	// could not answer shows "unavailable" on its own chart only.
	let { data }: { data: PageData } = $props()

	const GRANULARITIES = [
		{ value: 'day', label: 'Daily' },
		{ value: 'week', label: 'Weekly' },
		{ value: 'month', label: 'Monthly' },
	] as const
</script>

<h1 class="text-xl font-semibold">Analytics</h1>
<p class="mt-1 text-sm text-slate-500">
	Logins and active users across the tenant's applications, from {data.range.from} to {data.range.to}.
</p>

<form method="GET" class="mt-4 flex flex-wrap items-end gap-4 text-sm" data-testid="analytics-controls">
	<label class="flex flex-col gap-1">
		<span class="text-slate-600">From</span>
		<input type="date" name="from" value={data.range.from} class="rounded border border-slate-300 px-2 py-1" />
	</label>
	<label class="flex flex-col gap-1">
		<span class="text-slate-600">To</span>
		<input type="date" name="to" value={data.range.to} class="rounded border border-slate-300 px-2 py-1" />
	</label>
	<label class="flex flex-col gap-1">
		<span class="text-slate-600">Application</span>
		<input
			type="text"
			name="application"
			value={data.range.application}
			placeholder="All applications"
			class="rounded border border-slate-300 px-2 py-1"
		/>
	</label>
	<fieldset class="flex flex-col gap-1">
		<legend class="text-slate-600">Granularity</legend>
		<div class="flex gap-3 py-1">
			{#each GRANULARITIES as g (g.value)}
				<label class="flex items-center gap-1">
					<input type="radio" name="granularity" value={g.value} checked={data.range.granularity === g.value} />
					{g.label}
				</label>
			{/each}
		</div>
	</fieldset>
	<button type="submit" class="rounded bg-slate-900 px-3 py-1.5 text-white">Apply</button>
</form>

<section class="mt-8" aria-labelledby="auth-funnel-heading" data-testid="auth-funnel-section">
	<h2 id="auth-funnel-heading" class="text-lg font-semibold">Auth funnel</h2>
	{#if data.authFunnel.state === 'loaded'}
		<div class="mt-3">
			<AuthFunnelChart
				providers={data.authFunnel.providers}
				failureReasons={data.authFunnel.failureReasons}
				signupConversion={data.authFunnel.signupConversion}
				redemptions={data.authFunnel.redemptions}
			/>
		</div>
	{:else}
		<p data-testid="auth-funnel-unavailable" class="mt-3 rounded border border-slate-200 p-4 text-sm text-slate-600">
			The auth funnel is unavailable: chronicle did not answer. Try again in a moment.
		</p>
	{/if}
</section>

<section id="active-users" class="mt-8" aria-labelledby="active-users-heading" data-testid="active-users-section">
	<h2 id="active-users-heading" class="text-lg font-semibold">Active users</h2>
	{#if data.activeUsers.state === 'loaded'}
		<div class="mt-3">
			<ActiveUsersChart
				series={data.activeUsers.series}
				label={GRANULARITIES.find((g) => g.value === data.range.granularity)?.label + ' active users'}
			/>
		</div>
	{:else}
		<p data-testid="active-users-unavailable" class="mt-3 rounded border border-slate-200 p-4 text-sm text-slate-600">
			Active users are unavailable: chronicle did not answer. Try again in a moment.
		</p>
	{/if}
</section>
