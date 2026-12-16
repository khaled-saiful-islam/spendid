import { addDays, formatMinor, type Summary } from "@spendid/shared";
import { motion, useReducedMotion } from "motion/react";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { shortDay } from "@/lib/period-words";
import { formatDay } from "@/lib/time";
import { useWidth } from "@/lib/use-width";
import { DayExpensesSheet } from "../insights/DayExpenses";
import { periodPace } from "./flow";

const BARS_H = 72;
/** Matches the bars' `gap-[2px]`, so the line's points sit on each bar's centre. */
const GAP = 2;
/** A second tap on the same day within this long opens that day's expenses. */
const DOUBLE_TAP_MS = 350;

/**
 * Every day of the period as a bar against its fair share (the dashed line: the period's
 * money spread evenly over its days). Green under it, red over it, grey for nothing spent,
 * stubs for days to come, today ringed. The share is fixed for the period, so a day keeps its
 * colour; today's own amount is the big number above. The line is the average a day so far:
 * under the dashed line, the period is on track. Tap a bar, or drag, to read that day;
 * double-tap it (or press Enter) to see that day's expenses.
 */
export function MonthBars({ summary }: { summary: Summary }) {
	const reduce = useReducedMotion();
	const [box, W] = useWidth<HTMLDivElement>(300);
	const { period, dailyMinor, homeCurrency } = summary;
	const money = (m: number) => formatMinor(m, homeCurrency);
	const share = periodPace(summary)?.evenDayMinor ?? 0;
	const top = Math.max(share * 1.6, ...dailyMinor, 1);
	const todayN = dailyMinor.length;
	const [picked, setPicked] = useState(todayN - 1);
	const [openDay, setOpenDay] = useState<string | null>(null);
	const lastTap = useRef<{ day: number; at: number } | null>(null);

	// The average a day up to each day. Same scale as the bars and the dashed line, so the
	// three read against each other (an average never tops the biggest day, so it fits).
	let sum = 0;
	const averages = dailyMinor.map((v, i) => {
		sum += v;
		return sum / (i + 1);
	});
	const col = (W - GAP * (period.days - 1)) / period.days;
	const points = averages.map(
		(v, i) => [i * (col + GAP) + col / 2, BARS_H - (v / top) * BARS_H] as const,
	);
	const path = points
		.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
		.join(" ");
	const dot = points[picked];

	const dayOf = (i: number) => addDays(period.start, i);
	const dateWords = (i: number) =>
		i === todayN - 1
			? t("Today")
			: formatDay(dayOf(i), { day: "numeric", month: "short" });

	const clampDay = (i: number) => Math.min(Math.max(i, 0), todayN - 1);
	const pick = (i: number) => setPicked(clampDay(i));
	const dayAt = (e: PointerEvent<HTMLDivElement>) =>
		clampDay(
			Math.floor(
				(e.clientX - e.currentTarget.getBoundingClientRect().left) /
					(col + GAP),
			),
		);
	const readout =
		picked >= 0
			? t("{date}: {spent} spent, averaging {average} a day", {
					date: dateWords(picked),
					spent: money(dailyMinor[picked] ?? 0),
					average: money(Math.round(averages[picked] ?? 0)),
				})
			: "";

	/** Tap or drag across the bars to move through the days so far. */
	function scrub(e: PointerEvent<HTMLDivElement>) {
		if (e.pointerType === "mouse" && e.buttons !== 1) return;
		setPicked(dayAt(e));
	}

	/**
	 * A tap picks a day; a second tap on the same day soon after opens its expenses. Timed by
	 * hand rather than with dblclick, which phones don't fire reliably.
	 */
	function tap(e: PointerEvent<HTMLDivElement>) {
		if (todayN === 0 || !e.isPrimary || e.button !== 0) return;
		const day = dayAt(e);
		setPicked(day);
		const prev = lastTap.current;
		const again = prev?.day === day && e.timeStamp - prev.at < DOUBLE_TAP_MS;
		lastTap.current = again ? null : { day, at: e.timeStamp };
		if (again) setOpenDay(dayOf(day));
	}

	/**
	 * The arrow keys move a day at a time; Home and End jump to the first day and today; Enter
	 * opens the picked day's expenses.
	 */
	function step(e: KeyboardEvent<HTMLDivElement>) {
		if (e.key === "Enter" && picked >= 0) {
			e.preventDefault();
			setOpenDay(dayOf(picked));
			return;
		}
		const to: Record<string, number> = {
			ArrowLeft: picked - 1,
			ArrowDown: picked - 1,
			ArrowRight: picked + 1,
			ArrowUp: picked + 1,
			Home: 0,
			End: todayN - 1,
		};
		const next = to[e.key];
		if (next === undefined) return;
		e.preventDefault();
		pick(next);
	}

	return (
		<figure className="mt-4 border-t border-line pt-4">
			<figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[0.85rem]">
				<span className="font-semibold text-ink-soft">
					{period.kind === "cycle" ? t("This cycle") : t("This month")}
				</span>
				{picked >= 0 && (
					<span data-money className="num font-semibold" aria-hidden="true">
						{readout}
					</span>
				)}
			</figcaption>
			{/* One control for the whole chart (a slider over the days), not a button per thin bar. */}
			<div
				ref={box}
				role="slider"
				tabIndex={todayN > 0 ? 0 : -1}
				aria-label={t("Spending day by day")}
				aria-valuemin={1}
				aria-valuemax={Math.max(1, todayN)}
				aria-valuenow={picked + 1}
				aria-valuetext={readout}
				aria-keyshortcuts="Enter"
				className="relative mt-3 cursor-pointer touch-pan-y rounded-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-surface"
				style={{ height: BARS_H }}
				onPointerDown={tap}
				onPointerMove={scrub}
				onKeyDown={step}
			>
				{share > 0 && (
					<span
						aria-hidden="true"
						className="absolute inset-x-0 border-t border-dashed border-ink/25"
						style={{ bottom: (share / top) * BARS_H }}
					/>
				)}
				<div
					className="absolute inset-0 flex items-end gap-[2px]"
					aria-hidden="true"
				>
					{Array.from({ length: period.days }, (_, i) => {
						const v = dailyMinor[i];
						const future = v === undefined;
						const over = share > 0 && (v ?? 0) > share;
						return (
							<motion.span
								// biome-ignore lint/suspicious/noArrayIndexKey: one bar per day of the period
								key={i}
								className={cn(
									"block min-w-0 flex-1 rounded-t-[3px]",
									future || !v ? "bg-surface-2" : over ? "bg-coral" : "bg-jade",
									i === todayN - 1 &&
										"ring-[1.5px] ring-accent ring-offset-1 ring-offset-surface",
									picked === i &&
										i !== todayN - 1 &&
										"ring-[1.5px] ring-ink/50 ring-offset-1 ring-offset-surface",
								)}
								initial={reduce ? false : { height: 0 }}
								animate={{
									height: future ? 3 : Math.max(3, ((v ?? 0) / top) * BARS_H),
								}}
								transition={{
									delay: reduce ? 0 : i * 0.012,
									duration: 0.45,
									ease: [0.16, 1, 0.3, 1],
								}}
							/>
						);
					})}
				</div>
				{points.length > 1 && (
					<svg
						width={W}
						height={BARS_H}
						viewBox={`0 0 ${W} ${BARS_H}`}
						className="pointer-events-none absolute inset-0 overflow-visible"
						aria-hidden="true"
					>
						{/* A surface-coloured halo lifts the line off the bars it crosses. */}
						<path
							d={path}
							fill="none"
							stroke="var(--surface)"
							strokeWidth="5"
							strokeLinecap="round"
							strokeLinejoin="round"
						/>
						<motion.path
							d={path}
							fill="none"
							stroke="var(--chart-1)"
							strokeWidth="2.25"
							strokeLinecap="round"
							strokeLinejoin="round"
							initial={reduce ? false : { pathLength: 0 }}
							animate={{ pathLength: 1 }}
							transition={{ delay: reduce ? 0 : 0.3, duration: 0.8 }}
						/>
						{dot && (
							<circle
								cx={dot[0]}
								cy={dot[1]}
								r="4"
								fill="var(--chart-1)"
								stroke="var(--surface)"
								strokeWidth="2"
							/>
						)}
					</svg>
				)}
			</div>
			<div
				className="mt-1.5 flex justify-between text-[0.75rem] text-ink-faint"
				aria-hidden="true"
			>
				<span>{shortDay(period.start)}</span>
				<span>{shortDay(addDays(period.start, period.days - 1))}</span>
			</div>
			<p className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[0.78rem] text-ink-soft">
				<span className="inline-flex items-center gap-1.5">
					<span className="size-2.5 rounded-[2px] bg-jade" aria-hidden="true" />
					{t("Under")}
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span
						className="size-2.5 rounded-[2px] bg-coral"
						aria-hidden="true"
					/>
					{t("Over")}
				</span>
				{share > 0 && (
					<span data-money className="inline-flex items-center gap-1.5">
						<span
							className="w-4 border-t border-dashed border-ink/40"
							aria-hidden="true"
						/>
						{t("Fair share, {amount} a day", { amount: money(share) })}
					</span>
				)}
				<span className="inline-flex items-center gap-1.5">
					<span
						className="h-0.5 w-4 rounded bg-(--chart-1)"
						aria-hidden="true"
					/>
					{t("Daily average")}
				</span>
			</p>
			<DayExpensesSheet
				day={openDay}
				currency={homeCurrency}
				onClose={() => setOpenDay(null)}
			/>
		</figure>
	);
}
