import type { Category } from "@spendid/shared";
import { describe, expect, it } from "vitest";
import { pickCategory, resolveRange } from "./filters";

const ctx = { timeZone: "Asia/Kuala_Lumpur", today: "2026-10-21" };

describe("resolveRange with lastDays", () => {
	it("is N days up to and including today", () => {
		expect(resolveRange({ lastDays: 3 }, ctx)).toEqual({
			ok: { from: "2026-10-19", to: "2026-10-21" },
		});
		expect(resolveRange({ lastDays: 1 }, ctx)).toEqual({
			ok: { from: "2026-10-21", to: "2026-10-21" },
		});
	});

	it("crosses months correctly", () => {
		expect(
			resolveRange({ lastDays: 5 }, { ...ctx, today: "2026-03-02" }),
		).toEqual({ ok: { from: "2026-02-26", to: "2026-03-02" } });
	});
});

const cat = (slug: string, name: string, own = false): Category => ({
	id: `id-${slug}`,
	slug,
	name,
	icon: "circle",
	tint: "slate",
	kind: "want",
	own,
});

describe("pickCategory", () => {
	const cats = [
		cat("groceries", "Groceries"),
		cat("food", "Eating out"),
		cat("other", "Other"),
		cat("own-1", "Cat food", true),
	];

	it("finds one of the person's own categories by its name", () => {
		expect(pickCategory("cat food", cats)?.id).toBe("id-own-1");
	});

	it("falls back to the nearest built-in slug", () => {
		expect(pickCategory("grocer", cats)?.id).toBe("id-groceries");
	});

	it("never turns a loose word into an own category", () => {
		expect(pickCategory("cat", cats)?.own).not.toBe(true);
	});
});
