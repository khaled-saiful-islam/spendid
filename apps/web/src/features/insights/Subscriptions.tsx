import { formatMinor, type RecurringOverview } from "@spendid/shared";
import { CalendarClock, TrendingUp } from "lucide-react";
import { CategoryIcon } from "@/components/money/CategoryIcon";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { formatDay } from "@/lib/time";
import { type BillGroup, groupBills } from "./bills-due";

const CADENCE = {
	weekly: t("Every week"),
	monthly: t("Every month"),
	yearly: t("Every year"),
} as const;
const shortDay = (day: string) =>
	formatDay(day, {
		day: "numeric",
		month: "short",
	});

/** "3 payments late", "Due 18 Dec", "2 payments, next 20 Dec". */
function dueLine(b: BillGroup): string {
	if (b.late > 0 && b.late === b.count)
		return t(b.late === 1 ? "1 payment late" : "{n} payments late", {
			n: b.late,
		});
	if (b.late > 0)
		return t("{n} late, next due {date}", {
			n: b.late,
			date: shortDay(b.nextDay),
		});
	return b.count === 1
		? t("Due {date}", { date: shortDay(b.nextDay) })
		: t("{n} payments, next {date}", {
				n: b.count,
				date: shortDay(b.nextDay),
			});
}

/** Subscriptions and bills Spendid found, price rises flagged, and what's still due this month. */
export function Subscriptions({ data }: { data: RecurringOverview }) {
	const money = (minor: number) => formatMinor(minor, data.currency);
	const bills = groupBills(data.billsDue.items);
	return (
		<section aria-labelledby="subs-heading" className="space-y-2.5">
			<SectionHeader
				id="subs-heading"
				title={t("Subscriptions and bills")}
				sub={
					<span data-money>
						{data.items.length > 0
							? t("About {amount} a month, found from your spending.", {
									amount: money(data.monthlyMinor),
								})
							: bills.length > 0
								? t("Your subscriptions and what they still need this month.")
								: t(
										"Once the same shop charges you on a steady rhythm, it shows up here.",
									)}
					</span>
				}
			/>
			{bills.length > 0 && (
				<div className="overflow-hidden rounded-panel bg-surface shadow-lift">
					<div className="flex items-center gap-3 px-4 pt-4 pb-3">
						<span className="grid size-10 shrink-0 place-items-center rounded-full bg-warn/14 text-warn">
							<CalendarClock className="size-[1.15rem]" aria-hidden="true" />
						</span>
						<div data-money className="min-w-0 flex-1">
							<p className="font-semibold">
								{t("Still due this month: {amount}", {
									amount: money(data.billsDue.minor),
								})}
							</p>
							<p className="text-[0.85rem] text-ink-soft">
								{t("Already kept aside in your safe-to-spend.")}
							</p>
						</div>
					</div>
					<ul className="divide-y divide-line border-t border-line">
						{bills.map((b) => (
							<li
								key={b.merchant}
								className="flex items-center gap-3 px-4 py-3"
							>
								<span className="min-w-0 flex-1">
									<span className="block font-medium break-words">
										{b.merchant}
									</span>
									<span
										className={cn(
											"block text-[0.85rem]",
											b.late > 0 ? "font-medium text-over" : "text-ink-soft",
										)}
									>
										{dueLine(b)}
									</span>
								</span>
								<span data-money className="num shrink-0 font-semibold">
									{money(b.totalMinor)}
								</span>
							</li>
						))}
					</ul>
				</div>
			)}
			{data.items.length > 0 && (
				<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
					{data.items.map((r) => {
						const rise =
							r.previousAmountMinor !== null
								? r.amountMinor - r.previousAmountMinor
								: 0;
						return (
							<li
								key={r.merchantKey}
								className="flex items-center gap-3 px-4 py-3"
							>
								<CategoryIcon icon={r.icon} tint={r.tint} />
								<span className="min-w-0 flex-1">
									<span className="block font-medium break-words">
										{r.merchant}
									</span>
									<span className="block text-[0.85rem] text-ink-soft">
										{t("{cadence}, next around {date}", {
											cadence: CADENCE[r.cadence],
											date: shortDay(r.nextDay),
										})}
									</span>
									{rise > 0 && (
										<span
											data-money
											className="mt-1 inline-flex items-center gap-1 rounded-full bg-over/12 px-2 py-0.5 text-[0.78rem] font-semibold text-over"
										>
											<TrendingUp className="size-3.5" aria-hidden="true" />{" "}
											{t("Went up {amount}", { amount: money(rise) })}
										</span>
									)}
								</span>
								<span data-money className="num shrink-0 font-semibold">
									{money(r.amountMinor)}
								</span>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}
