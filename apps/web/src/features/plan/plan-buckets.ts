import type { BudgetLine, Category, Summary } from "@spendid/shared";
import { t } from "@/i18n";

/** One line of the plan: money planned for something, and how much of it is used. */
export interface Bucket {
	key: string;
	label: string;
	plannedMinor: number;
	usedMinor: number;
	/** CSS colour for its dot and bar. */
	color: string;
	/** Kept aside up front (transfers, savings) rather than spent through the period. */
	locked?: boolean;
}

/** Just enough of the summary to know where today sits in the period. */
export interface PeriodPosition {
	period: { days: number };
	daysLeft: number;
}

/** How far into the period today is (0–1), from the period itself so cycles are right too. */
export function periodElapsed(summary: PeriodPosition): {
	dayN: number;
	days: number;
	elapsed: number;
} {
	const days = Math.max(1, summary.period.days);
	const dayN = Math.min(days, Math.max(1, days - summary.daysLeft + 1));
	return { dayN, days, elapsed: dayN / days };
}

function fiftyThirtyTwenty(
	summary: Summary,
	categories: Map<string, Category>,
): Bucket[] {
	const income = summary.incomeMinor ?? 0;
	const spentBy = (kind: Category["kind"]) =>
		summary.byCategory
			.filter((c) => categories.get(c.categoryId)?.kind === kind)
			.reduce((s, c) => s + c.spentMinor, 0);
	return [
		{
			key: "need",
			label: t("Needs"),
			plannedMinor: Math.round(income * 0.5),
			usedMinor: spentBy("need"),
			color: "var(--tint-teal)",
		},
		{
			key: "want",
			label: t("Wants"),
			plannedMinor: Math.round(income * 0.3),
			usedMinor: spentBy("want"),
			color: "var(--tint-violet)",
		},
		{
			key: "save",
			label: t("Savings"),
			plannedMinor: Math.round(income * 0.2),
			usedMinor: summary.reservedMinor,
			color: "var(--accent)",
			locked: true,
		},
	];
}

function byLimits(
	summary: Summary,
	categories: Category[],
	budgets: BudgetLine[],
): Bucket[] {
	const spent = new Map(
		summary.byCategory.map((c) => [c.categoryId, c.spentMinor]),
	);
	const lines: Bucket[] = budgets
		.map((b) => {
			const c = categories.find((x) => x.id === b.categoryId);
			return {
				key: b.categoryId,
				label: c?.name ?? t("Category"),
				plannedMinor: b.monthlyLimitMinor,
				usedMinor: spent.get(b.categoryId) ?? 0,
				color: `var(--tint-${c?.tint ?? "slate"}, var(--tint-slate))`,
			};
		})
		.sort((a, b) => b.plannedMinor - a.plannedMinor);
	return summary.reservedMinor > 0
		? [
				...lines,
				{
					key: "save",
					label: t("Savings"),
					plannedMinor: summary.reservedMinor,
					usedMinor: summary.reservedMinor,
					color: "var(--accent)",
					locked: true,
				},
			]
		: lines;
}

/**
 * Pay yourself first: what's left after transfers and bills still due is "To spend" (the
 * same "left" Home shows); transfers are one line.
 */
function payYourselfFirst(summary: Summary): Bucket[] {
	const income = summary.incomeMinor ?? 0;
	const spend: Bucket = {
		key: "spend",
		label: t("To spend"),
		plannedMinor: Math.max(
			0,
			income - summary.reservedMinor - summary.bills.minor,
		),
		usedMinor: summary.monthSpentMinor,
		color: "var(--accent)",
	};
	if (summary.transfers.length === 0) return [spend];
	return [
		spend,
		{
			key: "transfers",
			label:
				summary.transfers.length === 1
					? t("1 transfer")
					: t("{n} transfers", { n: summary.transfers.length }),
			plannedMinor: summary.reservedMinor,
			usedMinor: summary.reservedMinor,
			color: "var(--tint-teal)",
			locked: true,
		},
	];
}

/** The plan's lines for the person's budget style. */
export function planBuckets(
	summary: Summary,
	categoryMap: Map<string, Category>,
	categories: Category[],
	budgets: BudgetLine[],
): Bucket[] {
	if (summary.method === "fifty_thirty_twenty")
		return fiftyThirtyTwenty(summary, categoryMap);
	if (summary.method === "pay_yourself_first") return payYourselfFirst(summary);
	return byLimits(summary, categories, budgets);
}

export type Verdict =
	| { tone: "over"; bucket: Bucket; byMinor: number }
	| { tone: "ahead"; bucket: Bucket; usedPct: number; gonePct: number }
	| { tone: "ok"; dayN: number; days: number };

/** The one thing worth saying about the plan today. */
export function planVerdict(
	buckets: Bucket[],
	summary: PeriodPosition,
): Verdict {
	const { dayN, days, elapsed } = periodElapsed(summary);
	const spending = buckets.filter((b) => !b.locked && b.plannedMinor > 0);
	const over = spending
		.filter((b) => b.usedMinor > b.plannedMinor)
		.sort(
			(a, b) => b.usedMinor - b.plannedMinor - (a.usedMinor - a.plannedMinor),
		)[0];
	if (over)
		return {
			tone: "over",
			bucket: over,
			byMinor: over.usedMinor - over.plannedMinor,
		};
	const ahead = spending
		.filter((b) => b.usedMinor / b.plannedMinor > elapsed + 0.1)
		.sort(
			(a, b) => b.usedMinor / b.plannedMinor - a.usedMinor / a.plannedMinor,
		)[0];
	if (ahead)
		return {
			tone: "ahead",
			bucket: ahead,
			usedPct: Math.round((ahead.usedMinor / ahead.plannedMinor) * 100),
			gonePct: Math.round(elapsed * 100),
		};
	return { tone: "ok", dayN, days };
}
