<script lang="ts">
	import type { ActionData, PageData } from './$types'

	let { data, form }: { data: PageData; form: ActionData } = $props()

	const intervalLabel = { month: 'per month', year: 'per year' } as const
</script>

<!--
	A plain form per plan, without use:enhance: the action answers a 303 to
	Stripe's own Checkout page, a different origin, which the browser follows
	itself (ADR-0065).
-->
<div class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4">
	<h1 class="text-2xl font-semibold">Choose a plan</h1>

	{#if form?.formError}
		<p class="rounded bg-red-50 p-3 text-sm text-red-700" role="alert" data-testid="upgrade-error">{form.formError}</p>
	{/if}

	{#if data.notice}
		<p class="text-sm text-slate-600" data-testid="upgrade-notice">{data.notice}</p>
	{:else if data.plans.length === 0}
		<p class="text-sm text-slate-600" data-testid="upgrade-no-plans">No plans are on offer right now.</p>
	{:else}
		<ul class="flex flex-col gap-3" data-testid="upgrade-plans">
			{#each data.plans as plan (plan.id)}
				<li class="flex items-center justify-between rounded border border-slate-300 px-4 py-3" data-testid={`upgrade-plan-${plan.id}`}>
					<div class="flex flex-col">
						<span class="font-medium">{plan.name}</span>
						<span class="text-sm text-slate-600">
							{#if plan.price}{plan.price} {intervalLabel[plan.interval]}{:else}Price shown at checkout{/if}
						</span>
					</div>
					<form method="POST">
						<input type="hidden" name="planMappingId" value={plan.id} />
						<button type="submit" class="rounded bg-slate-900 px-3 py-1.5 text-sm text-white">Choose {plan.name}</button>
					</form>
				</li>
			{/each}
		</ul>
		<p class="text-sm text-slate-500">You pay on Stripe's secure checkout page.</p>
	{/if}
</div>
