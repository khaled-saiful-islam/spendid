import type { Summary } from "@spendid/shared";
import { Link } from "@tanstack/react-router";
import { CountUp } from "@/components/money/CountUp";
import { SafeDial } from "@/components/money/SafeDial";
import { buttonClass } from "@/components/ui/Button";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { MonthBars } from "./MonthBars";

/** The heart of Spendid: one number, how much of it is left today, and the period day by day. */
export function SafeCard({ summary }: { summary: Summary }) {
	const { safe, homeCurrency: cur, period } = summary;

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
			<MonthBars summary={summary} />
		</section>
	);
}
