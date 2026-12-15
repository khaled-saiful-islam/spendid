import type { ReactNode } from "react";
import { t } from "@/i18n";
import { formatDay } from "@/lib/time";

/** A visual on the left, words on the right; text wraps, never cut. */
export function Row({
	visual,
	children,
}: {
	visual: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="flex items-center gap-4">
			<div className="shrink-0">{visual}</div>
			<div className="min-w-0 flex-1 space-y-1">{children}</div>
		</div>
	);
}

export function Title({ children }: { children: ReactNode }) {
	return (
		<p className="text-[1.2rem] leading-snug font-semibold tracking-[-0.01em] break-words">
			{children}
		</p>
	);
}

export function Note({ children }: { children: ReactNode }) {
	return <p className="text-[0.92rem] text-ink-soft">{children}</p>;
}

/** "old → new", with the old value quiet and the new one strong. */
export function Change({ from, to }: { from: ReactNode; to: ReactNode }) {
	return (
		<p className="num break-words">
			<span className="text-ink-soft line-through decoration-ink-soft/50">
				{from}
			</span>
			{" → "}
			<strong>{to}</strong>
		</p>
	);
}

/** A round icon tile in the card's left column: blue by default, or a status tone. */
export function IconTile({
	children,
	tone = "accent",
}: {
	children: ReactNode;
	tone?: "accent" | "over" | "safe" | "warn";
}) {
	const tones = {
		accent: "bg-accent-soft text-accent",
		over: "bg-over/12 text-over",
		safe: "bg-safe/12 text-safe",
		warn: "bg-warn/14 text-warn",
	};
	return (
		<span
			className={`grid size-16 place-items-center rounded-full ${tones[tone]}`}
		>
			{children}
		</span>
	);
}

export const dayLabel = (day: string) =>
	formatDay(day, {
		weekday: "short",
		day: "numeric",
		month: "short",
	});

export const monthLabel = (day: string) =>
	formatDay(day, {
		month: "short",
		year: "numeric",
	});

/** Whole months from now until a YYYY-MM-DD date, at least 1. */
export function monthsUntil(date: string): number {
	const end = new Date(`${date}T12:00`);
	const now = new Date();
	const months =
		(end.getFullYear() - now.getFullYear()) * 12 +
		end.getMonth() -
		now.getMonth();
	return Math.max(1, months);
}

export const noDeadline = () => t("No deadline");
