import {
	type BudgetLine,
	type Category,
	formatMinor,
	minorDigits,
	parseAmount,
	type Summary,
	toMinor,
} from "@spendid/shared";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useState } from "react";
import { CategoryIcon } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { moneyApi, refreshMoney } from "@/lib/money-api";
import { periodWords } from "@/lib/period-words";

function Bar({
	spent,
	target,
	tone,
}: {
	spent: number;
	target: number;
	tone: string;
}) {
	const ratio = target > 0 ? spent / target : 0;
	return (
		<div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
			<motion.div
				className={cn("h-full rounded-full", ratio > 1 ? "bg-over" : tone)}
				initial={{ width: 0 }}
				animate={{ width: `${Math.min(ratio, 1) * 100}%` }}
				transition={{ type: "spring", stiffness: 80, damping: 18 }}
			/>
		</div>
	);
}

interface CategoryBudgetsProps {
	summary: Summary;
	categories: Category[];
	budgets: BudgetLine[];
	zeroBased: boolean;
}

/** Envelope and zero-based styles: a limit per category, set inline. */
export function CategoryBudgets({
	summary,
	categories,
	budgets,
	zeroBased,
}: CategoryBudgetsProps) {
	const queryClient = useQueryClient();
	const [editing, setEditing] = useState<string | null>(null);
	const [value, setValue] = useState("");
	const [error, setError] = useState<string>();
	const cur = summary.homeCurrency;
	const cycle = summary.period.kind === "cycle";
	const limitOf = new Map(
		budgets.map((b) => [b.categoryId, b.monthlyLimitMinor]),
	);
	const spentOf = new Map(
		summary.byCategory.map((c) => [c.categoryId, c.spentMinor]),
	);
	const assigned =
		budgets.reduce((s, b) => s + b.monthlyLimitMinor, 0) +
		summary.reservedMinor;
	const unassigned = (summary.incomeMinor ?? 0) - assigned;

	async function save(categoryId: string) {
		const n = parseAmount(value);
		// Blank or 0 clears the limit; anything unreadable is pointed out, never saved.
		if (!(n >= 0)) return setError(t("Enter an amount like 500 or 1,200.50."));
		const monthlyLimitMinor = n === 0 ? null : toMinor(n, cur);
		try {
			await moneyApi.setBudget({ categoryId, monthlyLimitMinor });
			await refreshMoney(queryClient);
			setError(undefined);
			setEditing(null);
		} catch {
			setError(t("Couldn't save. Try again."));
		}
	}

	return (
		<div className="space-y-3">
			{zeroBased && summary.incomeMinor !== null && (
				<p
					data-money
					className={cn(
						"rounded-tile px-3.5 py-2.5 text-[0.92rem] font-medium",
						unassigned === 0
							? "bg-safe/12 text-safe"
							: unassigned > 0
								? "bg-warn/14 text-warn"
								: "bg-over/12 text-over",
					)}
				>
					{unassigned === 0
						? t("Every bit of income has a job. Nicely done.")
						: unassigned > 0
							? t("{amount} still needs a job.", {
									amount: formatMinor(unassigned, cur),
								})
							: t("You've planned {amount} more than you earn.", {
									amount: formatMinor(-unassigned, cur),
								})}
				</p>
			)}
			<ul className="divide-y divide-line">
				{categories.map((c) => {
					const limit = limitOf.get(c.id);
					const spent = spentOf.get(c.id) ?? 0;
					const open = editing === c.id;
					return (
						<li key={c.id} className="py-2.5">
							<div className="flex items-center gap-3">
								<CategoryIcon
									icon={c.icon}
									tint={c.tint}
									size="sm"
									className="size-8"
								/>
								<span className="min-w-0 flex-1 font-medium break-words">
									{t(c.name)}
								</span>
								<button
									type="button"
									onClick={() => {
										setError(undefined);
										setEditing(open ? null : c.id);
										setValue(
											limit ? (limit / 10 ** minorDigits(cur)).toString() : "",
										);
									}}
									className="num min-h-10 shrink-0 rounded-full px-3 py-1.5 text-right text-[0.92rem] hover:bg-surface-2"
								>
									{limit ? (
										<>
											<span data-money className="font-semibold">
												{formatMinor(spent, cur)}
											</span>{" "}
											<span data-money className="text-ink-soft">
												{t("of {amount}", { amount: formatMinor(limit, cur) })}
											</span>
										</>
									) : (
										<span className="font-semibold text-accent">
											{t("Set limit")}
										</span>
									)}
								</button>
							</div>
							{limit ? (
								<Bar spent={spent} target={limit} tone="bg-accent" />
							) : null}
							{open && (
								<form
									className="mt-3 flex gap-2"
									onSubmit={(e) => {
										e.preventDefault();
										void save(c.id);
									}}
								>
									<input
										ref={(el) => el?.focus()}
										inputMode="decimal"
										aria-label={
											cycle
												? t("Limit per cycle for {category}", {
														category: t(c.name),
													})
												: t("Monthly limit for {category}", {
														category: t(c.name),
													})
										}
										placeholder={periodWords(summary.period.kind).limit}
										aria-invalid={error ? true : undefined}
										aria-describedby={error ? `limit-error-${c.id}` : undefined}
										value={value}
										onChange={(e) =>
											setValue(e.target.value.replace(/[^\d.,]/g, ""))
										}
										className="num h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-4 focus:ring-accent/15"
									/>
									<button
										type="submit"
										className="h-11 shrink-0 rounded-full bg-accent px-5 font-semibold text-white hover:bg-accent/90"
									>
										{t("Save")}
									</button>
								</form>
							)}
							{open && error && (
								<p
									id={`limit-error-${c.id}`}
									role="alert"
									className="mt-2 text-[0.9rem] text-over"
								>
									{error}
								</p>
							)}
						</li>
					);
				})}
			</ul>
		</div>
	);
}
