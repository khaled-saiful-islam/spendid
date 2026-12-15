import {
	minorDigits,
	parseAmount,
	type Transfer,
	type TransferInput,
	toMinor,
} from "@spendid/shared";
import { t } from "@/i18n";

/** One row while it's being typed. */
export interface TransferDraft {
	key: string;
	name: string;
	amount: string;
}

/** Category tints the transfers take in turn (they follow the theme in light and dark). */
const TRANSFER_TINTS = ["teal", "violet", "amber", "pink", "sky"] as const;
// Written out in full so Tailwind sees each class.
export const TRANSFER_FILLS = [
	"bg-(--tint-teal)",
	"bg-(--tint-violet)",
	"bg-(--tint-amber)",
	"bg-(--tint-pink)",
	"bg-(--tint-sky)",
];
export const transferFill = (i: number): string =>
	TRANSFER_FILLS[i % TRANSFER_FILLS.length] ?? "bg-(--tint-teal)";
/** The same colour as a CSS value, for inline styles. */
export const transferColor = (i: number): string =>
	`var(--tint-${TRANSFER_TINTS[i % TRANSFER_TINTS.length] ?? "teal"})`;

let nextKey = 0;
export const blankDraft = (): TransferDraft => ({
	key: `new-${nextKey++}`,
	name: "",
	amount: "",
});

/** A saved amount as an editable number: "300.50", or "500" when there are no cents. */
function draftAmount(minor: number, cur: string): string {
	const digits = minorDigits(cur);
	const unit = 10 ** digits;
	return minor % unit === 0
		? String(minor / unit)
		: (minor / unit).toFixed(digits);
}

export function toDrafts(list: Transfer[], cur: string): TransferDraft[] {
	return list.map((x) => ({
		key: x.id,
		name: x.name,
		amount: draftAmount(x.amountMinor, cur),
	}));
}

/**
 * The rows that are filled in, ready to save. A row with only a name or only an amount is an
 * error rather than silently dropped; fully empty rows are ignored.
 */
export function readDrafts(
	drafts: TransferDraft[],
	cur: string,
): { list: TransferInput[] } | { error: string } {
	const list: TransferInput[] = [];
	for (const d of drafts) {
		const name = d.name.trim();
		const amount = d.amount.trim();
		if (!name && !amount) continue;
		const n = parseAmount(amount);
		if (!name) return { error: t("Name each transfer.") };
		if (!amount || Number.isNaN(n) || n <= 0)
			return {
				error: t("Set an amount above zero for {name}.", { name }),
			};
		list.push({ name, amountMinor: toMinor(n, cur) });
	}
	return { list };
}

/** Sum of the rows that have a valid amount, for live totals while typing. */
export function draftsTotal(drafts: TransferDraft[], cur: string): number {
	return drafts.reduce((sum, d) => {
		const n = parseAmount(d.amount);
		return n > 0 ? sum + toMinor(n, cur) : sum;
	}, 0);
}
