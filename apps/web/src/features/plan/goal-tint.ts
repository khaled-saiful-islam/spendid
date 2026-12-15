import { TINTS } from "@/components/money/CategoryIcon";

const GOAL_TINTS = ["amber", "lime", "sky", "teal", "rose", "cyan"];

/** Each goal keeps one colour everywhere, picked from its id: a palette key (see tintColor). */
export function goalTintKey(id: string): string {
	let h = 0;
	for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
	return GOAL_TINTS[h % GOAL_TINTS.length] ?? "amber";
}

/** The goal's colour as `tint-wash` classes (a soft wash with the colour as ink). */
export function goalTint(id: string): string {
	return TINTS[goalTintKey(id)] ?? "";
}
