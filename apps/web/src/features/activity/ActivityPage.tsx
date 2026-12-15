import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { PageHeader } from "@/components/ui/PageHeader";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { InsightsView } from "../insights/InsightsView";
import { ExpensesView } from "./ExpensesView";

const TABS = [
	{ id: "expenses", label: t("Expenses") },
	{ id: "insights", label: t("Insights") },
] as const;

/** Expenses list or Insights, switched by `?view=` so other screens can link straight to either. */
export function ActivityPage({
	view,
	initialCategory,
}: {
	view: "expenses" | "insights";
	initialCategory?: string;
}) {
	return (
		<div className="space-y-5">
			<PageHeader title={t("Activity")} />
			<nav
				aria-label={t("Activity views")}
				className="grid grid-cols-2 rounded-full bg-ink/6 p-0.5 dark:bg-white/10"
			>
				{TABS.map((tab) => (
					<Link
						key={tab.id}
						to="/app/activity"
						search={tab.id === "insights" ? { view: "insights" } : {}}
						aria-current={view === tab.id ? "page" : undefined}
						className={cn(
							"relative z-10 grid min-h-10 place-items-center rounded-full px-3 text-[0.95rem] font-semibold transition-colors",
							view === tab.id ? "text-ink" : "text-ink-soft hover:text-ink",
						)}
					>
						{view === tab.id && (
							<motion.span
								layoutId="activity-tab"
								className="absolute inset-0 -z-10 rounded-full bg-surface shadow-sm dark:bg-plum-700"
								transition={{ type: "spring", stiffness: 420, damping: 41 }}
							/>
						)}
						{tab.label}
					</Link>
				))}
			</nav>
			{view === "insights" ? (
				<InsightsView />
			) : (
				<ExpensesView key={initialCategory} initialCategory={initialCategory} />
			)}
		</div>
	);
}
