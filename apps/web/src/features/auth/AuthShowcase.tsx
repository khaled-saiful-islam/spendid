import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { CategoryIcon } from "@/components/money/CategoryIcon";
import { CountUp } from "@/components/money/CountUp";
import { SafeDial } from "@/components/money/SafeDial";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";

const DAY_MINOR = 6000;

/** A small, believable day: each purchase comes off today's amount as it happens. */
const DAY = [
	{ name: "Teh tarik", minor: 350, icon: "Coffee", tint: "amber" },
	{ name: "Grab to work", minor: 900, icon: "Bus", tint: "sky" },
	{ name: "Nasi lemak", minor: 850, icon: "UtensilsCrossed", tint: "orange" },
	{ name: "Groceries", minor: 1480, icon: "ShoppingBasket", tint: "lime" },
] as const;

const STEP_MS = 2300;

/**
 * Spendid working, before you've signed in: today's safe-to-spend and its ring react as a
 * day's purchases come in, then a new day starts. Still with reduced motion.
 */
export function AuthShowcase({
	large = false,
	name,
}: {
	large?: boolean;
	/** Who is signing up or in, as they type: the demo speaks to them. */
	name?: string;
}) {
	const reduce = useReducedMotion();
	const [step, setStep] = useState(reduce ? 2 : 0);

	useEffect(() => {
		if (reduce) return;
		const timer = setInterval(
			() => setStep((s) => (s + 1) % (DAY.length + 2)),
			STEP_MS,
		);
		return () => clearInterval(timer);
	}, [reduce]);

	const logged = DAY.slice(0, Math.min(step, DAY.length));
	const remaining =
		DAY_MINOR - logged.reduce((sum, item) => sum + item.minor, 0);

	return (
		<div
			aria-hidden="true"
			className={cn(
				"w-full overflow-hidden rounded-panel bg-surface shadow-lift",
				large ? "max-w-sm" : "",
			)}
		>
			<div className="flex items-center gap-4 p-5 pb-4">
				<div className="min-w-0 flex-1">
					<p className="text-[0.9rem] font-medium text-ink-soft">
						{name
							? t("{name}, today you can spend", { name })
							: t("Safe to spend today")}
					</p>
					<CountUp
						minor={remaining}
						from={DAY_MINOR}
						currency="MYR"
						locale="en-MY"
						className={cn(
							"num mt-0.5 block leading-[1.05] font-bold tracking-[-0.03em] text-ink",
							large ? "text-[2.8rem]" : "text-[2.1rem]",
						)}
					/>
				</div>
				<SafeDial
					remainingMinor={remaining}
					allowanceMinor={DAY_MINOR}
					compact
					className={cn("shrink-0", large ? "w-28" : "w-[4.75rem]")}
				/>
			</div>
			<ul
				className={cn(
					"relative divide-y divide-line overflow-hidden border-t border-line",
					large ? "h-[13.5rem]" : "h-[6.75rem]",
				)}
			>
				<AnimatePresence initial={false}>
					{[...logged]
						.reverse()
						.slice(0, large ? 4 : 2)
						.map((item) => (
							<motion.li
								key={item.name}
								layout
								initial={{ opacity: 0, y: -16 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0 }}
								transition={{ type: "spring", stiffness: 380, damping: 39 }}
								className="flex items-center gap-3 px-5 py-2.5"
							>
								<CategoryIcon icon={item.icon} tint={item.tint} size="sm" />
								<span className="min-w-0 flex-1 font-medium break-words">
									{item.name}
								</span>
								<span className="num font-semibold">
									RM {(item.minor / 100).toFixed(2)}
								</span>
							</motion.li>
						))}
				</AnimatePresence>
				{logged.length === 0 && (
					<motion.li
						key="new-day"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						className="px-5 py-3 text-[0.9rem] text-ink-soft"
					>
						{t("A new day. Spend something and watch the number.")}
					</motion.li>
				)}
			</ul>
		</div>
	);
}
