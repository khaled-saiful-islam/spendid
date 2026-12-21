import type { Category } from "@spendid/shared";
import { describe, expect, it } from "vitest";
import { periodLine } from "./ask.agent";
import {
	answerCategoryProblems,
	coverageProblems,
	type Lookup,
	mentionedCategories,
	mentionedLastDays,
	mentionedPeriods,
	planNameProblems,
} from "./coverage";

const cat = (slug: string, name: string): Category =>
	({ id: `id-${slug}`, slug, name }) as Category;
const CATEGORIES = [
	cat("food", "Eating out"),
	cat("food-delivery", "Food delivery"),
	cat("groceries", "Groceries"),
	cat("transport", "Transport"),
	cat("health", "Health"),
	cat("fitness", "Sports & fitness"),
	cat("bills", "Bills & utilities"),
	cat("other", "Other"),
];
const TODAY = "2026-10-18"; // a Sunday

describe("mentionedPeriods", () => {
	it.each([
		["How much did I spend last week?", ["last_week"]],
		["Berapa saya belanja minggu lepas?", ["last_week"]],
		["What did I spend yesterday?", ["yesterday"]],
		["Belanja semalam?", ["yesterday"]],
		["Compare this month with last month", ["this_month", "last_month"]],
		["Berapa untuk barang dapur bulan lepas?", ["last_month"]],
		["Spending in the last 7 days", ["last_7_days"]],
		["past 30 days on transport", ["last_30_days"]],
		["How much this year?", ["this_year"]],
		["Belanja tahun lepas", ["last_year"]],
		["What's safe to spend today?", ["today"]],
		["How much on Grab?", []],
	])("%s", (question, periods) => {
		expect(mentionedPeriods(question)).toEqual(periods);
	});
});

describe("mentionedCategories", () => {
	it.each([
		["How much on groceries last month?", ["groceries"]],
		["grocery this week", ["groceries"]],
		["more on groceries than eating out", ["groceries", "food"]],
		["health and fitness this month", ["health", "fitness"]],
		["Berapa untuk barang dapur?", ["groceries"]],
		["bil api air bulan ini, bills", ["bills"]],
		["anything other than that?", []],
		["How much on coffee?", []],
		// "Food" alone is both ways of buying a meal, so an answer can't leave deliveries out.
		["How much on food this month?", ["food", "food-delivery"]],
		["How much on food delivery?", ["food-delivery"]],
		["Berapa untuk penghantaran makanan?", ["food-delivery"]],
		["eating out vs food delivery", ["food", "food-delivery"]],
		["How much on GrabFood?", []],
	])("%s", (question, slugs) => {
		expect(
			mentionedCategories(question, CATEGORIES).map((c) => c.slug),
		).toEqual(slugs);
	});

	it("asks for deliveries too when the question says food", () => {
		const eatingOut: Lookup = {
			from: "2026-10-01",
			to: "2026-10-18",
			groupBy: "category",
			categoryId: "id-food",
		};
		expect(
			coverageProblems({
				question: "How much did I spend on food this month?",
				today: TODAY,
				categories: CATEGORIES,
				lookups: [eatingOut],
			}),
		).toEqual([expect.stringContaining("Food delivery for this month")]);
	});
});

const problems = (question: string, lookups: Lookup[]) =>
	coverageProblems({ question, today: TODAY, categories: CATEGORIES, lookups });

