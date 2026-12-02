import {
	createDb,
	monthlyTransfer,
	payCycle,
	profile,
	transferList,
} from "@spendid/db";
import {
	addDays,
	type Summary,
	type Transfer,
	type TransferPeriod,
} from "@spendid/shared";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPerson, testDbUrl } from "../../../test/db";
import { buildApp } from "../../app";
import type { SessionLookup } from "../../auth/guards";
import { seedCategories } from "../../scripts/categories";
import { createCategoryRepository } from "./categories.repository";
import { createFxRepository } from "./fx.repository";
import { createPlanRepository } from "./plan.repository";
import { createSummaryService } from "./summary.service";
import { createTransactionRepository } from "./transactions.repository";
import { createTransactionService } from "./transactions.service";

const url = testDbUrl();

describe.skipIf(!url)("transfers per period (real database)", () => {
	const database = createDb(url ?? "postgres://unused", 4);
	const db = database.db;
	let app: FastifyInstance;
	const today = new Date().toLocaleDateString("en-CA", {
		timeZone: "Asia/Kuala_Lumpur",
	});
	const day = (n: number) => addDays(today, n);
	const monthStart = `${today.slice(0, 8)}01`;

	const session: SessionLookup = async (headers) => {
		const id = headers.get("x-test-user");
		return id
			? {
					id,
					name: "T",
					email: "t@test.local",
					emailVerified: true,
					role: "user",
				}
			: null;
	};
	const call = async <T>(
		userId: string,
		method: "GET" | "PUT",
		path: string,
		payload?: object,
	) => {
		const res = await app.inject({
			method,
			url: `/api${path}`,
			headers: { "x-test-user": userId },
			payload,
		});
		return {
			status: res.statusCode,
			body: res.json() as { success: boolean; data: T; error?: string },
		};
	};
	const current = async (who: string) =>
		(await call<Transfer[]>(who, "GET", "/transfers")).body.data.map((t) => [
			t.name,
			t.amountMinor,
		]);
	const history = async (who: string) =>
		(await call<TransferPeriod[]>(who, "GET", "/transfers/history")).body.data;
	const names = (p: TransferPeriod) => p.transfers.map((t) => t.name);

	/** A list saved in an earlier period, written straight to the database. */
	async function savedEarlier(
		userId: string,
		startsOn: string,
		items: { name: string; amountMinor: number }[],
	) {
		const [list] = await db
			.insert(transferList)
			.values({ userId, startsOn })
			.returning();
		if (!list) throw new Error("list insert returned nothing");
		if (items.length > 0)
			await db.insert(monthlyTransfer).values(
				items.map((t, position) => ({
					userId,
					listId: list.id,
					...t,
					position,
				})),
			);
	}

	/** Someone on pay yourself first with a cycle covering today and the one before it. */
	async function onCycle(): Promise<string> {
		const id = await createPerson(db, { incomeMinor: 500_000 });
		await db
			.update(profile)
			.set({ period: "cycle", budgetMethod: "pay_yourself_first" })
			.where(eq(profile.userId, id));
		await db.insert(payCycle).values([
			{ userId: id, startsOn: day(-35), endsOn: day(-6), incomeMinor: 500_000 },
			{ userId: id, startsOn: day(-5), endsOn: day(24), incomeMinor: 500_000 },
		]);
		return id;
	}

	beforeAll(async () => {
		await seedCategories(db);
		const categories = createCategoryRepository(db);
		const transactions = createTransactionRepository(db);
		app = await buildApp({
			checks: { database: database.ping, redis: async () => true },
			money: {
				session,
				categories,
				transactions,
				transactionService: createTransactionService({
					db,
					transactions,
					categories,
					fx: createFxRepository(db),
				}),
				summary: createSummaryService(db),
				plan: createPlanRepository(db),
			},
		});
	});
	afterAll(async () => {
		await app?.close();
		await database.close();
	});

	it("starts a new cycle as a copy of the last one's list", async () => {
		const ali = await onCycle();
		await savedEarlier(ali, day(-35), [
			{ name: "Savings", amountMinor: 100_000 },
			{ name: "Mum", amountMinor: 50_000 },
		]);
		expect(await current(ali)).toEqual([
			["Savings", 100_000],
			["Mum", 50_000],
		]);
		const s = (await call<Summary>(ali, "GET", "/summary")).body.data;
		expect(s.reservedMinor).toBe(150_000);
	});

	it("changes only this cycle when saving; the last cycle keeps its list", async () => {
		const ali = await onCycle();
		await savedEarlier(ali, day(-35), [
			{ name: "Savings", amountMinor: 100_000 },
			{ name: "Mum", amountMinor: 50_000 },
		]);
		const saved = await call<Transfer[]>(ali, "PUT", "/transfers", [
			{ name: "Savings", amountMinor: 100_000 },
			{ name: "ASB", amountMinor: 20_000 },
		]);
		expect(saved.status).toBe(200);
		expect(saved.body.data.map((t) => t.name)).toEqual(["Savings", "ASB"]);

		const past = await history(ali);
		expect(past).toHaveLength(1);
		expect(past[0]).toMatchObject({
			kind: "cycle",
			start: day(-35),
			end: day(-6),
			totalMinor: 150_000,
		});
		expect(past[0] && names(past[0])).toEqual(["Savings", "Mum"]);

		const s = (await call<Summary>(ali, "GET", "/summary")).body.data;
		expect(s.reservedMinor).toBe(120_000);
	});

	it("keeps one list per cycle however often it is saved", async () => {
		const ali = await onCycle();
		await call(ali, "PUT", "/transfers", [{ name: "A", amountMinor: 1_000 }]);
		await call(ali, "PUT", "/transfers", [{ name: "B", amountMinor: 2_000 }]);
		expect(await current(ali)).toEqual([["B", 2_000]]);
		const lists = await db
			.select()
			.from(transferList)
			.where(eq(transferList.userId, ali));
		expect(lists.map((l) => l.startsOn)).toEqual([day(-5)]);
	});

	it("lets someone remove every transfer this cycle without bringing back the last list", async () => {
		const ali = await onCycle();
		await savedEarlier(ali, day(-35), [{ name: "Mum", amountMinor: 50_000 }]);
		expect((await call(ali, "PUT", "/transfers", [])).status).toBe(200);
		expect(await current(ali)).toEqual([]);
		const s = (await call<Summary>(ali, "GET", "/summary")).body.data;
		expect(s.reservedMinor).toBe(0);
		expect((await history(ali)).map(names)).toEqual([["Mum"]]);
	});

	it("replaces a list that started partway through this cycle", async () => {
		// Like data from before lists had periods: saved on a day inside the cycle.
		const ali = await onCycle();
		await savedEarlier(ali, day(-2), [{ name: "Old", amountMinor: 9_000 }]);
		expect(await current(ali)).toEqual([["Old", 9_000]]);
		await call(ali, "PUT", "/transfers", [{ name: "New", amountMinor: 1_000 }]);
		expect(await current(ali)).toEqual([["New", 1_000]]);
		expect(await history(ali)).toEqual([]);
	});

	it("shows nothing for cycles before the first list was saved", async () => {
		const ali = await onCycle();
		await call(ali, "PUT", "/transfers", [{ name: "Mum", amountMinor: 1_000 }]);
		expect(await history(ali)).toEqual([]);
	});

	it("keeps a list per calendar month for people on months", async () => {
		const mei = await createPerson(db, { incomeMinor: 400_000 });
		await db
			.update(profile)
			.set({ budgetMethod: "pay_yourself_first" })
			.where(eq(profile.userId, mei));
		const lastMonthStart = `${addDays(monthStart, -1).slice(0, 8)}01`;
		await savedEarlier(mei, lastMonthStart, [
			{ name: "Tabung Haji", amountMinor: 40_000 },
		]);
		expect(await current(mei)).toEqual([["Tabung Haji", 40_000]]);
		await call(mei, "PUT", "/transfers", [
			{ name: "ASB", amountMinor: 10_000 },
		]);

		const past = await history(mei);
		expect(past).toHaveLength(1);
		expect(past[0]).toMatchObject({
			kind: "month",
			start: lastMonthStart,
			end: addDays(monthStart, -1),
			totalMinor: 40_000,
		});
		expect(await current(mei)).toEqual([["ASB", 10_000]]);
	});

	it("never shows one person's lists to another", async () => {
		const ali = await onCycle();
		const sam = await onCycle();
		await savedEarlier(ali, day(-35), [{ name: "Mum", amountMinor: 1_000 }]);
		await call(ali, "PUT", "/transfers", [{ name: "ASB", amountMinor: 2_000 }]);
		expect(await current(sam)).toEqual([]);
		expect(await history(sam)).toEqual([]);
	});
});
