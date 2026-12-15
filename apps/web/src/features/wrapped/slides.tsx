import { formatMinor, type Wrapped } from "@spendid/shared";
import {
	Compass,
	FolderCheck,
	Gift,
	type LucideIcon,
	Moon,
	PiggyBank,
	Scale,
	UtensilsCrossed,
} from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { CategoryIcon, tintColor } from "@/components/money/CategoryIcon";
import { CountUp } from "@/components/money/CountUp";
import { t } from "@/i18n";
import { monthName, shiftMonth } from "@/lib/insights-api";
import { formatDay } from "@/lib/time";

export interface Slide {
	id: string;
	/** Solid colour for the whole screen (the story always draws in the dark palette). */
	bg: string;
	/** Text colour that keeps contrast on `bg`. */
	ink: "light" | "dark";
	body: ReactNode;
}

const WEEKDAY = [
	"Sundays",
	"Mondays",
	"Tuesdays",
	"Wednesdays",
	"Thursdays",
	"Fridays",
	"Saturdays",
];

function Rise({
	children,
	delay = 0,
}: {
	children: ReactNode;
	delay?: number;
}) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 24 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay, type: "spring", stiffness: 140, damping: 24 }}
		>
			{children}
		</motion.div>
	);
}

/** The first half of the slide's sentence; the big line finishes it. */
const Lead = ({ children }: { children: ReactNode }) => (
	<p className="text-[1.2rem] font-medium opacity-80">{children}</p>
);
const Big = ({ children }: { children: ReactNode }) => (
	<h2 className="mt-1 text-[clamp(2.3rem,10vw,3.6rem)] leading-[1.04] font-bold tracking-[-0.03em] text-balance">
		{children}
	</h2>
);

/** A line icon for each money personality (by its English title). */
const PERSONALITY_ICONS: Record<string, LucideIcon> = {
	"The Quiet Month": Moon,
	"The No-Spend Ninja": PiggyBank,
	"The Foodie": UtensilsCrossed,
	"The Explorer": Compass,
	"The Steady Planner": FolderCheck,
	"The Treat Maker": Gift,
	"The Balancer": Scale,
};

function PersonalityMark({ title }: { title: string }) {
	const Icon = PERSONALITY_ICONS[title] ?? Scale;
	return (
		<span className="grid size-20 place-items-center rounded-full bg-current/12">
			<Icon className="size-10" strokeWidth={1.75} aria-hidden="true" />
		</span>
	);
}
const Line = ({ children }: { children: ReactNode }) => (
	<p className="mt-4 max-w-[30ch] text-[1.05rem] opacity-95">{children}</p>
);

/** The personality line in the app language (the no-spend one carries a number). */
export function personalityLine(d: Wrapped): string {
	return d.personality.title === "The No-Spend Ninja"
		? t("{n} days without spending a thing. Impressive.", { n: d.noSpendDays })
		: t(d.personality.line);
}

