import { monthPace, type Pace, type Summary } from "@spendid/shared";

export interface PeriodPace {
	pace: Pace;
	/** Money for spending this period: income after the set-aside. */
	budgetMinor: number;
	/** An even day's share of that money. */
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
	return { pace, budgetMinor, evenDayMinor: Math.round(budgetMinor / days) };
}
