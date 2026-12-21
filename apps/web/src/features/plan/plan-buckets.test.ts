import type { Summary } from "@spendid/shared";
import { describe, expect, it } from "vitest";
import {
	type Bucket,
	periodElapsed,
	planBuckets,
	planVerdict,
} from "./plan-buckets";

const period = (days: number, daysLeft: number) => ({
	period: {
		kind: "cycle" as const,
		start: "2026-11-25",
		end: "2026-12-24",
		days,
	},
	daysLeft,
});

const pyf = {
	...period(30, 10),
	method: "pay_yourself_first",
	incomeMinor: 500_000,
	reservedMinor: 120_000,
	monthSpentMinor: 200_000,
	bills: { minor: 30_000, items: [] },
	transfers: [
		{ name: "Emergency fund", amountMinor: 100_000 },
		{ name: "ASB", amountMinor: 20_000 },
	],
	byCategory: [],
} as unknown as Summary;

const bucket = (over: Partial<Bucket>): Bucket => ({
	key: "b",
	label: "Food",
	plannedMinor: 1000,
	usedMinor: 0,
	color: "red",
	...over,
});

describe("periodElapsed", () => {
	it("counts days from the period's own start, so a pay cycle is right", () => {
		expect(periodElapsed(period(30, 10))).toEqual({
			dayN: 21,
			days: 30,
			elapsed: 0.7,
		});
	});

	it("stays inside the period at its edges", () => {
		expect(periodElapsed(period(31, 31)).dayN).toBe(1);
		expect(periodElapsed(period(31, 0)).dayN).toBe(31);
	});
});

describe("planBuckets (pay yourself first)", () => {
	it("shows what's left after transfers and bills still due, then the transfers as one locked line", () => {
		const lines = planBuckets(pyf, new Map());
		expect(
			lines.map((b) => [b.key, b.plannedMinor, b.usedMinor, b.locked ?? false]),
		).toEqual([
			["spend", 350_000, 200_000, false],
			["transfers", 120_000, 120_000, true],
		]);
	});

	it("has no transfers line without transfers", () => {
		const lines = planBuckets(
			{ ...pyf, transfers: [], reservedMinor: 0 },
			new Map(),
		);
		expect(lines.map((b) => b.key)).toEqual(["spend"]);
	});
});

describe("planBuckets (50/30/20 and no plan)", () => {
	it("splits the income into needs, wants and savings", () => {
		const lines = planBuckets(
			{ ...pyf, method: "fifty_thirty_twenty" } as Summary,
			new Map(),
		);
		expect(lines.map((b) => [b.key, b.plannedMinor])).toEqual([
			["need", 250_000],
			["want", 150_000],
			["save", 100_000],
		]);
	});

	it("has no lines without a plan", () => {
		expect(planBuckets({ ...pyf, method: null } as Summary, new Map())).toEqual(
			[],
		);
	});
});

describe("planVerdict", () => {
	it("names the line furthest over first", () => {
		const v = planVerdict(
			[
				bucket({ key: "a", usedMinor: 1200 }),
				bucket({ key: "b", usedMinor: 1500 }),
				bucket({ key: "c", usedMinor: 5000, locked: true }),
			],
			period(30, 15),
		);
		expect(v).toMatchObject({ tone: "over", byMinor: 500 });
		expect(v.tone === "over" && v.bucket.key).toBe("b");
	});

	it("warns when a line runs well ahead of the period", () => {
		const v = planVerdict([bucket({ usedMinor: 800 })], period(30, 20));
		expect(v).toMatchObject({ tone: "ahead", usedPct: 80, gonePct: 37 });
	});

	it("is fine when everything is on pace", () => {
		expect(planVerdict([bucket({ usedMinor: 300 })], period(30, 20))).toEqual({
			tone: "ok",
			dayN: 11,
			days: 30,
		});
	});
});
