import { motion } from "motion/react";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";

interface SafeDialProps {
	remainingMinor: number;
	allowanceMinor: number;
	/** Small sizes: just the percentage and "left", so the words stay readable. */
	compact?: boolean;
	className?: string;
}

const R = 88;
const STROKE = 14;

/** Ring color tells the story before the number does: brand blue while there's room, then warnings. */
function tone(ratio: number): string {
	if (ratio > 0.35) return "var(--accent)";
	if (ratio > 0.1) return "var(--warn)";
	return "var(--over)";
}

/** The dial: how much of today's safe-to-spend is left, as a ring around the percentage. */
export function SafeDial({
	remainingMinor,
	allowanceMinor,
	compact = false,
	className,
}: SafeDialProps) {
	const ratio =
		allowanceMinor > 0 ? Math.max(0, remainingMinor / allowanceMinor) : 0;
	const percent = Math.round(Math.min(ratio, 1) * 100);

	return (
		<div className={cn("@container relative aspect-square", className)}>
			<svg
				viewBox="0 0 200 200"
				className="size-full -rotate-90"
				aria-hidden="true"
			>
				<circle
					cx="100"
					cy="100"
					r={R}
					fill="none"
					stroke="var(--surface-2)"
					strokeWidth={STROKE}
				/>
				<motion.circle
					cx="100"
					cy="100"
					r={R}
					fill="none"
					strokeWidth={STROKE}
					strokeLinecap="round"
					initial={{ pathLength: 0 }}
					animate={{ pathLength: Math.min(ratio, 1), stroke: tone(ratio) }}
					transition={{ type: "spring", stiffness: 70, damping: 16 }}
				/>
			</svg>
			<div className="absolute inset-0 grid place-content-center text-center">
				<span className={cn("num leading-none font-extrabold", "text-[17cqw]")}>
					{percent}%
				</span>
				<span
					className={cn(
						"leading-tight font-semibold text-ink-soft",
						compact
							? "mt-0.5 text-[max(0.68rem,11cqw)]"
							: "mt-1 text-[max(0.7rem,6.5cqw)]",
					)}
				>
					{compact ? t("left") : t("of today left")}
				</span>
			</div>
			<span className="sr-only">
				{t("{n} percent of today's safe-to-spend amount is left.", {
					n: percent,
				})}
			</span>
		</div>
	);
}