/** The story, one idea per slide. Slides with nothing to say are left out. */
export function buildSlides(d: Wrapped): Slide[] {
	const money = (minor: number) => formatMinor(minor, d.currency);
	const name = monthName(d.month, { month: "long" });
	const prevName = monthName(shiftMonth(d.month, -1), { month: "long" });
	const diff = d.totalMinor - d.previousMinor;
	const top = d.categories[0];
	const kindTotal = d.kinds.need + d.kinds.want + d.kinds.saving || 1;
	const slides: (Slide | null)[] = [
		{
			id: "intro",
			bg: "bg-plum-950",
			ink: "light",
			body: (
				<>
					<Rise>
						<motion.span
							className="block text-accent"
							initial={{ scale: 0.6, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							transition={{ type: "spring", stiffness: 200, damping: 29 }}
						>
							<PersonalityMark title={d.personality.title} />
						</motion.span>
					</Rise>
					<Rise delay={0.15}>
						<Big>
							{d.inProgress
								? t("{month}, so far", { month: name })
								: t("Your {month}, wrapped", { month: name })}
						</Big>
					</Rise>
					<Rise delay={0.3}>
						<Line>{t("Let's look back at where your money went.")}</Line>
					</Rise>
				</>
			),
		},
		{
			id: "total",
			bg: "bg-accent",
			ink: "dark",
			body: (
				<>
					<Lead>{t("You spent")}</Lead>
					<CountUp
						minor={d.totalMinor}
						currency={d.currency}
						className="num mt-2 block text-[clamp(2.8rem,13vw,4.6rem)] leading-none font-bold tracking-[-0.035em]"
					/>
					<Rise delay={0.4}>
						<Line>
							{t(
								d.activeDays === 1
									? "{n} expenses on 1 day."
									: "{n} expenses on {days} days.",
								{ n: d.count, days: d.activeDays },
							)}{" "}
							{d.previousMinor > 0 &&
								(diff > 0
									? t("{amount} more than {month}.", {
											amount: money(diff),
											month: prevName,
										})
									: t("{amount} less than {month}.", {
											amount: money(-diff),
											month: prevName,
										}))}
						</Line>
					</Rise>
				</>
			),
		},
		top
			? {
					id: "category",
					bg: "bg-plum-900",
					ink: "light",
					body: (
						<>
							<Lead>{t("Most of it went to")}</Lead>
							<Big>
								{t(top.name)}, {Math.round(top.share * 100)}%
							</Big>
							<ul className="mt-6 space-y-3">
								{d.categories.map((c, i) => (
									<motion.li
										key={c.name}
										className="flex items-center gap-3"
										initial={{ opacity: 0, x: -20 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ delay: 0.2 + i * 0.1 }}
									>
										<CategoryIcon icon={c.icon} tint={c.tint} size="sm" />
										<span className="min-w-0 flex-1">
											<span className="flex justify-between gap-3 font-semibold">
												<span className="break-words">{t(c.name)}</span>
												<span data-money className="num">
													{money(c.minor)}
												</span>
											</span>
											<span className="mt-1.5 block h-1.5 rounded-full bg-white/12">
												<motion.span
													className="block h-full rounded-full"
													style={{ backgroundColor: tintColor(c.tint) }}
													initial={{ width: 0 }}
													animate={{ width: `${Math.max(3, c.share * 100)}%` }}
													transition={{ delay: 0.4 + i * 0.1, duration: 0.8 }}
												/>
											</span>
										</span>
									</motion.li>
								))}
							</ul>
						</>
					),
				}
			: null,
		d.biggestDay
			? {
					id: "day",
					bg: "bg-(--tint-amber)",
					ink: "dark",
					body: (
						<>
							<Lead>{t("Your biggest day")}</Lead>
							<Big>
								{formatDay(d.biggestDay.day, {
									weekday: "long",
									day: "numeric",
									month: "long",
								})}
							</Big>
							<Line>
								{t(
									d.biggestDay.count === 1
										? "{amount} across 1 expense."
										: "{amount} across {n} expenses.",
									{
										amount: money(d.biggestDay.minor),
										n: d.biggestDay.count,
									},
								)}
								{d.busiestWeekday &&
									` ${t("{day} cost you the most overall.", { day: t(WEEKDAY[d.busiestWeekday.weekday] ?? "") })}`}
							</Line>
						</>
					),
				}
			: null,
		d.topMerchant
			? {
					id: "place",
					bg: "bg-(--tint-teal)",
					ink: "dark",
					body: (
						<>
							<Lead>{t("Your favourite place")}</Lead>
							<Big>{d.topMerchant.name}</Big>
							<Line>
								{t(
									d.topMerchant.visits === 1
										? "1 visit, {amount} in all."
										: "{n} visits, {amount} in all.",
									{
										n: d.topMerchant.visits,
										amount: money(d.topMerchant.minor),
									},
								)}
							</Line>
						</>
					),
				}
			: null,
		{
			id: "rhythm",
			bg: "bg-plum-950",
			ink: "light",
			body: (
				<>
					<Lead>{t("Your rhythm")}</Lead>
					<Big>
						{t(d.noSpendDays === 1 ? "1 no-spend day" : "{n} no-spend days", {
							n: d.noSpendDays,
						})}
					</Big>
					<div
						className="mt-6 flex h-3 gap-0.5 overflow-hidden rounded-full bg-white/12"
						aria-hidden="true"
					>
						<motion.span
							className="bg-(--tint-sky)"
							initial={{ width: 0 }}
							animate={{ width: `${(d.kinds.need / kindTotal) * 100}%` }}
							transition={{ duration: 0.8 }}
						/>
						<motion.span
							className="bg-(--tint-orange)"
							initial={{ width: 0 }}
							animate={{ width: `${(d.kinds.want / kindTotal) * 100}%` }}
							transition={{ duration: 0.8, delay: 0.2 }}
						/>
						<motion.span
							className="bg-(--tint-teal)"
							initial={{ width: 0 }}
							animate={{ width: `${(d.kinds.saving / kindTotal) * 100}%` }}
							transition={{ duration: 0.8, delay: 0.4 }}
						/>
					</div>
					<Line>
						{t("Needs {needs}%, wants {wants}%.", {
							needs: Math.round((d.kinds.need / kindTotal) * 100),
							wants: Math.round((d.kinds.want / kindTotal) * 100),
						})}
						{d.subscriptionsMonthlyMinor > 0 &&
							` ${t("Subscriptions and bills run about {amount} a month.", { amount: money(d.subscriptionsMonthlyMinor) })}`}
						{d.savedMinor > 0 &&
							` ${t("You put {amount} into your goals.", { amount: money(d.savedMinor) })}`}
					</Line>
				</>
			),
		},
		{
			id: "personality",
			bg: "bg-(--tint-orange)",
			ink: "dark",
			body: (
				<>
					<Rise delay={0.1}>
						<span className="mb-5 block">
							<PersonalityMark title={d.personality.title} />
						</span>
					</Rise>
					<Lead>
						{d.inProgress ? t("So far you're") : t("This month you were")}
					</Lead>
					<Big>{t(d.personality.title)}</Big>
					<Line>{personalityLine(d)}</Line>
				</>
			),
		},
	];
	return slides.filter((s): s is Slide => s !== null);
}
