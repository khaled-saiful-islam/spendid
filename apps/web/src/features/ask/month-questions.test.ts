import { describe, expect, it } from "vitest";
import { type MonthQuestionInput, monthQuestions } from "./month-questions";

const GROCERIES = {
	id: "g",
	name: "Groceries",
	icon: "ShoppingBasket",
	tint: "lime",
	own: false,
};
const EATING = {
	id: "e",
	name: "Eating out",
	icon: "Utensils",
	tint: "orange",
	own: false,
};

/** A calm, on-pace month: 10 days in, RM 50 a day, nothing unusual. */
function input(
	over: Partial<MonthQuestionInput["summary"]> = {},
): MonthQuestionInput {
	return {
		summary: {
			incomeMinor: 450_000,
			reservedMinor: 0,
			monthSpentMinor: 50_000,
			dailyMinor: Array(10).fill(5_000),
			period: {
				kind: "month",
				start: "2026-12-01",
				end: "2026-12-31",
				days: 31,
			},
			byCategory: [
				{ categoryId: "g", spentMinor: 30_000 },
				{ categoryId: "e", spentMinor: 20_000 },
			],
			safe: { status: "ok" },
			bills: { minor: 0, items: [] },
			...over,
		},
		categories: [GROCERIES, EATING],
		goals: [],
		rises: [],
	};
}

const kinds = (i: MonthQuestionInput) => monthQuestions(i).map((q) => q.kind);

describe("monthQuestions", () => {
	it("asks about the biggest category by name", () => {
		const qs = monthQuestions(input());
		const cat = qs.find((q) => q.kind === "category");
		expect(cat?.question).toContain("groceries");
		expect(cat?.category?.tint).toBe("lime");
	});

	it("keeps a person's own category name exactly as typed", () => {
		const asb = { ...GROCERIES, name: "ASB", own: true };
		const qs = monthQuestions({ ...input(), categories: [asb, EATING] });
		expect(qs.find((q) => q.kind === "category")?.question).toContain("ASB");
	});

	it("leads with running out when the pace won't last", () => {
		const qs = monthQuestions(
			input({ dailyMinor: Array(10).fill(40_000), monthSpentMinor: 400_000 }),
		);
		expect(qs[0]?.kind).toBe("runs-out");
	});

	it("spots a day far above the rest and names its date", () => {
		const daily = Array(10).fill(3_000);
		daily[7] = 30_000;
		const qs = monthQuestions(input({ dailyMinor: daily }));
		const spike = qs.find((q) => q.kind === "spike");
		expect(spike?.question).toMatch(/8 Dec/);
	});

	it("asks about late payments before bills still to come", () => {
		const qs = monthQuestions(
			input({
				bills: {
					minor: 3_500,
					items: [
						{
							merchant: "Gym",
							day: "2026-12-10",
							amountMinor: 3_500,
							late: true,
						},
					],
				},
			}),
		);
		expect(kinds(input())).not.toContain("late");
		expect(qs.map((q) => q.kind)).toContain("late");
		expect(qs.map((q) => q.kind)).not.toContain("bills");
	});

	it("names a subscription whose price went up", () => {
		const qs = monthQuestions({ ...input(), rises: ["Netflix"] });
		expect(qs.find((q) => q.kind === "rise")?.question).toContain("Netflix");
	});

	it("notices weekends costing more than weekdays", () => {
		// Dec 2026 starts on a Tuesday: days 5, 6 are Sat, Sun.
		const daily = Array(10).fill(2_000);
		daily[4] = 12_000;
		daily[5] = 12_000;
		expect(kinds(input({ dailyMinor: daily }))).toContain("weekend");
	});

	it("never repeats a kind and stops at the limit", () => {
		const qs = monthQuestions(input(), 3);
		expect(qs).toHaveLength(3);
		expect(new Set(qs.map((q) => q.kind)).size).toBe(3);
	});

	it("still offers something with no spending yet", () => {
		const qs = monthQuestions(
			input({ dailyMinor: [0], monthSpentMinor: 0, byCategory: [] }),
		);
		expect(qs.length).toBeGreaterThan(0);
	});
});
