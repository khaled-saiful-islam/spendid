import { z } from "zod";
import { addDays, PERIOD_KINDS } from "./cycle";
import { TransferSchema } from "./transactions";

/** A saved transfer list: it applies from `startsOn` until a later list starts. */
export interface DatedList {
	startsOn: string;
}

/**
 * The list a period uses: the latest one starting on or before the period's last day.
 * A new period with no list of its own carries the last one forward, so it starts as a copy.
 */
export function listForPeriod<T extends DatedList>(
	lists: readonly T[],
	periodEnd: string,
): T | null {
	let best: T | null = null;
	for (const list of lists)
		if (list.startsOn <= periodEnd && (!best || list.startsOn > best.startsOn))
			best = list;
	return best;
}

export interface DayRange {
	start: string;
	end: string;
}

/** The `count` calendar months before the month starting `monthStart`, newest first. */
export function monthsBefore(monthStart: string, count: number): DayRange[] {
	const months: DayRange[] = [];
	let nextStart = monthStart;
	for (let i = 0; i < count; i++) {
		const end = addDays(nextStart, -1);
		const start = `${end.slice(0, 8)}01`;
		months.push({ start, end });
		nextStart = start;
	}
	return months;
}

/** An earlier period's transfers, view only. */
export const TransferPeriodSchema = z.object({
	kind: z.enum(PERIOD_KINDS),
	start: z.string(),
	end: z.string(),
	transfers: z.array(TransferSchema),
	totalMinor: z.number(),
});
export type TransferPeriod = z.infer<typeof TransferPeriodSchema>;

/** How many earlier periods the plan page shows. */
export const TRANSFER_HISTORY_PERIODS = 12;
