import { formatMinor, type Transaction } from "@spendid/shared";
import {
	keepPreviousData,
	useInfiniteQuery,
	useQuery,
} from "@tanstack/react-query";
import { ChevronDown, LoaderCircle, Plus, SearchX } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useDeferredValue, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { t } from "@/i18n";
import {
	categoriesQuery,
	summaryQuery,
	transactionsQuery,
} from "@/lib/money-api";
import { addDays, appToday, formatDay } from "@/lib/time";
import { capture } from "../capture/capture-store";
import { localDate } from "../capture/draft";
import { TransactionRow, useCategoryMap } from "../money/TransactionRow";
import { CategoryChips, SearchField } from "./ExpenseFilters";

interface DayGroup {
	day: string;
	items: Transaction[];
	totalMinor: number;
	currency: string;
}

function groupByDay(items: Transaction[]): DayGroup[] {
	const groups = new Map<string, DayGroup>();
	for (const tx of items) {
		const day = localDate(new Date(tx.occurredAt));
		const g = groups.get(day);
		groups.set(day, {
			day,
			items: [...(g?.items ?? []), tx],
			totalMinor: (g?.totalMinor ?? 0) + tx.homeAmountMinor,
			currency: g?.currency ?? tx.homeCurrency,
		});
	}
	return [...groups.values()];
}

function dayLabel(day: string): string {
	const today = appToday();
	if (day === today) return t("Today");
	if (day === addDays(today, -1)) return t("Yesterday");
	return formatDay(day, { weekday: "long", day: "numeric", month: "long" });
}

/** Every expense, newest first, grouped by day; search and a category row narrow it. */
export function ExpensesView({
	initialCategory,
}: {
	initialCategory?: string;
}) {
	const [search, setSearch] = useState("");
	const [categoryId, setCategoryId] = useState(initialCategory ?? "");
	const q = useDeferredValue(search.trim());
	const { data: categories = [] } = useQuery(categoriesQuery);
	const { data: summary } = useQuery(summaryQuery);
	const categoryMap = useCategoryMap();
	const reduce = useReducedMotion();
	// The last list stays up (dimmed) while the next one loads, instead of a blank skeleton.
	const query = useInfiniteQuery({
		...transactionsQuery({
			q: q || undefined,
			categoryId: categoryId || undefined,
		}),
		placeholderData: keepPreviousData,
	});
	// The category whose expenses are on screen; it moves once the new list has arrived, which
	// swaps the list with a fade instead of a jump.
	const [shown, setShown] = useState(categoryId);
	if (!query.isPlaceholderData && shown !== categoryId) setShown(categoryId);
	const items = query.data?.pages.flatMap((p) => p.items) ?? [];
	const total = query.data?.pages[0]?.total ?? items.length;
	const filtering = Boolean(q || categoryId);

	return (
		<div className="space-y-4">
			<div className="space-y-3">
				<SearchField value={search} onChange={setSearch} />
				<CategoryChips
					categories={categories}
					summary={summary}
					value={categoryId}
					onChange={setCategoryId}
				/>
			</div>

			{query.isPending ? (
				<div className="h-64 animate-pulse rounded-panel bg-surface" />
			) : (
				<AnimatePresence mode="wait" initial={false}>
					<motion.div
						key={shown}
						aria-busy={query.isPlaceholderData}
						initial={reduce ? false : { opacity: 0, y: 14 }}
						animate={{ opacity: query.isPlaceholderData ? 0.5 : 1, y: 0 }}
						exit={
							reduce
								? { opacity: 0, transition: { duration: 0 } }
								: { opacity: 0, y: -6, transition: { duration: 0.12 } }
						}
						transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
					>
						{items.length === 0 ? (
							<Empty filtering={filtering} />
						) : (
							<div className="space-y-5">
								{groupByDay(items).map((g, i) => (
									<motion.section
										key={g.day}
										aria-label={dayLabel(g.day)}
										initial={reduce ? false : { opacity: 0, y: 10 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{
											delay: reduce ? 0 : Math.min(i, 6) * 0.05,
											duration: 0.35,
											ease: [0.16, 1, 0.3, 1],
										}}
									>
										<div className="sticky top-0 z-10 flex items-baseline justify-between bg-bg px-1 pt-1 pb-2">
											<h2 className="text-[0.95rem] font-semibold">
												{dayLabel(g.day)}
											</h2>
											<span
												data-money
												className="num text-[0.92rem] font-medium text-ink-soft"
											>
												{formatMinor(g.totalMinor, g.currency)}
											</span>
										</div>
										<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
											<AnimatePresence initial={false}>
												{g.items.map((tx) => (
													<TransactionRow
														key={tx.id}
														t={tx}
														category={categoryMap.get(tx.categoryId)}
													/>
												))}
											</AnimatePresence>
										</ul>
									</motion.section>
								))}
								<MoreFooter
									shown={items.length}
									total={total}
									hasNextPage={query.hasNextPage}
									loading={query.isFetchingNextPage}
									onMore={() => void query.fetchNextPage()}
								/>
							</div>
						)}
					</motion.div>
				</AnimatePresence>
			)}
		</div>
	);
}

function MoreFooter({
	shown,
	total,
	hasNextPage,
	loading,
	onMore,
}: {
	shown: number;
	total: number;
	hasNextPage: boolean;
	loading: boolean;
	onMore: () => void;
}) {
	// Nothing loads on its own: the next 20 come only when asked for.
	return (
		<div className="flex flex-col items-center gap-3 py-3">
			{hasNextPage && (
				<button
					type="button"
					onClick={onMore}
					disabled={loading}
					className={buttonClass("ghost", "md", "bg-surface shadow-lift")}
				>
					{loading ? (
						<LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
					) : (
						<ChevronDown className="size-5" aria-hidden="true" />
					)}
					{loading ? t("Loading more") : t("Show more")}
				</button>
			)}
			{!hasNextPage && (
				<p className="num text-[0.85rem] text-ink-faint" aria-live="polite">
					{t(
						total === 1
							? "That's everything: 1 expense."
							: "That's everything: {total} expenses.",
						{ total: Math.max(total, shown) },
					)}
				</p>
			)}
		</div>
	);
}

function Empty({ filtering }: { filtering: boolean }) {
	return (
		<div className="flex flex-col items-center rounded-panel bg-surface px-6 py-12 text-center shadow-lift">
			<span className="grid size-12 place-items-center rounded-full bg-surface-2 text-ink-soft">
				{filtering ? (
					<SearchX className="size-5" aria-hidden="true" />
				) : (
					<Plus className="size-5" aria-hidden="true" />
				)}
			</span>
			<p className="mt-3 text-[1.05rem] font-semibold">
				{filtering ? t("Nothing matches that") : t("No spending yet")}
			</p>
			<p className="mt-1 max-w-[36ch] text-[0.92rem] text-ink-soft">
				{filtering
					? t("Try another word or category.")
					: t("Everything you log shows up here, newest first.")}
			</p>
			{!filtering && (
				<button
					type="button"
					onClick={capture.openType}
					className={buttonClass("coin", "md", "mt-5")}
				>
					{t("Add an expense")}
				</button>
			)}
		</div>
	);
}
