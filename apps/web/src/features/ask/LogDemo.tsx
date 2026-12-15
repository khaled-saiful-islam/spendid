import { formatMinor } from "@spendid/shared";
import {
	Car,
	Check,
	Coffee,
	Fuel,
	type LucideIcon,
	ParkingMeter,
	Utensils,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { tintStyle } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { SpendidCoin } from "./SpendidCoin";

interface Line {
	name: string;
	minor: number;
	Icon: LucideIcon;
	tint: string;
}

interface Example {
	/** What a person types, as they'd really type it (Malay on purpose for one). */
	text: string;
	when: string;
	lines: Line[];
}

const EXAMPLES: Example[] = [
	{
		text: "Lunch 12 and grab 9 yesterday",
		when: "Yesterday",
		lines: [
			{ name: "Lunch", minor: 1200, Icon: Utensils, tint: "orange" },
			{ name: "Grab", minor: 900, Icon: Car, tint: "sky" },
		],
	},
	{
		text: "Teh tarik 3.50 pagi tadi",
		when: "Today",
		lines: [{ name: "Teh tarik", minor: 350, Icon: Coffee, tint: "amber" }],
	},
	{
		text: "Petrol 80 and parking 5 on Monday",
		when: "Monday",
		lines: [
			{ name: "Petrol", minor: 8000, Icon: Fuel, tint: "rose" },
			{ name: "Parking", minor: 500, Icon: ParkingMeter, tint: "blue" },
		],
	},
];

const TYPE_MS = 65;
/** Ticks after typing: the expenses appear, then hold before the next example. */
const PRINT_TICKS = 10;
const HOLD_TICKS = 34;

/** The message as a person sends it: the same bubble as their questions in a chat. */
const BUBBLE =
	"max-w-[85%] rounded-[1.15rem] rounded-br-md bg-accent px-3.5 py-2 text-[0.95rem] leading-snug text-white [grid-area:1/1] dark:bg-accent-soft dark:text-ink";
/** What Spendid read from it: the expenses, ready to save. */
const SLIP = "block rounded-tile bg-surface-2 px-3.5 py-3 [grid-area:1/1]";

/** The expenses Spendid read: `printed` ticks reveal them line by line. */
function Slip({
	example,
	printed,
	reduce,
	money,
}: {
	example: Example;
	printed: number;
	reduce: boolean;
	money: (minor: number) => string;
}) {
	const total = example.lines.reduce((s, l) => s + l.minor, 0);
	return (
		<>
			<span className="flex min-h-5 items-center justify-between gap-2 text-[0.78rem] font-medium text-ink-soft">
				{t(example.when)}
				{printed > example.lines.length * 3 + 2 && (
					<motion.span
						initial={reduce ? false : { opacity: 0, scale: 0.9 }}
						animate={{ opacity: 1, scale: 1 }}
						className="inline-flex items-center gap-1 rounded-full bg-safe/12 px-2 py-0.5 text-[0.75rem] font-semibold text-safe"
					>
						<Check className="size-3" strokeWidth={3} />
						{t("Ready")}
					</motion.span>
				)}
			</span>
			<span className="mt-2 block space-y-2">
				{example.lines.map((line, i) =>
					printed > i * 3 ? (
						<motion.span
							key={line.name}
							initial={reduce ? false : { opacity: 0, y: 4 }}
							animate={{ opacity: 1, y: 0 }}
							className="flex items-center gap-2.5"
						>
							<span
								className="tint-wash grid size-7 shrink-0 place-items-center rounded-full"
								style={tintStyle(line.tint)}
							>
								<line.Icon className="size-3.5" />
							</span>
							<span className="min-w-0 flex-1 text-[0.92rem] font-medium break-words">
								{line.name}
							</span>
							<span className="num text-[0.92rem] font-semibold">
								{money(line.minor)}
							</span>
						</motion.span>
					) : null,
				)}
			</span>
			{printed > example.lines.length * 3 && (
				<motion.span
					initial={reduce ? false : { opacity: 0 }}
					animate={{ opacity: 1 }}
					className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[0.85rem]"
				>
					<span className="text-ink-soft">
						{t(example.lines.length === 1 ? "1 expense" : "{n} expenses", {
							n: example.lines.length,
						})}
					</span>
					<span className="num font-semibold">{money(total)}</span>
				</motion.span>
			)}
		</>
	);
}

/**
 * Logging, shown instead of told: a message types itself, the coin turns, and the expenses it
 * understood appear under it. Cycles through English and Malay examples. A showcase only:
 * nothing to tap.
 */
export function LogDemo({ currency }: { currency: string }) {
	const reduce = useReducedMotion();
	const [index, setIndex] = useState(0);
	const [tick, setTick] = useState(0);
	const example = EXAMPLES[index] ?? EXAMPLES[0];
	const typed = example?.text.length ?? 0;

	useEffect(() => {
		if (reduce) return;
		const timer = setInterval(() => {
			setTick((n) => {
				if (n < typed + PRINT_TICKS + HOLD_TICKS) return n + 1;
				setIndex((i) => (i + 1) % EXAMPLES.length);
				return 0;
			});
		}, TYPE_MS);
		return () => clearInterval(timer);
	}, [reduce, typed]);

	if (!example) return null;
	const shownChars = reduce ? typed : Math.min(tick, typed);
	const typing = shownChars < typed;
	const printed = reduce ? Number.POSITIVE_INFINITY : tick - typed;
	const money = (m: number) => formatMinor(m, currency);

	return (
		<figure className="rounded-panel bg-surface p-4 shadow-lift">
			<figcaption className="sr-only">
				{t(
					"You can type expenses like a text message, in English or Malay, and Spendid turns them into expenses.",
				)}
			</figcaption>

			<div aria-hidden="true">
				<div className="flex items-center justify-between gap-3">
					<span className="font-semibold">{t("Type it like a text")}</span>
					<span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[0.75rem] font-medium text-ink-soft">
						EN · BM
					</span>
				</div>

				{/* Every example's full message and slip sit here unseen, so the card is always as
				    tall as the tallest one and nothing below it jumps as the examples change. */}
				<div className="mt-3 grid justify-items-end">
					{EXAMPLES.map((e) => (
						<span key={e.text} className={cn(BUBBLE, "invisible")}>
							{e.text}
							<span className="ml-0.5 inline-block w-0.5" />
						</span>
					))}
					<span className={cn(BUBBLE, "self-start")}>
						{example.text.slice(0, shownChars)}
						{typing && (
							<span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-current" />
						)}
					</span>
				</div>

				<div className="mt-3 flex items-start gap-2.5">
					<SpendidCoin
						size="sm"
						className="size-8"
						state={
							typing ? "thinking" : printed < PRINT_TICKS ? "answering" : "idle"
						}
					/>
					<span className="grid min-w-0 max-w-[18rem] flex-1">
						{EXAMPLES.map((e) => (
							<span key={e.text} className={cn(SLIP, "invisible")}>
								<Slip
									example={e}
									printed={Number.POSITIVE_INFINITY}
									reduce
									money={money}
								/>
							</span>
						))}
						<AnimatePresence mode="wait">
							{!typing && (
								<motion.span
									key={index}
									initial={reduce ? false : { opacity: 0, y: -6 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0 }}
									className={cn(SLIP, "self-start")}
								>
									<Slip
										example={example}
										printed={printed}
										reduce={reduce ?? false}
										money={money}
									/>
								</motion.span>
							)}
						</AnimatePresence>
					</span>
				</div>
			</div>
		</figure>
	);
}
