import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { CategoryIcon } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { categoriesQuery, summaryQuery } from "@/lib/money-api";

/** How many icons overlap on the left: the most-used categories this period. */
const SHOWN = 4;

/**
 * The way into Categories from Plan: the categories carrying this period's spending as an
 * overlapping row of icons, how many are in use, and how many are the person's own.
 */
export function CategoriesDoorway() {
	const { data: categories = [] } = useQuery(categoriesQuery);
	const { data: summary } = useQuery(summaryQuery);
	const byId = new Map(categories.map((c) => [c.id, c]));
	const used = (summary?.byCategory ?? [])
		.filter((c) => c.spentMinor > 0 && c.categoryId && byId.has(c.categoryId))
		.sort((a, b) => b.spentMinor - a.spentMinor)
		.flatMap((c) => {
			const cat = c.categoryId ? byId.get(c.categoryId) : undefined;
			return cat ? [cat] : [];
		});
	const own = categories.filter((c) => c.own).length;
	const lead = used.length > 0 ? used : categories.slice(0, SHOWN);

	return (
		<Link
			to="/app/categories"
			className="group flex items-center gap-4 rounded-panel bg-surface p-4 shadow-lift hover:bg-surface-2/60 sm:p-5"
		>
			<span className="flex shrink-0" aria-hidden="true">
				{lead.slice(0, SHOWN).map((c, i) => (
					<span
						key={c.id}
						className="rounded-full ring-[3px] ring-surface"
						style={{
							marginLeft: i === 0 ? 0 : "-0.7rem",
							zIndex: SHOWN - i,
						}}
					>
						<CategoryIcon icon={c.icon} tint={c.tint} />
					</span>
				))}
			</span>
			<span className="min-w-0 flex-1">
				<span className="block font-semibold">{t("Categories")}</span>
				<span className="block text-[0.85rem] leading-snug text-ink-soft">
					{used.length > 0
						? t(used.length === 1 ? "1 in use so far" : "{n} in use so far", {
								n: used.length,
							})
						: t("Add your own on top of the built-in set")}
					{own > 0 &&
						` · ${t(own === 1 ? "1 of your own" : "{n} of your own", { n: own })}`}
				</span>
			</span>
			<ChevronRight
				className="size-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5"
				aria-hidden="true"
			/>
		</Link>
	);
}
