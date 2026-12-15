import type { TransferPeriod } from "@spendid/shared";
import { describe, expect, it } from "vitest";
import { comparePeriods } from "./transfer-history";

const period = (start: string, list: [string, number][]): TransferPeriod => ({
	kind: "cycle",
	start,
	end: start,
	transfers: list.map(([name, amountMinor], i) => ({
		id: `${start}-${i}`,
		name,
		amountMinor,
	})),
	totalMinor: list.reduce((s, [, a]) => s + a, 0),
});

describe("comparePeriods", () => {
	const before = period("2026-09-25", [
		["Emergency fund", 50_000],
		["Mum", 30_000],
		["Gym", 10_000],
	]);
	const now = period("2026-10-25", [
		["Emergency fund", 60_000],
		["mum", 30_000],
		["ASB", 20_000],
	]);

	it("gives each transfer its share and its change from the period before", () => {
		const c = comparePeriods(now, before);
		expect(c.rows).toEqual([
			{
				id: "2026-10-25-0",
				name: "Emergency fund",
				amountMinor: 60_000,
				share: 60_000 / 110_000,
				change: { kind: "changed", byMinor: 10_000 },
			},
			{
				id: "2026-10-25-1",
				name: "mum",
				amountMinor: 30_000,
				share: 30_000 / 110_000,
				change: { kind: "same" },
			},
			{
				id: "2026-10-25-2",
				name: "ASB",
				amountMinor: 20_000,
				share: 20_000 / 110_000,
				change: { kind: "new" },
			},
		]);
	});

	it("lists what stopped since the period before, and the total's change", () => {
		const c = comparePeriods(now, before);
		expect(c.stopped).toEqual(["Gym"]);
		expect(c.totalChangeMinor).toBe(20_000);
	});

	it("has nothing to compare for the oldest period", () => {
		const c = comparePeriods(now, undefined);
		expect(c.totalChangeMinor).toBeNull();
		expect(c.stopped).toEqual([]);
		expect(c.rows.every((r) => r.change === null)).toBe(true);
	});

	it("handles a period with no transfers", () => {
		const c = comparePeriods(period("2026-11-25", []), now);
		expect(c.rows).toEqual([]);
		expect(c.totalChangeMinor).toBe(-110_000);
	});
});
