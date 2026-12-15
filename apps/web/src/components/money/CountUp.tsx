import { formatMinor } from "@spendid/shared";
import {
	animate,
	motion,
	useMotionValue,
	useReducedMotion,
	useTransform,
} from "motion/react";
import { useEffect } from "react";

interface CountUpProps {
	minor: number;
	currency: string;
	locale?: string;
	from?: number;
	className?: string;
	/** Sets the currency sign ("RM", "$") at a smaller size than the digits. */
	quietCurrency?: boolean;
}

/** Splits "RM 19.18" / "19,18 €" into the sign before, the number, and the sign after. */
export function splitMoney(text: string): [string, string, string] {
	const m = text.match(/^(\D*)([\d.,\s  ]*\d)(.*)$/);
	return m ? [m[1] ?? "", m[2] ?? text, m[3] ?? ""] : ["", text, ""];
}

/** A money amount that rolls to its new value whenever it changes. */
export function CountUp({
	minor,
	currency,
	locale,
	from = 0,
	className,
	quietCurrency = false,
}: CountUpProps) {
	const reduce = useReducedMotion();
	const value = useMotionValue(reduce ? minor : from);
	const text = useTransform(value, (v) =>
		formatMinor(Math.round(v), currency, locale),
	);
	const before = useTransform(text, (s) => splitMoney(s)[0]);
	const digits = useTransform(text, (s) => splitMoney(s)[1]);
	const after = useTransform(text, (s) => splitMoney(s)[2]);

	useEffect(() => {
		const controls = animate(value, minor, {
			duration: reduce ? 0 : 0.9,
			ease: [0.22, 1, 0.36, 1],
		});
		return () => controls.stop();
	}, [minor, reduce, value]);

	if (!quietCurrency)
		return (
			<motion.span className={className} aria-live="polite">
				{text}
			</motion.span>
		);
	return (
		<span className={className} aria-live="polite">
			<motion.span className="mr-[0.08em] align-[0.42em] text-[0.48em] font-semibold tracking-normal">
				{before}
			</motion.span>
			<motion.span>{digits}</motion.span>
			<motion.span className="text-[0.48em] font-semibold tracking-normal">
				{after}
			</motion.span>
		</span>
	);
}