describe("coverageProblems", () => {
	it("passes when the asked period was looked up exactly", () => {
		expect(
			problems("How much did I spend last week?", [
				{ from: "2026-10-05", to: "2026-10-11", groupBy: "category" },
			]),
		).toEqual([]);
	});

	it("rejects a right-looking total for the wrong week", () => {
		const out = problems("How much did I spend last week?", [
			{ from: "2026-10-12", to: "2026-10-18", groupBy: "category" },
		]);
		expect(out).toHaveLength(1);
		expect(out[0]).toMatch(/last week \(2026-10-05 to 2026-10-11\)/);
	});

	it("accepts a longer lookup broken down finely enough to read the period off", () => {
		expect(
			problems("Compare this month with last month", [
				{ from: "2026-09-01", to: "2026-10-18", groupBy: "month" },
			]),
		).toEqual([]);
		expect(
			problems("How much did I spend last week?", [
				{ from: "2026-09-19", to: "2026-10-18", groupBy: "day" },
			]),
		).toEqual([]);
		expect(
			problems("How much did I spend last week?", [
				{ from: "2026-09-01", to: "2026-10-18", groupBy: "month" },
			]),
		).toHaveLength(1);
	});

	it("needs the category and the period in the same lookup", () => {
		expect(
			problems("How much on groceries last month?", [
				{
					from: "2026-09-01",
					to: "2026-09-30",
					groupBy: "category",
					categoryId: "id-groceries",
				},
			]),
		).toEqual([]);
		// Groceries this month and everything last month: both "covered", still the wrong number.
		const out = problems("How much on groceries last month?", [
			{
				from: "2026-10-01",
				to: "2026-10-18",
				groupBy: "category",
				categoryId: "id-groceries",
			},
			{ from: "2026-09-01", to: "2026-09-30", groupBy: "merchant" },
		]);
		expect(out).toHaveLength(1);
		expect(out[0]).toMatch(/Groceries.*last month/);
	});

	it("a breakdown by category covers every category in it", () => {
		expect(
			problems("How much more on groceries than eating out this month?", [
				{ from: "2026-10-01", to: "2026-10-18", groupBy: "category" },
			]),
		).toEqual([]);
	});

	it("a period total must cover all spending, not one category", () => {
		expect(
			problems("How much did I spend this month?", [
				{
					from: "2026-10-01",
					to: "2026-10-18",
					groupBy: "category",
					categoryId: "id-food",
				},
			]),
		).toHaveLength(1);
	});

	it("a category the question hints at with everyday words counts ('eat out')", () => {
		expect(
			problems("How many times did I eat out this month?", [
				{
					from: "2026-10-01",
					to: "2026-10-18",
					groupBy: "list",
					categoryId: "id-food",
				},
			]),
		).toEqual([]);
	});

	it("the biggest expense needs a list sorted by size, or every match", () => {
		const newest: Lookup = {
			from: "2026-10-01",
			to: "2026-10-18",
			groupBy: "list",
			sort: "newest",
			complete: false,
		};
		expect(
			problems("What was my biggest expense this month?", [newest]),
		).toHaveLength(1);
		expect(
			problems("What was my biggest expense this month?", [
				{ ...newest, sort: "biggest" },
			]),
		).toEqual([]);
		expect(
			problems("Perbelanjaan paling mahal bulan ini?", [
				{ ...newest, complete: true },
			]),
		).toEqual([]);
		expect(
			problems("What's my cheapest purchase this month?", [
				{ ...newest, sort: "biggest" },
			]),
		).toHaveLength(1);
		// The biggest category or shop comes from a breakdown, not a list.
		expect(
			problems("Which category was my biggest this month?", [
				{ from: "2026-10-01", to: "2026-10-18", groupBy: "category" },
			]),
		).toEqual([]);
	});

	it("a spending question with a period but no lookup at all is a problem", () => {
		expect(problems("How much did I spend yesterday?", [])).toHaveLength(1);
	});

	it("leaves questions that aren't about spending alone", () => {
		expect(problems("Remind me about bills this week", [])).toEqual([]);
		expect(problems("Add a goal for a new car this year", [])).toEqual([]);
	});

	it("the budget overview answers today's and this month's questions", () => {
		expect(
			problems("What's safe to spend today?", [
				{ from: "2026-10-01", to: "2026-10-18", groupBy: "category" },
				{ from: "2026-10-18", to: "2026-10-18", groupBy: "category" },
			]),
		).toEqual([]);
	});

	it("monthly transfers must come from the plan, in English or Malay", () => {
		const asked = (question: string, planRead: boolean) =>
			coverageProblems({
				question,
				today: TODAY,
				categories: CATEGORIES,
				lookups: [],
				planRead,
			});
		for (const q of [
			"How much do I transfer out every month?",
			"What are my monthly transfers?",
			"Berapa jumlah pindahan saya setiap bulan?",
			"How does pay yourself first work for me?",
		]) {
			expect(asked(q, false), q).toHaveLength(1);
			expect(asked(q, true), q).toEqual([]);
		}
		expect(
			asked("How much did I spend on food this month?", false),
		).not.toEqual(expect.arrayContaining([expect.stringMatching(/transfers/)]));
	});
});

