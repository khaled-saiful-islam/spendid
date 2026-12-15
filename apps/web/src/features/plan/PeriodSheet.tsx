import { formatMinor, type TransferPeriod } from "@spendid/shared";
import { useRef } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { periodLabel, ShareBar, signedMoney } from "./TransferParts";
import { transferColor } from "./transfer-drafts";
import { comparePeriods, type TransferChange } from "./transfer-history";

function ChangeTag({
	change,
	currency,
}: {
	change: TransferChange | null;
	currency: string;
}) {
	if (!change || change.kind === "same") return null;
	if (change.kind === "new")
		return (
			<span className="rounded-full bg-accent-soft px-1.5 py-px text-[0.78rem] font-semibold text-accent">
				{t("New")}
			</span>
		);
	return (
		<span
			data-money
			className={cn(
				"num text-[0.8rem] font-medium",
				change.byMinor > 0 ? "text-safe" : "text-ink-soft",
			)}
		>
			{signedMoney(change.byMinor, currency)}
		</span>
	);
}

/** One earlier period in full: the total, each transfer's share, and what changed. */
export function PeriodSheet({
	period,
	before,
	currency,
	onClose,
}: {
	period?: TransferPeriod;
	before?: TransferPeriod;
	currency: string;
	onClose: () => void;
}) {
	// Keep the last period on screen while the sheet slides away.
	const last = useRef<{
		period: TransferPeriod;
		before?: TransferPeriod;
	} | null>(null);
	if (period) last.current = { period, before };
	const shown = last.current;

	return (
		<Sheet
			open={Boolean(period)}
			onClose={onClose}
			title={shown ? periodLabel(shown.period) : ""}
		>
			{shown && <PeriodDetail {...shown} currency={currency} />}
		</Sheet>
	);
}

function PeriodDetail({
	period,
	before,
	currency,
}: {
	period: TransferPeriod;
	before?: TransferPeriod;
	currency: string;
}) {
	const { rows, stopped, totalChangeMinor } = comparePeriods(period, before);
	const money = (m: number) => formatMinor(m, currency);

	return (
		<div className="space-y-5 pb-2">
			<div>
				<p className="text-[0.92rem] text-ink-soft">{t("Sent out in total")}</p>
				<p
					data-money
					className="num text-[2.2rem] leading-tight font-bold tracking-[-0.03em]"
				>
					{money(period.totalMinor)}
				</p>
				{totalChangeMinor !== null && before && (
					<p data-money className="mt-0.5 text-[0.9rem] text-ink-soft">
						{totalChangeMinor === 0
							? t("Same as {period}", { period: periodLabel(before) })
							: t("{change} on {period}", {
									change: signedMoney(totalChangeMinor, currency),
									period: periodLabel(before),
								})}
					</p>
				)}
			</div>

			{rows.length === 0 ? (
				<p className="rounded-panel bg-surface-2 p-4 text-ink-soft">
					{t("Nothing went out in this period.")}
				</p>
			) : (
				<>
					<ShareBar shares={rows.map((r) => r.share)} className="h-3" />
					<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface-2/60">
						{rows.map((r, i) => (
							<li key={r.id} className="flex items-center gap-3 px-4 py-3">
								<span
									aria-hidden="true"
									className="size-2.5 shrink-0 rounded-full"
									style={{ backgroundColor: transferColor(i) }}
								/>
								<span className="min-w-0 flex-1">
									<span className="block truncate font-medium">{r.name}</span>
									<span className="block text-[0.82rem] text-ink-soft">
										{t("{n}% of the total", { n: Math.round(r.share * 100) })}
									</span>
								</span>
								<span className="flex shrink-0 flex-col items-end gap-0.5">
									<span data-money className="num font-semibold">
										{money(r.amountMinor)}
									</span>
									<ChangeTag change={r.change} currency={currency} />
								</span>
							</li>
						))}
					</ul>
				</>
			)}

			{stopped.length > 0 && (
				<p className="text-[0.92rem] text-ink-soft">
					{t("No longer sent: {names}.", { names: stopped.join(", ") })}
				</p>
			)}
		</div>
	);
}
