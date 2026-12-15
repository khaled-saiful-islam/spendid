import { monthPace, type Pace, type Summary } from "@spendid/shared";

export interface PeriodPace {
	pace: Pace;
	/** Money for spending this period: income after the set-aside. */
	budgetMinor: number;
	/** An even day's share of that money once bills still due are paid. */
	evenDayMinor: number;
}

type PaceInput = Pick<
	Summary,
	"incomeMinor" | "reservedMinor" | "dailyMinor"
> & {
	period: Pick<Summary["period"], "days">;
	bills: Pick<Summary["bills"], "minor">;
};

/** The one reading of this period's pace that Home and Plan both show. */
export function periodPace(s: PaceInput): PeriodPace | null {
	if (s.incomeMinor === null) return null;
	const days = Math.max(1, s.period.days);
	const budgetMinor = s.incomeMinor - s.reservedMinor;
	const pace = monthPace({
		budgetMinor,
		dailyMinor: s.dailyMinor,
		daysInMonth: days,
		billsDueMinor: s.bills.minor,
	});
	// Bills still due come out first, as they do for safe-to-spend, so an average under this
	// share is the same as being on track for the period.
	const evenDayMinor = Math.max(
		0,
		Math.round((budgetMinor - s.bills.minor) / days),
	);
	return { pace, budgetMinor, evenDayMinor };
}
