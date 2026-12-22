---
title: Users guide
updated: 2026-11-28
status: draft
---

# authstar for users

authstar signs you in to the applications a tenant runs behind it and tells those applications what you are entitled to. Most of it is invisible: you log in through the provider the application offers and arrive back in the application with a session.

## Self-service widgets

An application can embed authstar's Web Components to show you your own account data without leaving the page. They talk to the application's own origin under `/_authstar/me/`, so they work wherever the application does.

| Widget | Shows | Reads |
|--------|-------|-------|
| `<authstar-subscription-status>` | Your current plan and its status (`active`, `trialing`, `past_due`, `canceled`, and the other states Stripe reports), and when the current period ends; "No active subscription" when you have none | `/_authstar/me/subscription` |
| `<authstar-upgrade-button>` | A link to the application's upgrade page | nothing |

If a widget shows an error instead of your data, you are signed out, or authstar or the application's billing service is briefly unavailable; signing in again fixes the first, and trying again in a few seconds the second.

## The admin app's Overview and Analytics

The admin app opens on the Overview. It shows up to three tiles, each only when your account holds its permission. An account with none of the three sees an empty Overview.

| Tile | Permission | Shows | Links to |
|------|------------|-------|----------|
| Active users | `analytics:read` | The newest day's distinct users and a sparkline of the last 30 days | Analytics |
| Revenue | `billing:read` | Monthly recurring revenue, active subscriptions, and counts by status and by plan | Billing |
| Recent activity | `activity:read` | The 20 newest entries of the tenant's activity, with "acting as" when an operator acted | nothing yet |

Revenue shows its amount without a currency symbol: it is in the currency of your Stripe prices. Recent activity lists what tower records; billing and messaging activity is not in it yet.

Analytics, with `analytics:read`, charts the auth funnel and active users. The auth funnel shows logins succeeded and failed by identity provider, failures by reason, signups against logins, and invite redemptions as a count. Active users shows distinct users per day, week, or month. Choose the dates, which are whole UTC days and default to the last 30, the granularity, and optionally one application.

Each tile and chart loads on its own. "Unavailable" means the service behind it did not answer; the rest of the page still works, and reloading tries again.

## Plan roles and non-payment

A plan grants its roles when a subscription to it starts. When the subscription lapses, keep removes those roles again. Whatever else the account or organization holds stays.

A role the plan grants is removed on degrade even when an admin granted it as well. Tower keeps no record of where a role came from ([ADR 0108](../../design/adrs/0108-plan-mappings-grant-roles-granted-roles-is-tower-s-set-in-effect.md)).

To keep a role through non-payment, give it a name no plan mapping uses.

## Plan mappings

A plan mapping ties one of your Stripe prices to the roles a subscriber gets. In the admin app, open Billing, then Plan mappings, then New: the form lists your active Stripe prices, each with its product name, amount, and interval, read live from your own Stripe account.

To map a price the list does not show, such as one whose product is archived, paste its price ID instead. A pasted ID is used over the one chosen from the list.

The roles you map are removed again when a subscription lapses, as [Plan roles and non-payment](#plan-roles-and-non-payment) says.

## Upgrading to a paid plan

An application can offer its users a paid plan through authstar. The application shows an upgrade button (`<authstar-upgrade-button>`). It links to `/_authstar/upgrade` on the application's own address, so you never leave the site you are on.

### Choosing a plan

You must be signed in. If you are not, you are sent to sign in first and then brought back.

The page lists the plans the service offers. Each plan shows its name, its price, and whether it is billed per month or per year. Choose a plan to go on.

If no plan is on offer, the page says so. If the service has not set up payments yet, or the plan you chose is no longer offered, the page says that instead. Choose another plan, or try again later.

### Paying

Choosing a plan takes you to Stripe's own checkout page. You enter your payment details there, not on the application's site. authstar never sees your card.

### After checkout

- **Payment went through.** The success page thanks you. Your new plan takes effect once Stripe confirms the payment, usually within a minute. You can then close the tab and return to the application.
- **You cancelled.** The cancelled page says you were not charged and your plan has not changed. You can close the tab, or choose a plan again.

Both pages are on the same address you started from.
