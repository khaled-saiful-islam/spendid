import type { Category, Summary } from "@spendid/shared";
import { Link } from "@tanstack/react-router";
import {
	ChevronDown,
	ChevronUp,
	Search,
	SlidersHorizontal,
	X,
} from "lucide-react";
import { useState } from "react";
import { tintColor } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";

/** Category chips shown before "{n} more": enough for most months on two lines. */
const COLLAPSED = 8;

/** A filled search field in the platform style, with a clear button. */
export function SearchField({
	value,
	onChange,
}: {
	value: string;
	onChange: (value: string) => void;
}) {
	return (
		<label className="relative block">
			<span className="sr-only">{t("Search shops and notes")}</span>
			<Search
				className="pointer-events-none absolute top-1/2 left-3.5 size-[1.1rem] -translate-y-1/2 text-ink-faint"
				aria-hidden="true"
			/>
			<input
				type="search"
				placeholder={t("Search shops and notes")}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				className="h-11 w-full rounded-xl bg-ink/6 pr-10 pl-10 text-ink outline-none placeholder:text-ink-faint focus:bg-surface focus:ring-2 focus:ring-accent dark:bg-white/10 [&::-webkit-search-cancel-button]:hidden"
			/>
			{value && (
				<button
					type="button"
					onClick={() => onChange("")}
					aria-label={t("Clear search")}
					className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-faint hover:text-ink"
				>
					<X className="size-4" aria-hidden="true" />
				</button>
			)}
		</label>
	);
}

/**
 * Categories as chips that wrap (never cut off at the edge): the ones spent on this period
 * first, the rest behind "{n} more".
 */
export function CategoryChips({
	categories,
	summary,
	value,
	onChange,
}: {
	categories: Category[];
	summary?: Summary;
	value: string;
	onChange: (id: string) => void;
}) {
	const spent = new Map(
		summary?.byCategory.map((c) => [c.categoryId, c.spentMinor]) ?? [],
	);
	const ordered = [...categories].sort(
		(a, b) => (spent.get(b.id) ?? 0) - (spent.get(a.id) ?? 0),
	);
	const [open, setOpen] = useState(false);
	// Collapsed: the categories with spending this period (biggest first), and the picked one.
	const used = ordered.filter((c) => (spent.get(c.id) ?? 0) > 0);
	const short = (used.length > 0 ? used : ordered).slice(0, COLLAPSED);
	const picked = ordered.find((c) => c.id === value);
	const collapsed =
		picked && !short.includes(picked) ? [...short, picked] : short;
	const shown = open ? ordered : collapsed;
	const hidden = ordered.length - collapsed.length;
	const chip =
		"inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full px-3.5 py-1.5 text-left text-[0.92rem] font-medium transition-colors";
	const off = "bg-surface text-ink shadow-lift hover:bg-surface-2";
	const on = "bg-ink text-surface";

	return (
		<fieldset className="flex min-w-0 flex-wrap gap-2">
			<legend className="sr-only">{t("Filter by category")}</legend>
			<button
				type="button"
				aria-pressed={value === ""}
				onClick={() => onChange("")}
				className={cn(chip, value === "" ? on : off)}
			>
				{t("All")}
			</button>
			{shown.map((c) => (
				<button
					key={c.id}
					type="button"
					aria-pressed={value === c.id}
					onClick={() => onChange(value === c.id ? "" : c.id)}
					className={cn(chip, value === c.id ? on : off)}
				>
					<span
						aria-hidden="true"
						className="size-2 shrink-0 rounded-full"
						style={{ backgroundColor: tintColor(c.tint) }}
					/>
					<span className="min-w-0 break-words">{c.name}</span>
				</button>
			))}
			{hidden > 0 && (
				<button
					type="button"
					aria-expanded={open}
					onClick={() => setOpen((o) => !o)}
					className={cn(chip, "text-accent hover:bg-accent-soft")}
				>
					{open ? (
						<ChevronUp className="size-4" aria-hidden="true" />
					) : (
						<ChevronDown className="size-4" aria-hidden="true" />
					)}
					{open ? t("Show fewer") : t("{n} more", { n: hidden })}
				</button>
			)}
			<Link
				to="/app/categories"
				className={cn(chip, "text-accent hover:bg-accent-soft")}
			>
				<SlidersHorizontal className="size-4" aria-hidden="true" />
				{t("Edit")}
			</Link>
		</fieldset>
	);
}
