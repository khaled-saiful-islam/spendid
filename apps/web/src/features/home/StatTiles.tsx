import { formatMinor, type Summary } from "@spendid/shared";
import { Link } from "@tanstack/react-router";
import {
	CalendarClock,
	type LucideIcon,
	Receipt,
	TrendingUp,
	Wallet,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { tintStyle } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { periodWords } from "@/lib/period-words";
import { groupBills } from "../insights/bills-due";
import { overdueBills } from "../subscriptions/DueSoonCard";

type Path = "/app/activity" | "/app/plan" | "/app/subscriptions";

interface Tile {
	key: string;
	to: Path;
	tint: string;
	Icon: LucideIcon;
	label: string;
	value: string;
	sub: string;
	/** Draws the value in the "over" colour. */
	alarm?: boolean;
	/** Draws the line under the value in the "over" colour. */
	late?: boolean;
}

function billsTile(summary: Summary, money: (m: number) => string): Tile {
	const { items, minor } = summary.bills;
	// Bills, not payments (a weekly bill can miss several): matches the overdue card below.
	const late = groupBills(items).filter((g) => g.late > 0).length;
	return {
		key: "bills",
		to: "/app/subscriptions",
		tint: "amber",
		Icon: CalendarClock,
		label: t("Bills still due"),
		value: money(minor),
		sub:
			late > 0
				? overdueBills(late)
				: t(items.length === 1 ? "1 payment to go" : "{n} payments to go", {
						n: items.length,
					}),
		late: late > 0,
	};
}

/** Three numbers worth a glance (today, the period, bills still due), each one tap from its page. */
export function StatTiles({ summary }: { summary: Summary }) {
	const reduce = useReducedMotion();
	const money = (m: number) => formatMinor(m, summary.homeCurrency);
	const todayMinor = summary.today.reduce((s, x) => s + x.homeAmountMinor, 0);
	const left = summary.safe.leftThisMonthMinor;
	const words = periodWords(summary.period.kind);
	const daysIn = Math.max(1, summary.dailyMinor.length);

	const tiles: Tile[] = [
		{
			key: "today",
			to: "/app/activity",
			tint: "orange",
			Icon: Receipt,
			label: t("Spent today"),
			value: money(todayMinor),
			sub: t(summary.today.length === 1 ? "1 expense" : "{n} expenses", {
				n: summary.today.length,
			}),
		},
		{
			key: "left",
			to: "/app/plan",
			tint: "lime",
			Icon: Wallet,
			label: left < 0 ? words.over : words.left,
			value: money(Math.abs(left)),
			sub: t(summary.daysLeft === 1 ? "1 day to go" : "{n} days to go", {
				n: summary.daysLeft,
			}),
			alarm: left < 0,
		},
		summary.bills.items.length > 0
			? billsTile(summary, money)
			: {
					key: "average",
					to: "/app/activity",
					tint: "sky",
					Icon: TrendingUp,
					label: t("Daily average"),
					value: money(Math.round(summary.monthSpentMinor / daysIn)),
					sub: t(daysIn === 1 ? "over 1 day" : "over {n} days", {
						n: daysIn,
					}),
				},
	];

	return (
		<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
			{tiles.map((tile, i) => (
				<motion.li
					key={tile.key}
					className={cn(i === 2 && "max-sm:col-span-2")}
					initial={reduce ? false : { opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: reduce ? 0 : 0.06 + i * 0.05, duration: 0.35 }}
				>
					<Link
						to={tile.to}
						style={tintStyle(tile.tint)}
						className="tint-shade flex h-full flex-col rounded-panel bg-surface p-4 shadow-lift transition-[background-color,translate] hover:-translate-y-0.5 active:bg-surface-2"
					>
						<span className="flex items-center gap-2">
							<span
								className="grid size-7 shrink-0 place-items-center rounded-full bg-(--tint) text-white shadow-sm"
								aria-hidden="true"
							>
								<tile.Icon className="size-3.5" />
							</span>
							<span className="min-w-0 text-[0.78rem] leading-tight font-medium break-words text-ink-soft">
								{tile.label}
							</span>
						</span>
						<span
							data-money
							className={cn(
								"num mt-2 block text-[1.2rem] leading-tight font-semibold tracking-[-0.01em] break-words",
								tile.alarm && "text-over",
							)}
						>
							{tile.value}
						</span>
						<span
							className={cn(
								"mt-auto block pt-0.5 text-[0.78rem] leading-snug",
								tile.late ? "font-medium text-over" : "text-ink-soft",
							)}
						>
							{tile.sub}
						</span>
					</Link>
				</motion.li>
			))}
		</ul>
	);
}
