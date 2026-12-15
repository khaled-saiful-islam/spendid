import { useQuery } from "@tanstack/react-query";
import { recurringQuery } from "@/lib/insights-api";
import { categoriesQuery, goalsQuery, summaryQuery } from "@/lib/money-api";
import { type MonthQuestion, monthQuestions } from "./month-questions";

/** This period's questions worth asking, from the person's own data (empty until it loads). */
export function useMonthQuestions(max?: number): MonthQuestion[] {
	const { data: summary } = useQuery(summaryQuery);
	const { data: categories = [] } = useQuery(categoriesQuery);
	const { data: goals = [] } = useQuery(goalsQuery);
	const { data: recurring } = useQuery(recurringQuery);
	if (!summary) return [];
	const rises = (recurring?.items ?? [])
		.filter(
			(r) =>
				r.previousAmountMinor !== null && r.amountMinor > r.previousAmountMinor,
		)
		.map((r) => r.merchant);
	return monthQuestions({ summary, categories, goals, rises }, max);
}
