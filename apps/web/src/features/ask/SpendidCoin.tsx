import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

export type CoinState = "idle" | "thinking" | "answering";

const SIZES = { sm: "size-10", md: "size-12", lg: "size-16" } as const;

/**
 * The assistant's face is Spendid's own coin (the logo mark, flat, in its blue). It turns while
 * it looks through your money and nods gently while it writes; at rest it stays still.
 */
export function SpendidCoin({
	state = "idle",
	size = "sm",
	className,
}: {
	state?: CoinState;
	size?: keyof typeof SIZES;
	className?: string;
}) {
	const reduce = useReducedMotion();
	// Always animate back to face-on, so a turn never freezes edge-on when thinking stops.
	const motionFor = reduce
		? undefined
		: state === "thinking"
			? {
					animate: { rotateY: [0, 360], y: 0 },
					transition: {
						repeat: Number.POSITIVE_INFINITY,
						duration: 1.4,
						ease: "easeInOut" as const,
					},
				}
			: state === "answering"
				? {
						animate: { rotateY: 0, y: [0, -2, 0] },
						transition: {
							rotateY: { duration: 0.3 },
							y: { repeat: Number.POSITIVE_INFINITY, duration: 1 },
						},
					}
				: { animate: { rotateY: 0, y: 0 }, transition: { duration: 0.4 } };
	return (
		<span
			aria-hidden="true"
			className={cn(
				"relative inline-grid shrink-0 [perspective:200px]",
				SIZES[size],
				className,
			)}
		>
			<motion.span
				className="relative block size-full [transform-style:preserve-3d]"
				{...motionFor}
			>
				<svg aria-hidden="true" viewBox="0 0 64 64" className="size-full">
					<circle cx="32" cy="32" r="30" fill="var(--color-coin)" />
					<circle
						cx="32"
						cy="32"
						r="23"
						fill="none"
						stroke="var(--color-coin-ink)"
						strokeWidth="3"
						strokeDasharray="2 5"
						opacity=".35"
					/>
					<path
						d="M40.5 23.5c-1.8-2.4-4.8-3.8-8.6-3.8-5 0-8.4 2.6-8.4 6.3 0 8.3 17.6 4.6 17.6 12.4 0 3.9-3.6 6.6-9 6.6-4.1 0-7.4-1.6-9.4-4.4"
						fill="none"
						stroke="var(--color-coin-ink)"
						strokeWidth="5"
						strokeLinecap="round"
					/>
				</svg>
			</motion.span>
		</span>
	);
}
