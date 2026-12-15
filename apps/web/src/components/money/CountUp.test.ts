import { describe, expect, it } from "vitest";
import { splitMoney } from "./CountUp";

describe("splitMoney", () => {
	it("splits a sign that comes first", () => {
		expect(splitMoney("RM 19.18")).toEqual(["RM ", "19.18", ""]);
		expect(splitMoney("$1,234.50")).toEqual(["$", "1,234.50", ""]);
	});

	it("splits a sign that comes after", () => {
		expect(splitMoney("19,18 €")).toEqual(["", "19,18", " €"]);
	});

	it("keeps a leading minus with the sign", () => {
		expect(splitMoney("-RM 5.00")).toEqual(["-RM ", "5.00", ""]);
	});

	it("leaves text with no digits whole", () => {
		expect(splitMoney("—")).toEqual(["", "—", ""]);
	});
});
