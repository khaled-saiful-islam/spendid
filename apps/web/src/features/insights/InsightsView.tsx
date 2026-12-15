import { formatMinor } from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Play, Sparkles } from "lucide-react";
import { useState } from "react";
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
 * The month's Wrapped as a poster: the one deep-blue card in the app, with the coin's dotted
 * rim as its mark, the month's personality, and four numbers from the story.
 */
function WrappedTeaser({ month }: { month: string }) {
	const { data } = useQuery(wrappedQuery(month));
	if (!data)
		return <div className="h-52 animate-pulse rounded-panel bg-surface-2" />;
	const name = monthName(month, { month: "long" });
	const money = (m: number) => formatMinor(m, data.currency);
	const stats = [
		{ label: t("Spent"), value: money(data.totalMinor) },
		{ label: t("Expenses"), value: String(data.count) },
		{ label: t("No-spend days"), value: String(data.noSpendDays) },
		...(data.topMerchant
			? [{ label: t("Top shop"), value: data.topMerchant.name }]
			: []),
	];
	return (
		<Link
			to="/app/wrapped"
			search={{ month }}
			className="group relative block overflow-hidden rounded-panel bg-poster p-5 text-white shadow-lift"
		>
			<svg
				viewBox="0 0 64 64"
				className="pointer-events-none absolute -top-16 -right-16 size-56 text-white/15 transition-transform duration-700 group-hover:rotate-12"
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
			<span className="relative flex items-center gap-1.5 text-[0.85rem] font-medium text-white/80">
				<Sparkles className="size-4" aria-hidden="true" />
				{data.inProgress
					? t("Money Wrapped · {month} so far", { month: name })
					: t("Money Wrapped · your {month}", { month: name })}
			</span>
			<span className="relative mt-2 block text-[1.6rem] leading-tight font-bold tracking-[-0.02em]">
				{t(data.personality.title)}
			</span>
			<span className="relative mt-1 block max-w-[34ch] text-[0.92rem] leading-snug text-white/85">
				{personalityLine(data)}
			</span>
			<dl className="relative mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/20 pt-4">
				{stats.map((x) => (
					<div
						key={x.label}
						className="flex min-w-0 flex-col-reverse justify-end"
					>
						<dt className="mt-0.5 text-[0.75rem] text-white/85">{x.label}</dt>
						<dd
							data-money
							className="num text-[1rem] leading-tight font-semibold break-words"
						>
							{x.value}
						</dd>
					</div>
				))}
			</dl>
			<span className="relative mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[0.92rem] font-semibold text-poster transition-transform group-active:scale-[0.97]">
				<Play className="size-3.5 fill-current" aria-hidden="true" />
				{t("Play the story")}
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
