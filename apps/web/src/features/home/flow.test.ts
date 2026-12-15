import { describe, expect, it } from "vitest";
import { periodPace } from "./flow";

describe("periodPace", () => {
	const base = {
		incomeMinor: 3000_00,
		reservedMinor: 0,
		period: { days: 30 },
		bills: { minor: 0 },
	};

	it("has nothing to say without an income", () => {
		expect(
			periodPace({ ...base, incomeMinor: null, dailyMinor: [] }),
		).toBeNull();
	});

	it("splits the money left after the set-aside evenly across the days", () => {
		const p = periodPace({
			...base,
			reservedMinor: 600_00,
			dailyMinor: [10_00],
		});
		expect(p?.budgetMinor).toBe(2400_00);
		expect(p?.evenDayMinor).toBe(80_00);
	});

	it("leaves bills still due out of the even day, as safe-to-spend does", () => {
		const p = periodPace({
			...base,
			reservedMinor: 600_00,
			bills: { minor: 300_00 },
			dailyMinor: [10_00],
		});
		expect(p?.evenDayMinor).toBe(70_00);
	});

	it("never makes the even day negative when bills outweigh the money", () => {
		const p = periodPace({
			...base,
			bills: { minor: 5000_00 },
			dailyMinor: [],
		});
		expect(p?.evenDayMinor).toBe(0);
	});

	it("sees the money running out when spending outruns the budget", () => {
		const p = periodPace({ ...base, dailyMinor: [200_00, 200_00] });
		expect(p?.pace.runsOutOn).not.toBeNull();
	});

	it("stays on track at an even pace", () => {
		const p = periodPace({ ...base, dailyMinor: [90_00, 90_00] });
		expect(p?.pace.runsOutOn).toBeNull();
	});
});
