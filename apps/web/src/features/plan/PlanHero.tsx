import {
	addDays,
	type BudgetLine,
	type Category,
	formatMinor,
	type Summary,
} from "@spendid/shared";
import { Lock } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { cycleDates, periodWords, shortDay } from "@/lib/period-words";
import { appToday, formatDay } from "@/lib/time";
import { periodPace } from "../home/flow";
import {
	type Bucket,
	periodElapsed,
	planBuckets,
	planVerdict,
	type Verdict,
} from "./plan-buckets";

/** Lines shown on the card; the sections below hold the rest. */
const SHOWN = 4;

function verdictLine(
	v: Verdict,
	money: (m: number) => string,
	runsOutOn: string | null,
	cycle: boolean,
): { text: string; dot: string } {
	if (v.tone === "over")
		return {
			text: t("{name} is {amount} over plan. Easing off there helps most.", {
				name: v.bucket.label,
				amount: money(v.byMinor),
			}),
			dot: "bg-over",
		};
	if (v.tone === "ahead")
		return {
			text: t(
				cycle
					? "{name} is ahead of the cycle: {used}% used with {gone}% of the cycle gone."
					: "{name} is ahead of the month: {used}% used with {gone}% of the month gone.",
				{ name: v.bucket.label, used: v.usedPct, gone: v.gonePct },
			),
			dot: "bg-warn",
		};
	// Lines can each be on pace while the whole period still runs short (bills, transfers);
	// Home's chart says so, and the plan must not say otherwise.
	if (runsOutOn !== null)
		return {
			text: t("At this pace, the money runs out around {date}.", {
				date: runsOutOn,
			}),
			dot: "bg-over",
		};
	return {
		text: t("Day {day} of {days}: everything is on pace. Nicely done.", {
			day: v.dayN,
			days: v.days,
		}),
		dot: "bg-safe",
	};
}

/**
 * The plan at a glance: the budget style and income, one sentence on how it's going, and
 * each line of the plan with what's left. A tick on a bar is where an even pace is today.
 */
export function PlanHero({
	summary,
	categoryMap,
	categories,
	budgets,
	methodTitle,
	onChangePlan,
}: {
	summary: Summary;
	categoryMap: Map<string, Category>;
	categories: Category[];
	budgets: BudgetLine[];
	methodTitle: string;
	/** Opens the "Your plan" sheet. */
	onChangePlan: () => void;
}) {
	const cur = summary.homeCurrency;
	const money = (m: number) => formatMinor(m, cur);
	const buckets = planBuckets(summary, categoryMap, categories, budgets);
	const pace = periodPace(summary)?.pace;
	const runsOutOn =
		pace?.runsOutOn != null
			? shortDay(addDays(summary.period.start, pace.runsOutOn - 1))
			: null;
	const verdict = verdictLine(
		planVerdict(buckets, summary),
		money,
		runsOutOn,
		summary.period.kind === "cycle",
	);
	const { elapsed } = periodElapsed(summary);
	const { period } = summary;
	const dates =
		period.kind === "cycle"
			? cycleDates(period.start, period.end, appToday())
			: formatDay(period.start, { month: "long", year: "numeric" });
	const hidden = buckets.length - SHOWN;

	return (
		<section
			aria-labelledby="plan-hero-title"
			className="rounded-panel bg-surface p-5 shadow-lift"
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<h2 id="plan-hero-title" className="text-[1.05rem] font-semibold">
						{methodTitle}
					</h2>
					<p className="mt-0.5 text-[0.92rem] text-ink-soft">
						<span data-money className="num font-medium text-ink">
							{money(summary.incomeMinor ?? 0)}
						</span>{" "}
						{periodWords(period.kind).income.toLowerCase()} · {dates}
					</p>
				</div>
				<button
					type="button"
					onClick={onChangePlan}
					className="-mt-1 -mr-2 inline-flex min-h-10 shrink-0 items-center rounded-full px-3 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
				>
					{t("Change")}
				</button>
			</div>

			{buckets.length === 0 ? (
				<p className="mt-4 text-[0.95rem] text-ink-soft">
					{t("Set a limit on a category below to see your plan here.")}
				</p>
			) : (
				<>
					<p
						data-money
						className="mt-3 flex items-start gap-2 text-[0.92rem] leading-snug font-medium"
					>
						<span
							aria-hidden="true"
							className={cn("mt-1.5 size-2 shrink-0 rounded-full", verdict.dot)}
						/>
						{verdict.text}
					</p>
					<ul className="mt-4 space-y-4 border-t border-line pt-4">
						{buckets.slice(0, SHOWN).map((b, i) => (
							<BucketRow
								key={b.key}
								bucket={b}
								index={i}
								elapsed={elapsed}
								money={money}
							/>
						))}
					</ul>
					{hidden > 0 && (
						<p className="mt-3 text-[0.85rem] text-ink-soft">
							{t(
								hidden === 1
									? "1 more line in the sections below."
									: "{n} more lines in the sections below.",
								{ n: hidden },
							)}
						</p>
					)}
				</>
			)}
		</section>
	);
}

