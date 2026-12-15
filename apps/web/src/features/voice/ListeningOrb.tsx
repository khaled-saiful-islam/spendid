import { Mic } from "lucide-react";
import {
	type MotionValue,
	motion,
	useReducedMotion,
	useSpring,
	useTransform,
} from "motion/react";
import { cn } from "@/lib/cn";

interface ListeningOrbProps {
	loudness: MotionValue<number>;
	hearing: boolean;
	busy?: boolean;
	onClick?: () => void;
	label: string;
}

/** Resting size of the level disc behind the mic, as a share of its full size. */
const REST = 0.62;

/**
 * The mic: a blue button with a soft disc behind it that swells with your voice (a level
 * meter) and deepens once speech is heard. A thin ring turns while the note is read.
 */
export function ListeningOrb({
	loudness,
	hearing,
	busy,
	onClick,
	label,
}: ListeningOrbProps) {
	const reduce = useReducedMotion();
	const smooth = useSpring(loudness, { stiffness: 260, damping: 24 });
	const level = useTransform(
		smooth,
		(v) => REST + Math.min(1, Math.max(0, v)) * (1 - REST),
	);

	return (
		<div className="relative mx-auto grid size-40 place-items-center">
			<motion.span
				aria-hidden="true"
				className={cn(
					"absolute inset-0 rounded-full transition-colors duration-300",
					hearing ? "bg-accent/20" : "bg-accent-soft",
				)}
				style={{ scale: reduce ? 0.8 : level }}
			/>
			{busy && !reduce && (
				<motion.span
					aria-hidden="true"
					className="absolute size-28 rounded-full border-2 border-accent/20 border-t-accent"
					animate={{ rotate: 360 }}
					transition={{
						repeat: Number.POSITIVE_INFINITY,
						duration: 1,
						ease: "linear",
					}}
				/>
			)}
			<motion.button
				type="button"
				onClick={onClick}
				aria-label={label}
				whileTap={{ scale: 0.94 }}
				className="relative grid size-24 place-items-center rounded-full bg-accent text-white transition-colors hover:bg-accent/90"
			>
				<Mic className="size-10" strokeWidth={2} aria-hidden="true" />
			</motion.button>
		</div>
	);
}
