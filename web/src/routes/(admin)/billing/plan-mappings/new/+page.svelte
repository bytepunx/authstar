<script lang="ts">
	import { enhance } from '$app/forms'
	import SubmitButton, { pendingSubmit } from '$lib/components/SubmitButton.svelte'
	import type { ActionData, PageData } from './$types'

	let { data, form }: { data: PageData; form: ActionData } = $props()
	const pending = $state<Record<string, boolean>>({})

	type StripePriceListing = PageData['prices'][number]

	// Stripe amounts are in the currency's smallest unit; Intl knows how many
	// decimals each currency has, so zero-decimal currencies come out right.
	function priceLabel(price: StripePriceListing): string {
		const currency = price.currency.toUpperCase()
		let amount = 'variable amount'
		if (price.unitAmount !== null) {
			const format = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' })
			const decimals = format.resolvedOptions().maximumFractionDigits ?? 2
			amount = format.format(price.unitAmount / 10 ** decimals)
		}
		return `${price.productName} — ${amount}${price.interval ? ` / ${price.interval}` : ''}`
	}
</script>

<h1 class="text-xl font-semibold">New plan mapping</h1>

{#if form?.formError}
	<p class="mt-4 rounded bg-red-50 p-3 text-sm text-red-700" role="alert">{form.formError}</p>
{/if}

<form method="POST" use:enhance={pendingSubmit(pending, 'create')} class="mt-4 flex max-w-xl flex-col gap-4">
	{#if data.pricesNotice}
		<p class="rounded bg-amber-50 p-3 text-sm text-amber-800" role="status">{data.pricesNotice}</p>
	{/if}

	{#if data.prices.length > 0}
		<label class="flex flex-col gap-1 text-sm">
			Stripe price
			<select name="stripePriceChoice" class="rounded border border-slate-300 px-2 py-1">
				<option value="" selected={!form?.values?.stripePriceChoice}>Choose one of your active prices</option>
				{#each data.prices as price (price.id)}
					<option value={price.id} selected={form?.values?.stripePriceChoice === price.id}>{priceLabel(price)}</option>
				{/each}
			</select>
		</label>
	{/if}

	<label class="flex flex-col gap-1 text-sm">
		{data.prices.length > 0 ? 'Or paste a Stripe price ID not in the list' : 'Stripe price ID'}
		<input
			name="stripePriceId"
			value={form?.values?.stripePriceId ?? ''}
			placeholder="price_..."
			class="rounded border border-slate-300 px-2 py-1"
		/>
		{#if form?.fieldErrors?.stripePriceId}<span class="text-red-600">{form.fieldErrors.stripePriceId}</span>{/if}
	</label>

	<label class="flex flex-col gap-1 text-sm">
		Name
		<input name="name" value={form?.values?.name ?? ''} class="rounded border border-slate-300 px-2 py-1" />
		{#if form?.fieldErrors?.name}<span class="text-red-600">{form.fieldErrors.name}</span>{/if}
	</label>

	<label class="flex flex-col gap-1 text-sm">
		Roles (application:role, comma-separated)
		<input
			name="grantedRoles"
			value={form?.values?.grantedRoles ?? ''}
			placeholder="loci:plan:family, loci:plan:business"
			class="rounded border border-slate-300 px-2 py-1"
		/>
		{#if form?.fieldErrors?.grantedRoles}<span class="text-red-600">{form.fieldErrors.grantedRoles}</span>{/if}
		<span class="text-xs text-slate-500">
			A plan's roles are removed when its subscription lapses, even if an admin also granted the same role. Give a role that must survive non-payment a name no plan uses.
		</span>
	</label>

	<label class="flex flex-col gap-1 text-sm">
		Seat limit (blank = unlimited, only meaningful for tenant-scoped subscriptions)
		<input
			name="seatLimit"
			type="number"
			value={form?.values?.seatLimit ?? ''}
			class="rounded border border-slate-300 px-2 py-1"
		/>
	</label>

	<label class="flex flex-col gap-1 text-sm">
		Metered usage key (optional)
		<input name="meter" value={form?.values?.meter ?? ''} class="rounded border border-slate-300 px-2 py-1" />
	</label>

	<label class="flex flex-col gap-1 text-sm">
		API key limit (blank = unlimited, 0 = disallow creating API keys)
		<input
			name="apiKeyLimit"
			type="number"
			min="0"
			value={form?.values?.apiKeyLimit ?? ''}
			class="rounded border border-slate-300 px-2 py-1"
		/>
	</label>

	<div class="flex flex-col gap-1 text-sm">
		API key rate limit (blank = none)
		<div class="flex gap-2">
			<input
				name="apiKeyRateLimitRequestsPerMinute"
				type="number"
				min="1"
				placeholder="requests / minute"
				value={form?.values?.apiKeyRateLimitRequestsPerMinute ?? ''}
				class="w-1/2 rounded border border-slate-300 px-2 py-1"
			/>
			<input
				name="apiKeyRateLimitBurst"
				type="number"
				min="1"
				placeholder="burst (optional)"
				value={form?.values?.apiKeyRateLimitBurst ?? ''}
				class="w-1/2 rounded border border-slate-300 px-2 py-1"
			/>
		</div>
		{#if form?.fieldErrors?.apiKeyRateLimitBurst}<span class="text-red-600"
				>{form.fieldErrors.apiKeyRateLimitBurst}</span
			>{/if}
	</div>

	<SubmitButton pending={pending.create} pendingLabel="Creating..." class="w-fit rounded bg-slate-900 px-3 py-1.5 text-sm text-white"
		>Create</SubmitButton
	>
</form>
