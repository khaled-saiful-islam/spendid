import { motion } from "motion/react";
import { useId } from "react";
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

/** Ring color tells the story before the number does. */
function tone(ratio: number): string {
	if (ratio > 0.35) return "var(--safe)";
	if (ratio > 0.1) return "var(--warn)";
	return "var(--over)";
}

/** The coin dial (the same blue coin as the add button): how much of today's safe-to-spend is left. */
export function SafeDial({
	remainingMinor,
	allowanceMinor,
	compact = false,
	className,
}: SafeDialProps) {
	const ratio =
		allowanceMinor > 0 ? Math.max(0, remainingMinor / allowanceMinor) : 0;
	const percent = Math.round(Math.min(ratio, 1) * 100);
	// Unique per dial: two dials on one page (one hidden) must not share a gradient.
	const faceId = `coin-face-${useId().replace(/:/g, "")}`;

	return (
		<div className={cn("@container relative aspect-square", className)}>
			<svg
				viewBox="0 0 200 200"
				className="size-full -rotate-90"
				aria-hidden="true"
			>
				<defs>
					<radialGradient id={faceId} cx="35%" cy="30%" r="80%">
						<stop offset="0%" stopColor="#6B9BFA" />
						<stop offset="60%" stopColor="var(--color-coin)" />
						<stop offset="100%" stopColor="#1D4ED8" />
					</radialGradient>
				</defs>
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
				<circle cx="100" cy="100" r={R - 22} fill={`url(#${faceId})`} />
				<circle
					cx="100"
					cy="100"
					r={R - 31}
					fill="none"
					stroke="#FFFFFF"
					strokeOpacity=".4"
					strokeWidth="3"
					strokeDasharray="2 6"
					strokeLinecap="round"
				/>
			</svg>
			<div className="absolute inset-0 grid place-content-center text-center text-white">
				<span className={cn("num leading-none font-extrabold", "text-[17cqw]")}>
					{percent}%
				</span>
				<span
					className={cn(
						"leading-tight font-semibold",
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