function BucketRow({
	bucket: b,
	index,
	elapsed,
	money,
}: {
	bucket: Bucket;
	index: number;
	elapsed: number;
	money: (m: number) => string;
}) {
	const reduce = useReducedMotion();
	const left = b.plannedMinor - b.usedMinor;
	const ratio = b.plannedMinor > 0 ? b.usedMinor / b.plannedMinor : 0;

	if (b.locked)
		return (
			<li className="flex items-center gap-3">
				<span
					aria-hidden="true"
					className="grid size-6 shrink-0 place-items-center rounded-full"
					style={{
						backgroundColor: `color-mix(in oklab, ${b.color} 16%, transparent)`,
						color: b.color,
					}}
				>
					<Lock className="size-3.5" />
				</span>
				<span className="min-w-0 flex-1">
					<span className="block truncate font-medium">{b.label}</span>
					<span className="block text-[0.8rem] text-ink-soft">
						{t("Set aside first")}
					</span>
				</span>
				<span data-money className="num shrink-0 font-semibold">
					{money(b.plannedMinor)}
				</span>
			</li>
		);

	return (
		<li>
			<div className="flex items-baseline justify-between gap-3">
				<span className="flex min-w-0 items-baseline gap-2 font-medium">
					<span
						aria-hidden="true"
						className="size-2.5 shrink-0 translate-y-[-0.1em] rounded-full"
						style={{ backgroundColor: b.color }}
					/>
					<span className="min-w-0 leading-snug break-words">{b.label}</span>
				</span>
				<span
					data-money
					className={cn("num shrink-0 font-semibold", left < 0 && "text-over")}
				>
					{left < 0
						? t("{amount} over", { amount: money(-left) })
						: t("{amount} left", { amount: money(left) })}
				</span>
			</div>
			<div
				className="relative mt-2 h-2 rounded-full bg-surface-2"
				role="img"
				aria-label={t("{used} of {planned}", {
					used: money(b.usedMinor),
					planned: money(b.plannedMinor),
				})}
			>
				<motion.span
					className="absolute inset-y-0 left-0 rounded-full"
					style={{
						backgroundColor: ratio > 1 ? "var(--over)" : "var(--chart-1)",
					}}
					initial={reduce ? false : { width: 0 }}
					animate={{ width: `${Math.min(1, ratio) * 100}%` }}
					transition={{
						delay: reduce ? 0 : 0.08 + index * 0.08,
						duration: 0.7,
						ease: [0.16, 1, 0.3, 1],
					}}
				/>
				<span
					aria-hidden="true"
					className="absolute -inset-y-1 w-0.5 rounded-full bg-ink/45"
					style={{ left: `${Math.min(99, elapsed * 100)}%` }}
				/>
			</div>
		</li>
	);
}
