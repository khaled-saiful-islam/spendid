import { motion, useReducedMotion } from "motion/react";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { HomeMock } from "./HomeMock";

/** Spendid's Home in a phone, in the visitor's own theme: this is what they install. */
export function PhoneFrame({ className }: { className?: string }) {
	const reduce = useReducedMotion();
	return (
		<motion.figure
			className={cn("relative mx-auto w-[min(17rem,72vw)]", className)}
			initial={reduce ? false : { opacity: 0, y: 30 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.2, type: "spring", stiffness: 90, damping: 19 }}
		>
			<div className="rounded-[2.6rem] bg-plum-950 p-[0.55rem] shadow-float ring-1 ring-black/5 dark:ring-white/20">
				<div
					role="img"
					aria-label={t(
						"Spendid's home screen: safe to spend today, this month's money flow and where it went",
					)}
					className="relative overflow-hidden rounded-[2.1rem]"
				>
					<span
						aria-hidden="true"
						className="absolute top-2 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-plum-950"
					/>
					<HomeMock />
				</div>
			</div>
		</motion.figure>
	);
}
