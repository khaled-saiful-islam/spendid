import { describe, expect, it } from "vitest";
import { listForPeriod, monthsBefore } from "./transfers";

describe("listForPeriod", () => {
	const lists = [
		{ id: "oct", startsOn: "2026-10-25" },
		{ id: "nov", startsOn: "2026-11-25" },
	];

	it("uses the latest list that starts on or before the period's last day", () => {
		expect(listForPeriod(lists, "2026-11-24")?.id).toBe("oct");
		expect(listForPeriod(lists, "2026-12-24")?.id).toBe("nov");
		expect(listForPeriod(lists, "2026-11-25")?.id).toBe("nov");
	});

	it("carries the last list into later periods that have none of their own", () => {
		expect(listForPeriod(lists, "2027-03-31")?.id).toBe("nov");
	});

	it("has no list before the first one was saved", () => {
		expect(listForPeriod(lists, "2026-10-24")).toBeNull();
		expect(listForPeriod([], "2026-12-24")).toBeNull();
	});

	it("does not depend on the order lists come in", () => {
		expect(listForPeriod([...lists].reverse(), "2026-12-24")?.id).toBe("nov");
	});
});

describe("monthsBefore", () => {
	it("lists earlier calendar months, newest first", () => {
		expect(monthsBefore("2026-03-01", 3)).toEqual([
			{ start: "2026-02-01", end: "2026-02-28" },
			{ start: "2026-01-01", end: "2026-01-31" },
			{ start: "2025-12-01", end: "2025-12-31" },
		]);
	});

	it("handles leap years", () => {
		expect(monthsBefore("2028-03-01", 1)).toEqual([
			{ start: "2028-02-01", end: "2028-02-29" },
		]);
	});

	it("returns nothing for a count of zero", () => {
		expect(monthsBefore("2026-03-01", 0)).toEqual([]);
	});
});