describe("answerCategoryProblems", () => {
	const check = (question: string, answer: string) =>
		answerCategoryProblems({ question, answer, categories: CATEGORIES });

	it("rejects an answer that leaves out a category the question asked about", () => {
		const food = "How much did I spend on food this month?";
		expect(
			check(food, "You spent RM 34.70 on food delivery this month."),
		).toEqual([expect.stringContaining("doesn't give Eating out")]);
		// "Food" in an answer is only Eating out's name, so deliveries are still missing.
		expect(check(food, "You spent RM 156.80 on food this month.")).toEqual([
			expect.stringContaining("doesn't give Food delivery"),
		]);
		expect(
			check(
				"Did I spend more on groceries than eating out?",
				"Groceries came to RM 200.00, so yes.",
			),
		).toEqual([expect.stringContaining("doesn't give Eating out")]);
	});

	it("accepts an answer that gives each one, in English or Malay", () => {
		expect(
			check(
				"How much did I spend on food this month?",
				"RM 191.50 on food: RM 156.80 eating out and RM 34.70 food delivery.",
			),
		).toEqual([]);
		expect(
			check(
				"Berapa saya belanja untuk makan di luar dan penghantaran makanan?",
				"Makan di luar RM 156.80 dan penghantaran makanan RM 34.70.",
			),
		).toEqual([]);
		expect(
			check(
				"Did I spend more on groceries than eating out?",
				"Yes: groceries RM 200.00, eating out RM 156.80.",
			),
		).toEqual([]);
	});

	it("leaves one-category questions alone", () => {
		expect(check("How much on food delivery?", "RM 34.70 this month.")).toEqual(
			[],
		);
	});
});

describe("planNameProblems", () => {
	const check = (
		question: string,
		answer: string,
		method: Parameters<typeof planNameProblems>[0]["method"],
	) => planNameProblems({ question, answer, method });

	it("rejects naming a plan the person isn't on, in English or Malay", () => {
		expect(
			check(
				"Berapa jumlah pindahan saya setiap bulan?",
				'Anda menggunakan pelan "bayar diri sendiri dahulu" yang menghantar RM 1,300.',
				"fifty_thirty_twenty",
			),
		).toHaveLength(1);
		expect(
			check(
				"What budget style am I using?",
				"You use envelopes.",
				"pay_yourself_first",
			),
		).toHaveLength(1);
		expect(check("What's my plan?", "You're on 50/30/20.", null)).toHaveLength(
			1,
		);
	});

	it("accepts the person's own plan", () => {
		expect(
			check(
				"What budget style am I using?",
				"You use 50 / 30 / 20.",
				"fifty_thirty_twenty",
			),
		).toEqual([]);
		expect(
			check(
				"Berapa pindahan saya?",
				"Pelan anda: Bayar diri sendiri dahulu.",
				"pay_yourself_first",
			),
		).toEqual([]);
	});

	it("allows other plans when the question names one or asks for advice", () => {
		expect(
			check(
				"Is envelopes better for me?",
				"Envelopes or 50/30/20 both work.",
				"pay_yourself_first",
			),
		).toEqual([]);
		expect(
			check(
				"Which budget style should I use?",
				"Try pay yourself first.",
				null,
			),
		).toEqual([]);
	});
});

