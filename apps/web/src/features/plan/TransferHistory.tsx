import {
	formatMinor,
	type PeriodKind,
	type TransferPeriod,
} from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { MaybeAlert } from "@/components/form/Alert";
import { t } from "@/i18n";
import { transferHistoryQuery } from "@/lib/money-api";
import { cycleDates } from "@/lib/period-words";
import { appToday, formatDay } from "@/lib/time";

/** "25 Nov → 24 Dec" for a cycle, "November 2026" for a month. */
export function periodLabel(
	period: { kind: PeriodKind; start: string; end: string },
	today: string = appToday(),
): string {
	return period.kind === "cycle"
		? cycleDates(period.start, period.end, today)
		: formatDay(period.start, { month: "long", year: "numeric" });
}

function EarlierPeriod({
	period,
	currency,
}: {
	period: TransferPeriod;
	currency: string;
}) {
	return (
		<li className="space-y-1.5 border-t border-line pt-3 first:border-0 first:pt-0">
			<div className="flex items-baseline justify-between gap-3">
				<span className="font-semibold">{periodLabel(period)}</span>
				<span data-money className="num font-semibold">
					{formatMinor(period.totalMinor, currency)}
				</span>
			</div>
			{period.transfers.length === 0 ? (
				<p className="text-[0.9rem] text-ink-soft">{t("No transfers")}</p>
			) : (
				<ul className="space-y-1">
					{period.transfers.map((x) => (
						<li
							key={x.id}
							className="flex justify-between gap-3 text-[0.9rem] text-ink-soft"
						>
							<span className="min-w-0 truncate">{x.name}</span>
							<span data-money className="num shrink-0">
								{formatMinor(x.amountMinor, currency)}
							</span>
						</li>
					))}
				</ul>
			)}
		</li>
	);
}

/** Pay yourself first: what went out in earlier periods. View only; hidden until there are any. */
export function TransferHistory({
	currency,
	kind,
}: {
	currency: string;
	kind: PeriodKind;
}) {
	const { data, isError, refetch } = useQuery(transferHistoryQuery);
	if (isError)
		return (
			<div className="flex flex-wrap items-center gap-3">
				<MaybeAlert
					tone="error"
					message={t("Couldn't load earlier transfers.")}
				/>
				<button
					type="button"
					onClick={() => void refetch()}
					className="h-11 rounded-full px-4 font-semibold text-plum-500 hover:bg-surface-2"
				>
					{t("Try again")}
				</button>
			</div>
		);
	if (!data || data.length === 0) return null;
	return (
		<details className="rounded-panel border border-line bg-surface p-3 sm:p-4">
			<summary className="flex min-h-11 cursor-pointer items-center font-semibold">
				{kind === "cycle" ? t("Earlier cycles") : t("Earlier months")}
			</summary>
			<ul className="mt-3 space-y-3">
				{data.map((period) => (
					<EarlierPeriod
						key={period.start}
						period={period}
						currency={currency}
					/>
				))}
			</ul>
		</details>
	);
}
