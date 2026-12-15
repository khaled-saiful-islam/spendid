import { describe, expect, it } from "vitest";
import { groupBills } from "./bills-due";

const bill = (
	merchant: string,
	day: string,
	amountMinor: number,
	late = false,
) => ({
	merchant,
	day,
	amountMinor,
	late,
});

describe("groupBills", () => {
	it("folds repeat payments to one shop into a single row", () => {
		const rows = groupBills([
			bill("Gym", "2026-12-15", 3500, true),
			bill("Gym", "2026-12-15", 3500, true),
			bill("Gym", "2026-12-22", 3500),
		]);
		expect(rows).toEqual([
			{
				merchant: "Gym",
				totalMinor: 10_500,
				count: 3,
				late: 2,
				nextDay: "2026-12-22",
			},
		]);
	});

	it("puts shops with late payments first, then the soonest due", () => {
		const rows = groupBills([
			bill("Netflix", "2026-12-20", 5490),
			bill("Unifi", "2026-12-18", 12900),
			bill("Spotify", "2026-12-15", 1690, true),
		]);
		expect(rows.map((r) => r.merchant)).toEqual([
			"Spotify",
			"Unifi",
			"Netflix",
		]);
	});

	it("keeps the first late day when every payment is late", () => {
		const [row] = groupBills([bill("TNB", "2026-12-15", 18000, true)]);
		expect(row?.nextDay).toBe("2026-12-15");
		expect(row?.late).toBe(1);
	});

	it("is empty with nothing due", () => {
		expect(groupBills([])).toEqual([]);
	});
});
