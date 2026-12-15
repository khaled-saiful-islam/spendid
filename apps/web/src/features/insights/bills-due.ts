import type { RecurringOverview } from "@spendid/shared";

type DueItem = RecurringOverview["billsDue"]["items"][number];

export interface BillGroup {
	merchant: string;
	totalMinor: number;
	/** Payments still due to this shop, late ones included. */
	count: number;
	late: number;
	/** The next payment that isn't late yet, or the first late one when all are. */
	nextDay: string;
}

/**
 * One row per shop: a weekly gym missed six times is one line saying so, not six. Shops with
 * late payments come first, then the soonest due.
 */
export function groupBills(items: readonly DueItem[]): BillGroup[] {
	const byShop = new Map<string, DueItem[]>();
	for (const item of items)
		byShop.set(item.merchant, [...(byShop.get(item.merchant) ?? []), item]);

	const rows = [...byShop].map(([merchant, due]): BillGroup => {
		const days = due.map((d) => d.day).sort();
		const upcoming = due
			.filter((d) => !d.late)
			.map((d) => d.day)
			.sort();
		return {
			merchant,
			totalMinor: due.reduce((sum, d) => sum + d.amountMinor, 0),
			count: due.length,
			late: due.filter((d) => d.late).length,
			nextDay: upcoming[0] ?? days[0] ?? "",
		};
	});
	return rows.sort(
		(a, b) =>
			Number(b.late > 0) - Number(a.late > 0) ||
			a.nextDay.localeCompare(b.nextDay),
	);
}