describe("the last N days", () => {
	it("reads 'last 3 days', 'past five days' and '3 hari lepas'", () => {
		expect(mentionedLastDays("Last 3 days")).toEqual([3]);
		expect(mentionedLastDays("what did I spend the past five days?")).toEqual([
			5,
		]);
		expect(mentionedLastDays("Berapa saya belanja 3 hari lepas")).toEqual([3]);
		expect(
			mentionedLastDays("expenses of last 2 days including today"),
		).toEqual([2]);
		expect(mentionedLastDays("this month")).toEqual([]);
	});

	it("needs one lookup of exactly those days, up to today", () => {
		// TODAY is 2026-10-18 in these tests.
		expect(
			problems("Last 3 days", [
				{ from: "2026-10-16", to: "2026-10-18", groupBy: "day" },
			]),
		).toEqual([]);
		// Day-by-day lookups (or the wrong span) don't hold the total: the model would add it up.
		const piecemeal = problems("Last 3 days", [
			{ from: "2026-10-18", to: "2026-10-18", groupBy: "day" },
			{ from: "2026-10-17", to: "2026-10-17", groupBy: "day" },
			{ from: "2026-10-16", to: "2026-10-16", groupBy: "day" },
		]);
		expect(piecemeal).toHaveLength(1);
		expect(piecemeal[0]).toMatch(/lastDays 3/);
		expect(
			problems("expenses of last 2 days including today", [
				{ from: "2026-10-17", to: "2026-10-18", groupBy: "day" },
			]),
		).toEqual([]);
	});
});

describe("cycles", () => {
	const cycles = {
		current: { from: "2026-10-29", to: "2026-11-28" },
		previous: { from: "2026-09-29", to: "2026-10-28" },
	};
	const ask = (question: string, lookups: Lookup[], withCycles = true) =>
		coverageProblems({
			question,
			today: "2026-11-10",
			categories: [],
			lookups,
			cycles: withCycles ? cycles : null,
		});

	it("reads 'this cycle' and 'last cycle' in English and Malay", () => {
		expect(mentionedPeriods("how much did I spend this cycle?")).toEqual([
			"this_cycle",
		]);
		expect(mentionedPeriods("berapa saya belanja kitaran lepas")).toEqual([
			"last_cycle",
		]);
		expect(mentionedPeriods("what have I spent since payday")).toEqual([
			"this_cycle",
		]);
	});

	it("needs the cycle's days, not the calendar month", () => {
		const problems = ask("how much did I spend this cycle?", [
			{ from: "2026-11-01", to: "2026-11-10", groupBy: "category" },
		]);
		expect(problems.join(" ")).toContain(
			"this cycle (2026-10-29 to 2026-11-10)",
		);
		expect(
			ask("how much did I spend this cycle?", [
				{ from: "2026-10-29", to: "2026-11-10", groupBy: "category" },
			]),
		).toEqual([]);
	});

	it("needs the whole previous cycle for 'last cycle'", () => {
		expect(
			ask("how much did I spend last cycle?", [
				{ from: "2026-09-29", to: "2026-10-28", groupBy: "category" },
			]),
		).toEqual([]);
		expect(
			ask("how much did I spend last cycle?", [
				{ from: "2026-10-01", to: "2026-10-31", groupBy: "category" },
			]).length,
		).toBeGreaterThan(0);
	});

	it("keeps 'this month' as the calendar month for cycle users", () => {
		expect(
			ask("how much did I spend this month?", [
				{ from: "2026-10-29", to: "2026-11-10", groupBy: "category" },
			]).length,
		).toBeGreaterThan(0);
	});

	it("uses calendar months for 'this cycle' when there is no cycle", () => {
		expect(
			ask(
				"how much did I spend this cycle?",
				[{ from: "2026-11-01", to: "2026-11-10", groupBy: "category" }],
				false,
			),
		).toEqual([]);
	});
});

describe("periodLine", () => {
	it("tells the model the cycle's dates and that 'this month' is the calendar month", () => {
		const line = periodLine({
			current: { from: "2026-10-29", to: "2026-11-28" },
			previous: { from: "2026-09-29", to: "2026-10-28" },
		});
		expect(line).toContain("this cycle is 2026-10-29 to 2026-11-28");
		expect(line).toContain("last cycle was 2026-09-29 to 2026-10-28");
		expect(line).toContain('"This month" and month names are calendar months');
	});

	it("says 'last cycle' means last month before the first cycle", () => {
		expect(
			periodLine({
				current: { from: "2026-10-29", to: "2026-11-28" },
				previous: null,
			}),
		).toContain("'last cycle' means last month");
	});

	it("says there's no cycle for calendar users", () => {
		expect(periodLine(null)).toContain("they have no cycle");
	});
});
