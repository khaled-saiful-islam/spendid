import { addDays, formatMinor, type Summary } from "@spendid/shared";
import { Link } from "@tanstack/react-router";
import { CountUp } from "@/components/money/CountUp";
import { SafeDial } from "@/components/money/SafeDial";
import { buttonClass } from "@/components/ui/Button";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { shortDay } from "@/lib/period-words";
import { MonthBars } from "./MonthBars";

/** The sentence under the number: the daily amount, minus what today has already used. */
function reasonFor(summary: Summary): string {
	const { safe, homeCurrency: cur, daysLeft } = summary;
	const money = (m: number) => formatMinor(m, cur);
	const cycle = summary.period.kind === "cycle";
	if (safe.leftThisMonthMinor < 0)
		return cycle
			? t("Keep today to the essentials. Your next cycle starts {date}.", {
					date: shortDay(addDays(summary.period.end, 1)),
				})
			: t("Keep today to the essentials. The 1st brings a fresh month.");
	if (safe.status === "over") {
		const tomorrow = Math.max(
			0,
			Math.floor(safe.leftThisMonthMinor / Math.max(1, daysLeft - 1)),
		);
		return t("No stress — tomorrow starts fresh at about {amount}.", {
			amount: money(tomorrow),
		});
	}
	const spentToday = summary.today.reduce((s, x) => s + x.homeAmountMinor, 0);
	const daily = t(
		daysLeft === 1
			? "{amount} a day for the next day"
			: "{amount} a day for the next {n} days",
		{ amount: money(safe.dailyAllowanceMinor), n: daysLeft },
	);
	return spentToday > 0
		? t("{daily}, minus {spent} spent today.", {
				daily,
				spent: money(spentToday),
			})
		: `${daily}.`;
}

/** What's taken out before the daily amount: transfers or savings, and bills still due. */
function keptAsideFor(summary: Summary): string | null {
	const money = (m: number) => formatMinor(m, summary.homeCurrency);
	const parts = [
		summary.reservedMinor > 0
			? t(
					summary.method === "pay_yourself_first"
						? "{amount} for transfers"
						: "{amount} for savings",
					{ amount: money(summary.reservedMinor) },
				)
			: null,
		summary.bills.minor > 0
			? t(
					summary.bills.items.length === 1
						? "{amount} for a bill still due"
						: "{amount} for {n} bills still due",
					{ amount: money(summary.bills.minor), n: summary.bills.items.length },
				)
			: null,
	].filter((p): p is string => p !== null);
	return parts.length
		? t("Kept aside first: {kept}.", { kept: parts.join(t(" and ")) })
		: null;
}

/** The heart of Spendid: one number, how much of it is left today, the reason, and the last 7 days. */
export function SafeCard({ summary }: { summary: Summary }) {
	const { safe, homeCurrency: cur, period } = summary;
	const kept = keptAsideFor(summary);

	if (safe.status === "no-income") {
		return (
			<section className="rounded-panel bg-surface p-5 shadow-lift">
				<p className="text-[0.95rem] font-medium text-ink-soft">
					{t("Safe to spend today")}
				</p>
				<h2 className="mt-1 max-w-[26ch] text-[1.2rem] leading-snug font-semibold">
					{t("Add your monthly income to see your daily number.")}
				</h2>
				<Link
					to="/onboarding"
					search={{ edit: true }}
					className={buttonClass("coin", "md", "mt-4")}
				>
					{t("Add income")}
				</Link>
			</section>
		);
	}

	const monthOver = safe.leftThisMonthMinor < 0;
	const over = safe.status === "over";
	const cycle = period.kind === "cycle";
	const label = monthOver
		? cycle
			? t("This cycle is over budget by")
			: t("This month is over budget by")
		: over
			? t("Over today's amount by")
			: t("Safe to spend today");
	// Only trouble earns a badge; the chart below speaks to the period's pace.
	const status = monthOver
		? { text: t("Over budget"), tone: "bg-over/12 text-over" }
		: over
			? { text: t("Over today"), tone: "bg-warn/14 text-warn" }
			: null;

	return (
		<section
			aria-labelledby="safe-label"
			className="rounded-panel bg-surface p-5 shadow-lift"
		>
			<div className="flex items-center gap-4">
				<div className="min-w-0 flex-1">
					<p
						id="safe-label"
						className="text-[0.92rem] font-medium text-ink-soft"
					>
						{label}
					</p>
					<CountUp
						minor={Math.abs(
							monthOver ? safe.leftThisMonthMinor : safe.safeTodayMinor,
						)}
						currency={cur}
						quietCurrency
						className={cn(
							"num mt-0.5 block text-[clamp(2.2rem,10vw,3rem)] leading-[1.05] font-bold tracking-[-0.03em]",
							over || monthOver ? "text-over" : "text-ink",
						)}
					/>
					{status && (
						<span
							className={cn(
								"mt-2 inline-block rounded-full px-2.5 py-1 text-[0.78rem] font-semibold",
								status.tone,
							)}
						>
							{status.text}
						</span>
					)}
				</div>
				<SafeDial
					remainingMinor={Math.max(0, safe.safeTodayMinor)}
					allowanceMinor={safe.dailyAllowanceMinor}
					compact
					className="w-24 shrink-0 sm:w-28"
				/>
			</div>
			<p
				data-money
				className="mt-4 border-t border-line pt-3 text-[0.92rem] leading-snug text-ink-soft"
			>
				{reasonFor(summary)}
			</p>
			{kept && (
				<p
					data-money
					className="mt-1 text-[0.82rem] leading-snug text-ink-faint"
				>
					{kept}
				</p>
			)}
			<MonthBars summary={summary} />
		</section>
	);
}
