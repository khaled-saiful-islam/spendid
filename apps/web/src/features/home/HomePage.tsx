import { type Category, formatMinor, type Summary } from "@spendid/shared";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { meQuery } from "@/lib/me";
import { summaryQuery } from "@/lib/money-api";
import { appHour, formatMoment } from "@/lib/time";
import { capture } from "../capture/capture-store";
import { TransactionRow, useCategoryMap } from "../money/TransactionRow";
import { PendingReceipts } from "../scan/PendingReceipts";
import { DueSoonCard } from "../subscriptions/DueSoonCard";
import { DraftCycleCard } from "./DraftCycleCard";
import { InstallNudge } from "./InstallNudge";
import { SafeCard } from "./SafeCard";
import { StatTiles } from "./StatTiles";

function greeting(date: Date): string {
	const h = appHour(date);
	if (h < 5) return t("Up late");
	if (h < 12) return t("Good morning");
	if (h < 18) return t("Good afternoon");
	return t("Good evening");
}

/**
 * Home reads top to bottom: what's safe today (with the month day by day), three numbers
 * worth a glance, today's expenses, and any payments overdue.
 */
export function HomePage() {
	const { data: me } = useSuspenseQuery(meQuery);
	const { data: summary } = useQuery(summaryQuery);
	const now = new Date();
	const categories = useCategoryMap();
	const firstName = me?.user.name.split(" ")[0] ?? "";

	return (
		<div className="space-y-6">
			<PageHeader
				title={`${greeting(now)}, ${firstName}`}
				sub={formatMoment(now, {
					weekday: "long",
					day: "numeric",
					month: "long",
				})}
			/>

			<InstallNudge />
			<PendingReceipts />
			{summary && <DraftCycleCard summary={summary} />}

			{summary ? (
				<>
					<SafeCard summary={summary} />
					<StatTiles summary={summary} />
				</>
			) : (
				<div className="space-y-3" aria-hidden="true">
					<div className="h-40 animate-pulse rounded-panel bg-surface" />
					<div className="h-28 animate-pulse rounded-panel bg-surface" />
				</div>
			)}

			<TodayList summary={summary} categories={categories} />
			<DueSoonCard />
		</div>
	);
}

/** Today's expenses, or one tap to log the first. */
function TodayList({
	summary,
	categories,
}: {
	summary: Summary | undefined;
	categories: Map<string, Category>;
}) {
	const todayTotal =
		summary?.today.reduce((s, x) => s + x.homeAmountMinor, 0) ?? 0;
	return (
		<section aria-labelledby="today-title" className="space-y-2.5">
			<SectionHeader
				id="today-title"
				title={t("Today")}
				sub={
					summary && todayTotal > 0 ? (
						<span data-money>
							{t("{amount} spent", {
								amount: formatMinor(todayTotal, summary.homeCurrency),
							})}
						</span>
					) : undefined
				}
				action={
					<Link
						to="/app/activity"
						className="inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
					>
						{t("All expenses")}
						<ChevronRight className="size-4" aria-hidden="true" />
					</Link>
				}
			/>
			<div className="overflow-hidden rounded-panel bg-surface shadow-lift">
				{summary && summary.today.length === 0 ? (
					<button
						type="button"
						onClick={capture.openType}
						className="flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-surface-2/60"
					>
						<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
							<Plus className="size-5" aria-hidden="true" />
						</span>
						<span className="min-w-0 flex-1">
							<span className="block font-medium">
								{t("Nothing logged yet today")}
							</span>
							<span className="block text-[0.85rem] text-ink-soft">
								{t("Say it, snap it or type it. It takes a few seconds.")}
							</span>
						</span>
					</button>
				) : (
					<ul className="divide-y divide-line">
						<AnimatePresence initial={false}>
							{summary?.today.map((tx) => (
								<TransactionRow
									key={tx.id}
									t={tx}
									category={categories.get(tx.categoryId)}
								/>
							))}
						</AnimatePresence>
					</ul>
				)}
			</div>
		</section>
	);
}
