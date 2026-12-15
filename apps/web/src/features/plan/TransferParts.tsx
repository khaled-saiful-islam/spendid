import { formatMinor, type PeriodKind } from "@spendid/shared";
import { cycleDates } from "@/lib/period-words";
import { appToday, formatDay } from "@/lib/time";
import { transferColor } from "./transfer-drafts";

/** "25 Nov → 24 Dec" for a cycle, "November 2026" for a month. */
export function periodLabel(
	period: { kind: PeriodKind; start: string; end: string },
	today: string = appToday(),
): string {
	return period.kind === "cycle"
		? cycleDates(period.start, period.end, today)
		: formatDay(period.start, { month: "long", year: "numeric" });
}

/** "+RM 50.00" / "−RM 20.00" for a change in money. */
export function signedMoney(minor: number, currency: string): string {
	const sign = minor > 0 ? "+" : minor < 0 ? "−" : "";
	return `${sign}${formatMinor(Math.abs(minor), currency)}`;
}

/** Each transfer's share of the period as one thin bar. */
export function ShareBar({
	shares,
	className,
}: {
	shares: number[];
	className?: string;
}) {
	return (
		<span
			aria-hidden="true"
			className={`flex gap-0.5 overflow-hidden rounded-full ${className ?? "h-1.5"}`}
		>
			{shares.map((share, i) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: colours follow list position
					key={i}
					className="h-full"
					style={{
						flexGrow: share,
						flexBasis: 0,
						minWidth: 3,
						backgroundColor: transferColor(i),
					}}
				/>
			))}
		</span>
	);
}
