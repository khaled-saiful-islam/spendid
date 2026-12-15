import type {
	BudgetInput,
	BudgetLine,
	Category,
	CategoryInput,
	Goal,
	GoalInput,
	Summary,
	Transaction,
	TransactionInput,
	TransactionPage,
	TransactionPatch,
	Transfer,
	TransferInput,
	TransferPeriod,
} from "@spendid/shared";
import {
	infiniteQueryOptions,
	type QueryClient,
	queryOptions,
} from "@tanstack/react-query";
import { t } from "@/i18n";
import { api } from "./http";

const json = (method: string, body?: unknown): RequestInit => ({
	method,
	body: body === undefined ? undefined : JSON.stringify(body),
});

export const categoriesQuery = queryOptions({
	queryKey: ["categories"],
	// Default names show in the app language; a person's own names stay exactly as typed.
	queryFn: async () =>
		(await api<Category[]>("/api/categories")).map((c) =>
			c.own ? c : { ...c, name: t(c.name) },
		),
	staleTime: Number.POSITIVE_INFINITY,
});

export const summaryQuery = queryOptions({
	queryKey: ["summary"],
	queryFn: () => api<Summary>("/api/summary"),
	staleTime: 15_000,
});

/** Expenses per page in lists (Activity, a day's expenses); more load only on "Show more". */
export const PAGE_SIZE = 20;

export interface ActivityFilters {
	categoryId?: string;
	q?: string;
	/** One calendar day ("YYYY-MM-DD") in the app's time zone. */
	day?: string;
}

export const transactionsQuery = (filters: ActivityFilters) =>
	infiniteQueryOptions({
		queryKey: ["transactions", filters],
		initialPageParam: "",
		queryFn: ({ pageParam }) => {
			const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
			if (pageParam) params.set("cursor", pageParam);
			if (filters.categoryId) params.set("categoryId", filters.categoryId);
			if (filters.q) params.set("q", filters.q);
			if (filters.day) params.set("day", filters.day);
			return api<TransactionPage>(`/api/transactions?${params}`);
		},
		getNextPageParam: (last) => last.nextCursor ?? undefined,
	});

export const budgetsQuery = queryOptions({
	queryKey: ["budgets"],
	queryFn: () => api<BudgetLine[]>("/api/budgets"),
});

export const transfersQuery = queryOptions({
	queryKey: ["transfers"],
	queryFn: () => api<Transfer[]>("/api/transfers"),
});

/** Earlier periods' transfers, view only. Under "transfers", so a save refreshes it too. */
export const transferHistoryQuery = queryOptions({
	queryKey: ["transfers", "history"],
	queryFn: () => api<TransferPeriod[]>("/api/transfers/history"),
});

export const goalsQuery = queryOptions({
	queryKey: ["goals"],
	queryFn: () => api<Goal[]>("/api/goals"),
});

export const moneyApi = {
	addTransaction: (input: TransactionInput) =>
		api<Transaction>("/api/transactions", json("POST", input)),
	updateTransaction: (id: string, patch: TransactionPatch) =>
		api<Transaction>(`/api/transactions/${id}`, json("PATCH", patch)),
	deleteTransaction: (id: string) =>
		api<Transaction>(`/api/transactions/${id}`, json("DELETE")),
	restoreTransaction: (id: string) =>
		api<Transaction>(`/api/transactions/${id}/restore`, json("POST")),
	setBudget: (input: BudgetInput) =>
		api<BudgetLine[]>("/api/budgets", json("PUT", input)),
	setTransfers: (list: TransferInput[]) =>
		api<Transfer[]>("/api/transfers", json("PUT", list)),
	createGoal: (input: GoalInput) =>
		api<Goal>("/api/goals", json("POST", input)),
	updateGoal: (id: string, input: GoalInput) =>
		api<Goal>(`/api/goals/${id}`, json("PUT", input)),
	depositGoal: (id: string, amountMinor: number) =>
		api<Goal>(`/api/goals/${id}/deposit`, json("POST", { amountMinor })),
	archiveGoal: (id: string) => api<null>(`/api/goals/${id}`, json("DELETE")),
	createCategory: (input: CategoryInput) =>
		api<Category>("/api/categories", json("POST", input)),
	updateCategory: (id: string, input: CategoryInput) =>
		api<Category>(`/api/categories/${id}`, json("PUT", input)),
	deleteCategory: (id: string) =>
		api<null>(`/api/categories/${id}`, json("DELETE")),
};

/** After any money change: refresh the numbers that depend on it. */
export function refreshMoney(queryClient: QueryClient): Promise<void> {
	return Promise.all(
		[
			"summary",
			"transactions",
			"goals",
			"budgets",
			"transfers",
			"insights",
		].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
	).then(() => undefined);
}
