import {
	category,
	type Db,
	profile,
	subscription,
	transaction,
} from "@spendid/db";
import {
	type BillingCycle,
	billsStillDue,
	type Charge,
	detectRecurring,
	dueDatesUntil,
	merchantKey,
	type RecurringOverview,
	sameMerchant,
} from "@spendid/shared";
import { and, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { monthBounds } from "../money/summary.service";

const HISTORY_DAYS = 400;

/** The person's currency and time zone, with safe defaults. */
export async function homeOf(
	db: Db,
	userId: string,
): Promise<{ currency: string; timeZone: string }> {
	const [p] = await db
		.select({ currency: profile.homeCurrency, timeZone: profile.timeZone })
		.from(profile)
		.where(eq(profile.userId, userId))
		.limit(1);
	return { currency: p?.currency ?? "MYR", timeZone: p?.timeZone ?? "UTC" };
}

/** About 13 months of named charges, in the person's own days. */
export async function loadCharges(
	db: Db,
	userId: string,
	timeZone: string,
): Promise<Charge[]> {
	const rows = await db
		.select({
			merchant: transaction.merchant,
			amountMinor: transaction.homeAmountMinor,
			day: sql<string>`(${transaction.occurredAt} at time zone ${timeZone})::date::text`,
			categoryId: transaction.categoryId,
			slug: category.slug,
		})
		.from(transaction)
		.innerJoin(category, eq(category.id, transaction.categoryId))
		.where(
			and(
				eq(transaction.userId, userId),
				isNull(transaction.deletedAt),
				isNotNull(transaction.merchant),
				gt(
					transaction.occurredAt,
					sql`now() - make_interval(days => ${HISTORY_DAYS})`,
				),
			),
		);
	return rows.map((r) => ({
		merchant: r.merchant ?? "",
		merchantKey: merchantKey(r.merchant ?? ""),
		amountMinor: r.amountMinor,
		day: r.day,
		categoryId: r.categoryId,
		billLike: r.slug === "bills" || r.slug === "subscriptions",
	}));
}

/** Adds every unpaid payment of the person's own subscriptions due by `until` (overdue counts as today). */
function withSubscriptions(
	detected: RecurringOverview["billsDue"],
	subs: {
		name: string;
		amountMinor: number;
		nextDue: string;
		cycle: BillingCycle;
		dueDay: number;
	}[],
	today: string,
	until: string,
): RecurringOverview["billsDue"] {
	const items = [
		...detected.items,
		...subs.flatMap((s) =>
			dueDatesUntil(s, until).map((day) => ({
				merchant: s.name,
				day: day < today ? today : day,
				amountMinor: s.amountMinor,
				late: day < today,
			})),
		),
	].sort((a, b) => a.day.localeCompare(b.day));
	return { minor: items.reduce((n, i) => n + i.amountMinor, 0), items };
}

/**
 * Subscriptions and bills, plus what's still due in `window` (start and end included; default:
 * this calendar month). Used by Insights and safe-to-spend.
 */
export async function recurringFor(
	db: Db,
	userId: string,
	window?: { today: string; start: string; end: string },
): Promise<RecurringOverview> {
	const { currency, timeZone } = await homeOf(db, userId);
	const [charges, bounds] = await Promise.all([
		loadCharges(db, userId, timeZone),
		monthBounds(db, timeZone),
	]);
	const today = window?.today ?? bounds.today;
	const start = window?.start ?? bounds.monthStart;
	const end =
		window?.end ??
		new Date(Date.parse(`${bounds.nextMonth}T00:00:00Z`) - 86_400_000)
			.toISOString()
			.slice(0, 10);
	const subs = await db
		.select({
			name: subscription.name,
			amountMinor: subscription.amountMinor,
			nextDue: subscription.nextDue,
			cycle: subscription.cycle,
			dueDay: subscription.dueDay,
		})
		.from(subscription)
		.where(
			and(eq(subscription.userId, userId), isNull(subscription.cancelledAt)),
		);
	// Subscriptions the person added win over the same shop found in their spending.
	const added = subs.map((s) => merchantKey(s.name));
	const found = detectRecurring(charges, today).filter(
		(r) => !added.some((k) => sameMerchant(k, r.merchantKey)),
	);
	const cats = found.length
		? await db
				.select({
					id: category.id,
					name: category.name,
					icon: category.icon,
					tint: category.tint,
				})
				.from(category)
				.where(
					inArray(category.id, [...new Set(found.map((r) => r.categoryId))]),
				)
		: [];
	const catOf = new Map(cats.map((c) => [c.id, c]));
	return {
		currency,
		items: found.map((r) => {
			const c = catOf.get(r.categoryId);
			return {
				...r,
				categoryName: c?.name ?? "Other",
				icon: c?.icon ?? "Shapes",
				tint: c?.tint ?? "slate",
			};
		}),
		monthlyMinor: found.reduce((s, r) => s + r.monthlyMinor, 0),
		billsDue: withSubscriptions(
			billsStillDue(found, start, end),
			subs,
			today,
			end,
		),
	};
}
