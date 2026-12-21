import type { BudgetMethod } from "@spendid/shared";
import { t } from "@/i18n";

const POPULAR = [
	"MYR",
	"SGD",
	"USD",
	"EUR",
	"GBP",
	"IDR",
	"THB",
	"PHP",
	"INR",
	"AUD",
	"JPY",
	"BDT",
];

export interface CurrencyOption {
	code: string;
	label: string;
}

/** Popular currencies first, then every other ISO currency by name. */
export function currencyOptions(locale: string): {
	popular: CurrencyOption[];
	rest: CurrencyOption[];
} {
	const names = new Intl.DisplayNames([locale], { type: "currency" });
	const toOption = (code: string): CurrencyOption => ({
		code,
		label: `${names.of(code) ?? code} (${code})`,
	});
	const rest = Intl.supportedValuesOf("currency")
		.filter((c) => !POPULAR.includes(c))
		.map(toOption)
		.sort((a, b) => a.label.localeCompare(b.label));
	return { popular: POPULAR.map(toOption), rest };
}

/** Narrow symbol for an input prefix: "RM", "$", "€". */
export function currencySymbol(code: string, locale?: string): string {
	return (
		new Intl.NumberFormat(locale, {
			style: "currency",
			currency: code,
			currencyDisplay: "narrowSymbol",
		})
			.formatToParts(0)
			.find((p) => p.type === "currency")?.value ?? code
	);
}

export interface MethodOption {
	id: BudgetMethod;
	title: string;
	body: string;
	bars: { share: number; color: string; label: string }[];
}

export const METHODS: MethodOption[] = [
	{
		id: "fifty_thirty_twenty",
		title: "50 / 30 / 20",
		body: t(
			"Half for needs, some for fun, the rest saved. Simple and a great place to start.",
		),
		bars: [
			{ share: 50, color: "bg-(--tint-sky)", label: t("Needs 50%") },
			{ share: 30, color: "bg-(--tint-orange)", label: t("Wants 30%") },
			{ share: 20, color: "bg-(--tint-teal)", label: t("Savings 20%") },
		],
	},
	{
		id: "pay_yourself_first",
		title: t("Pay yourself first"),
		body: t(
			"Your transfers go out as soon as salary lands. Whatever is left is yours to spend.",
		),
		bars: [
			{ share: 25, color: "bg-(--tint-teal)", label: t("Transfers") },
			{ share: 75, color: "bg-accent", label: t("To spend") },
		],
	},
];
