import { formatMinor } from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Play, Sparkles } from "lucide-react";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { t } from "@/i18n";
import {
	heatmapQuery,
	monthName,
	recurringQuery,
	shiftMonth,
	thisMonth,
	wrappedQuery,
} from "@/lib/insights-api";
import { summaryQuery } from "@/lib/money-api";
import { personalityLine } from "../wrapped/slides";
import { Heatmap } from "./Heatmap";
import { MoneyFlow } from "./MoneyFlow";
import { Subscriptions } from "./Subscriptions";

/**
 * The month's Wrapped, in plain words: what was spent, how often, the month's personality
 * (what kind of month it was), and the way into the full story.
 */
function WrappedTeaser({ month }: { month: string }) {
	const { data } = useQuery(wrappedQuery(month));
	if (!data)
		return <div className="h-52 animate-pulse rounded-panel bg-surface-2" />;
	const name = monthName(month, { month: "long" });
	const facts = [
		t(data.count === 1 ? "1 expense" : "{n} expenses", { n: data.count }),
		t(data.noSpendDays === 1 ? "1 no-spend day" : "{n} no-spend days", {
			n: data.noSpendDays,
		}),
	].join(" · ");
	return (
		<Link
			to="/app/wrapped"
			search={{ month }}
			className="group relative block overflow-hidden rounded-panel bg-accent-soft p-5 shadow-lift transition-transform hover:-translate-y-0.5"
		>
			<svg
				viewBox="0 0 64 64"
				className="pointer-events-none absolute -top-14 -right-14 size-48 text-accent/20 transition-transform duration-700 group-hover:rotate-12"
				aria-hidden="true"
			>
				<circle
					cx="32"
					cy="32"
					r="23"
					fill="none"
					stroke="currentColor"
					strokeWidth="3"
					strokeDasharray="2 5"
				/>
			</svg>
			<span className="relative flex items-center gap-1.5 text-[0.85rem] font-semibold text-accent">
				<Sparkles className="size-4" aria-hidden="true" />
				{data.inProgress
					? t("Spent in {month} so far", { month: name })
					: t("Spent in {month}", { month: name })}
			</span>
			<span
				data-money
				className="num relative mt-1 block text-[2rem] leading-tight font-bold tracking-[-0.02em]"
			>
				{formatMinor(data.totalMinor, data.currency)}
			</span>
			<span className="relative mt-0.5 block text-[0.92rem] text-ink-soft">
				{facts}
			</span>
			<span className="relative mt-4 block rounded-tile bg-surface p-3.5">
				<span className="block text-[0.75rem] font-medium text-ink-soft">
					{t("Your money personality")}
				</span>
				<span className="mt-0.5 block font-semibold">
					{t(data.personality.title)}
				</span>
				<span className="block text-[0.88rem] leading-snug text-ink-soft">
					{personalityLine(data)}
				</span>
			</span>
			<span
				className={buttonClass(
					"coin",
					"md",
					"relative mt-4 transition-transform group-active:scale-[0.97]",
				)}
			>
				<Play className="size-3.5 fill-current" aria-hidden="true" />
				{t("Watch your month's story")}
			</span>
		</Link>
	);
}

/** The money-flow chart for a month (income and savings from the current plan). */
function FlowSection({ month }: { month: string }) {
	const { data } = useQuery(wrappedQuery(month));
	const { data: summary } = useQuery(summaryQuery);
	if (!data || !summary) return null;
	return (
		<MoneyFlow
			data={data}
			incomeMinor={summary.incomeMinor}
			reservedMinor={summary.reservedMinor}
			savedLabel={
				summary.method === "pay_yourself_first"
					? t("Transfers and savings")
					: undefined
			}
		/>
	);
}

/** Insights: the month as a heatmap, its Wrapped story, and subscriptions found in spending. */
export function InsightsView() {
	const [month, setMonth] = useState(thisMonth());
	const current = thisMonth();
	const heat = useQuery(heatmapQuery(month));
	const recurring = useQuery(recurringQuery);

	return (
		<div className="space-y-4 sm:space-y-5">
			<div className="flex items-center justify-between gap-2 rounded-full bg-surface p-1 shadow-lift">
				<button
					type="button"
					onClick={() => setMonth(shiftMonth(month, -1))}
					aria-label={t("Previous month")}
					className="grid size-11 place-items-center rounded-full hover:bg-surface-2"
				>
					<ChevronLeft className="size-5" aria-hidden="true" />
				</button>
				<p className="text-center font-semibold" aria-live="polite">
					{monthName(month)}
				</p>
				<button
					type="button"
					onClick={() => setMonth(shiftMonth(month, 1))}
					disabled={month >= current}
					aria-label={t("Next month")}
					className="grid size-11 place-items-center rounded-full hover:bg-surface-2 disabled:opacity-30"
				>
					<ChevronRight className="size-5" aria-hidden="true" />
				</button>
			</div>
			<WrappedTeaser month={month} />
			<FlowSection month={month} />
			<section className="rounded-panel bg-surface p-4 shadow-lift sm:p-5">
				{heat.data ? (
					<Heatmap data={heat.data} />
				) : (
					<div className="h-72 animate-pulse rounded-tile bg-surface-2" />
				)}
			</section>
			{recurring.data ? (
				<Subscriptions data={recurring.data} />
			) : (
				<div className="h-40 animate-pulse rounded-panel bg-surface-2" />
			)}
		</div>
	);
}
