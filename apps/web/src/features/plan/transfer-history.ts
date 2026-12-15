import type { TransferPeriod } from "@spendid/shared";

export type TransferChange =
	| { kind: "new" }
	| { kind: "same" }
	| { kind: "changed"; byMinor: number };

export interface TransferRowView {
	id: string;
	name: string;
	amountMinor: number;
	/** Fraction of the period's total (0–1). */
	share: number;
	/** Against the period before; null when there's nothing earlier to compare with. */
	change: TransferChange | null;
}

export interface PeriodComparison {
	rows: TransferRowView[];
	/** Names sent the period before but not in this one. */
	stopped: string[];
	/** This total minus the period before's, or null for the oldest period. */
	totalChangeMinor: number | null;
}

const key = (name: string) => name.trim().toLowerCase();

/** One earlier period's transfers, each with its share and how it changed from the period before. */
export function comparePeriods(
	period: TransferPeriod,
	before: TransferPeriod | undefined,
): PeriodComparison {
	const earlier = new Map(
		before?.transfers.map((x) => [key(x.name), x.amountMinor]) ?? [],
	);
	const total = period.totalMinor || 1;
	const rows = period.transfers.map((x): TransferRowView => {
		const was = earlier.get(key(x.name));
		const change: TransferChange | null = !before
			? null
			: was === undefined
				? { kind: "new" }
				: was === x.amountMinor
					? { kind: "same" }
					: { kind: "changed", byMinor: x.amountMinor - was };
		return {
			id: x.id,
			name: x.name,
			amountMinor: x.amountMinor,
			share: x.amountMinor / total,
			change,
		};
	});
	const now = new Set(period.transfers.map((x) => key(x.name)));
	return {
		rows,
		stopped:
			before?.transfers
				.filter((x) => !now.has(key(x.name)))
				.map((x) => x.name) ?? [],
		totalChangeMinor: before ? period.totalMinor - before.totalMinor : null,
	};
}
