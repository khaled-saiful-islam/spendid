import { formatMinor } from "@spendid/shared";
import { RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CategoryIcon } from "@/components/money/CategoryIcon";
import { SafeDial } from "@/components/money/SafeDial";
import { t } from "@/i18n";

export const DEMO_CURRENCY = "MYR";
export const DEMO_LOCALE = "en-MY";
export const DEMO_ALLOWANCE = 6000;

export interface DemoSpend {
	id: string;
	label: string;
	minor: number;
	/** A category icon name and palette key, as the app shows them. */
	icon: string;
	tint: string;
}

const BREAKFAST: DemoSpend = {
	id: "breakfast",
	label: t("Nasi lemak"),
	minor: 1180,
	icon: "UtensilsCrossed",
	tint: "orange",
};

const CHOICES: DemoSpend[] = [
	{
		id: "lunch",
		label: t("Lunch"),
		minor: 1200,
		icon: "UtensilsCrossed",
		tint: "orange",
	},
	{
		id: "grab",
		label: t("Grab ride"),
		minor: 950,
		icon: "Car",
		tint: "sky",
	},
	{
		id: "teh",
		label: t("Teh tarik"),
		minor: 380,
		icon: "Coffee",
		tint: "amber",
	},
];

export function useDemoSpending() {
	const [logged, setLogged] = useState<DemoSpend[]>([BREAKFAST]);
	const spent = logged.reduce((sum, s) => sum + s.minor, 0);
	return {
		logged,
		remaining: DEMO_ALLOWANCE - spent,
		log: (s: DemoSpend) => setLogged((prev) => [s, ...prev]),
		reset: () => setLogged([BREAKFAST]),
	};
}

interface HeroDemoProps {
	demo: ReturnType<typeof useDemoSpending>;
}

/** Try-it panel: tap a spend, watch the ring and the headline number react. */
export function HeroDemo({ demo }: HeroDemoProps) {
	const remainingChoices = CHOICES.filter(
		(c) => !demo.logged.some((l) => l.id === c.id),
	);

	return (
		<div className="rounded-panel bg-surface p-5 shadow-lift sm:p-6">
			<SafeDial
				remainingMinor={demo.remaining}
				allowanceMinor={DEMO_ALLOWANCE}
				className="mx-auto w-[min(13rem,60vw)]"
			/>

			<p className="mt-5 text-center text-[0.95rem] text-ink-soft">
				{remainingChoices.length > 0
					? t("Tap something you bought today")
					: t("Nicely done. Still safe.")}
			</p>
			<div className="mt-3 flex min-h-12 flex-wrap justify-center gap-2">
				<AnimatePresence mode="popLayout">
					{remainingChoices.map((c) => (
						<motion.button
							key={c.id}
							type="button"
							layout
							exit={{ scale: 0.6, opacity: 0 }}
							whileTap={{ scale: 0.92 }}
							onClick={() => demo.log(c)}
							className="inline-flex h-11 items-center gap-2 rounded-full bg-surface-2 pr-4 pl-1.5 font-medium transition-colors hover:bg-accent-soft hover:text-accent"
						>
							<CategoryIcon icon={c.icon} tint={c.tint} size="sm" />
							{c.label}{" "}
							<span className="num">
								{formatMinor(c.minor, DEMO_CURRENCY, DEMO_LOCALE)}
							</span>
						</motion.button>
					))}
					{remainingChoices.length === 0 && (
						<motion.button
							key="reset"
							type="button"
							initial={{ opacity: 0, y: 6 }}
							animate={{ opacity: 1, y: 0 }}
							onClick={demo.reset}
							className="inline-flex h-11 items-center gap-2 rounded-full px-4 font-medium text-accent hover:bg-accent-soft"
						>
							<RotateCcw className="size-4" aria-hidden="true" />{" "}
							{t("Start over")}
						</motion.button>
					)}
				</AnimatePresence>
			</div>

			<ul
				className="mt-5 divide-y divide-line border-t border-line"
				aria-label={t("Logged today")}
			>
				<AnimatePresence initial={false}>
					{demo.logged.map((s) => (
						<motion.li
							key={s.id}
							layout
							initial={{ opacity: 0, y: -14, scale: 0.96 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							transition={{ type: "spring", stiffness: 380, damping: 39 }}
							className="flex items-center gap-3 py-3"
						>
							<CategoryIcon icon={s.icon} tint={s.tint} />
							<span className="flex-1 font-medium">{s.label}</span>
							<span className="num font-semibold">
								{formatMinor(-s.minor, DEMO_CURRENCY, DEMO_LOCALE)}
							</span>
						</motion.li>
					))}
				</AnimatePresence>
			</ul>
		</div>
	);
}
