import { formatMinor, type Wrapped } from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { categoriesQuery } from "@/lib/money-api";

type GroupKey = "need" | "want" | "saved" | "free";

/** The chart's blue for needs, its lighter blue for wants, teal for money set aside. */
const GROUP: Record<GroupKey, { label: string; color: string }> = {
	need: { label: "Needs", color: "var(--chart-1)" },
	want: { label: "Wants", color: "var(--chart-2)" },
	saved: { label: "Kept for savings", color: "var(--tint-teal)" },
	free: { label: "Not spent yet", color: "var(--surface-2)" },
};

const KIND_GROUP = { need: "need", want: "want", saving: "saved" } as const;

/** Categories shown before "Show all". */
const TOP = 6;

/**
 * Where the month's money went: one bar for what came in (needs, wants, savings kept aside,
 * not spent yet), then every category ranked biggest first. Tap a category for its expenses.
 */
export function MoneyFlow({
	data,
	incomeMinor,
	reservedMinor,
	savedLabel,
}: {
	data: Wrapped;
	incomeMinor: number | null;
	reservedMinor: number;
	/** Pay yourself first: transfers aren't all savings, so the group says so. */
	savedLabel?: string;
}) {
	const reduce = useReducedMotion();
	const { data: categories = [] } = useQuery(categoriesQuery);
	const [showAll, setShowAll] = useState(false);
	const labelOf = (k: GroupKey) =>
		k === "saved" && savedLabel ? savedLabel : t(GROUP[k].label);
	const money = (m: number) => formatMinor(m, data.currency);

	const sumOf = (k: "need" | "want" | "saving") =>
		data.flow.filter((c) => c.kind === k).reduce((n, c) => n + c.minor, 0);
	const needs = sumOf("need");
	const wants = sumOf("want");
	const savedMinor = reservedMinor + sumOf("saving");
	const spent = data.flow.reduce((n, c) => n + c.minor, 0);
	const income = Math.max(incomeMinor ?? 0, needs + wants + savedMinor);
	const free = Math.max(0, income - needs - wants - savedMinor);
	if (data.flow.length === 0 || income <= 0) return null;

	const groups = (
		[
			{ key: "need", minor: needs },
			{ key: "want", minor: wants },
			{ key: "saved", minor: savedMinor },
			{ key: "free", minor: free },
		] as { key: GroupKey; minor: number }[]
	).filter((g) => g.minor > 0);
	const pct = (m: number, of: number) =>
		Math.round((m / Math.max(1, of)) * 100);
	const ranked = [...data.flow].sort((a, b) => b.minor - a.minor);
	const shown = showAll ? ranked : ranked.slice(0, TOP);
	const biggest = ranked[0]?.minor ?? 1;
	const idOf = new Map(categories.map((c) => [c.name, c.id]));

	return (
		<section
			aria-labelledby="flow-title"
			className="rounded-panel bg-surface p-5 shadow-lift"
		>
			<h2 id="flow-title" className="text-[1.05rem] font-semibold">
				{t("Where your money flowed")}
			</h2>
			<p data-money className="mt-0.5 text-[0.9rem] text-ink-soft">
				{t("{amount} came in this month.", { amount: money(income) })}
			</p>

			<div
				className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full"
				role="img"
				aria-label={groups
					.map(
						(g) =>
							`${labelOf(g.key)}: ${money(g.minor)} (${pct(g.minor, income)}%)`,
					)
					.join(", ")}
			>
				{groups.map((g, i) => (
					<motion.span
						key={g.key}
						title={`${labelOf(g.key)}: ${money(g.minor)}`}
						className="h-full first:rounded-l-full last:rounded-r-full"
						style={{ background: GROUP[g.key].color }}
						initial={reduce ? false : { flexGrow: 0 }}
						animate={{ flexGrow: g.minor }}
						transition={{ delay: reduce ? 0 : i * 0.08, duration: 0.6 }}
					/>
				))}
			</div>
			<ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
				{groups.map((g) => (
					<li key={g.key} className="min-w-0">
						<span className="flex items-center gap-1.5 text-[0.82rem] text-ink-soft">
							<span
								className={cn(
									"size-2 shrink-0 rounded-full",
									g.key === "free" && "ring-1 ring-ink/15 ring-inset",
								)}
								style={{ background: GROUP[g.key].color }}
								aria-hidden="true"
							/>
							{labelOf(g.key)}
						</span>
						<span
							data-money
							className="num mt-0.5 block text-[1.05rem] font-semibold"
						>
							{money(g.minor)}{" "}
							<span className="text-[0.85rem] font-normal text-ink-soft">
								{pct(g.minor, income)}%
							</span>
						</span>
					</li>
				))}
			</ul>

			<div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line pt-4">
				<h3 className="font-sans text-[1rem] font-semibold">
					{t("By category")}
				</h3>
				<p data-money className="num text-[0.85rem] text-ink-soft">
					{t("{amount} spent", { amount: money(spent) })}
				</p>
			</div>
			<ol className="-mx-2 mt-1">
				{shown.map((c, i) => {
					const id = idOf.get(c.name);
					const row = (
						<>
							<span className="flex items-baseline justify-between gap-3">
								<span className="min-w-0 font-medium break-words">
									<span className="num mr-1.5 text-ink-faint">{i + 1}</span>
									{t(c.name)}
								</span>
								<span data-money className="num shrink-0 text-[0.92rem]">
									<span className="font-semibold">{money(c.minor)}</span>{" "}
									<span className="text-ink-soft">{pct(c.minor, spent)}%</span>
								</span>
							</span>
							<span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2">
								<motion.span
									className="block h-full rounded-full"
									style={{ background: GROUP[KIND_GROUP[c.kind]].color }}
									initial={reduce ? false : { width: 0 }}
									animate={{ width: `${(c.minor / biggest) * 100}%` }}
									transition={{ delay: reduce ? 0 : 0.04 * i, duration: 0.5 }}
								/>
							</span>
						</>
					);
					return (
						<li key={c.name}>
							{id ? (
								<Link
									to="/app/activity"
									search={{ category: id }}
									className="group flex items-center gap-2 rounded-tile px-2 py-2 transition-colors hover:bg-surface-2/60"
								>
									<span className="min-w-0 flex-1">{row}</span>
									<span className="sr-only">{t("See these expenses")}</span>
									<ChevronRight
										className="size-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5"
										aria-hidden="true"
									/>
								</Link>
							) : (
								<div className="px-2 py-2">{row}</div>
							)}
						</li>
					);
				})}
			</ol>
			{ranked.length > TOP && (
				<button
					type="button"
					aria-expanded={showAll}
					onClick={() => setShowAll((v) => !v)}
					className="mt-1 -ml-2 inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
				>
					<ChevronDown
						className={cn(
							"size-4 transition-transform",
							showAll && "rotate-180",
						)}
						aria-hidden="true"
					/>
					{showAll
						? t("Show fewer")
						: t("Show all {n} categories", { n: ranked.length })}
				</button>
			)}
		</section>
	);
}
