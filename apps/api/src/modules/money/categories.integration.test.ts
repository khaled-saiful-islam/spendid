import {
	budget,
	createDb,
	fxRate,
	subscription,
	transaction,
} from "@spendid/db";
import type { Category, Transaction } from "@spendid/shared";
import { and, eq } from "drizzle-orm";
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

describe.skipIf(!url)("own categories (real database)", () => {
	const database = createDb(url ?? "postgres://unused", 4);
	const db = database.db;
	let app: FastifyInstance;
	let maya: string;
	let sam: string;

	const session: SessionLookup = async (headers) => {
		const id = headers.get("x-test-user");
		if (!id) return null;
		return {
			id,
			name: "T",
			email: "t@test.local",
			emailVerified: true,
			role: "user",
		};
	};

	const call = async <T>(
		userId: string,
		method: "GET" | "POST" | "PATCH" | "DELETE" | "PUT",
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

	const pets = {
		name: "Cat food",
		icon: "PawPrint",
		tint: "teal",
		kind: "need",
	} as const;

	const listOf = async (userId: string) =>
		(await call<Category[]>(userId, "GET", "/categories")).body.data;

	beforeAll(async () => {
		await seedCategories(db);
		const today = new Date().toISOString().slice(0, 10);
		await db
			.insert(fxRate)
			.values({ day: today, currency: "MYR", perEur: "4.5757" })
			.onConflictDoNothing();
		maya = await createPerson(db);
		sam = await createPerson(db);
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

	it("lists the shared defaults as not owned", async () => {
		const list = await listOf(maya);
		expect(list.length).toBeGreaterThan(10);
		expect(list.every((c) => c.own === false)).toBe(true);
	});

	it("adds a category only its maker sees, usable for expenses", async () => {
		const made = await call<Category>(maya, "POST", "/categories", pets);
		expect(made.status).toBe(201);
		expect(made.body.data).toMatchObject({ ...pets, own: true });

		expect((await listOf(maya)).some((c) => c.id === made.body.data.id)).toBe(
			true,
		);
		expect((await listOf(sam)).some((c) => c.id === made.body.data.id)).toBe(
			false,
		);

		const spent = await call<Transaction>(maya, "POST", "/transactions", {
			amountMinor: 2_500,
			currency: "MYR",
			categoryId: made.body.data.id,
			occurredAt: new Date().toISOString(),
		});
		expect(spent.status).toBe(201);
		const blocked = await call(sam, "POST", "/transactions", {
			amountMinor: 2_500,
			currency: "MYR",
			categoryId: made.body.data.id,
			occurredAt: new Date().toISOString(),
		});
		expect(blocked.status).toBe(400);
	});

	it("refuses a name already in the person's list, ignoring case", async () => {
		const clash = await call(maya, "POST", "/categories", {
			...pets,
			name: "groceries",
		});
		expect(clash.status).toBe(409);
		const twice = await call(maya, "POST", "/categories", {
			...pets,
			name: "CAT FOOD",
		});
		expect(twice.status).toBe(409);
		// Another person can use the same name for their own.
		const sams = await call(sam, "POST", "/categories", pets);
		expect(sams.status).toBe(201);
	});

	it("rejects icons and colours outside the set", async () => {
		const bad = await call(maya, "POST", "/categories", {
			...pets,
			name: "Odd",
			icon: "Skull",
		});
		expect(bad.status).toBe(400);
	});

	it("changes only the person's own categories", async () => {
		const made = await call<Category>(maya, "POST", "/categories", {
			...pets,
			name: "Hobbies",
		});
		const id = made.body.data.id;
		const changed = await call<Category>(maya, "PUT", `/categories/${id}`, {
			...pets,
			name: "Pottery",
			tint: "rose",
		});
		expect(changed.status).toBe(200);
		expect(changed.body.data).toMatchObject({ name: "Pottery", tint: "rose" });

		expect((await call(sam, "PUT", `/categories/${id}`, pets)).status).toBe(
			404,
		);
		const groceries = (await listOf(maya)).find((c) => c.slug === "groceries");
		expect(
			(await call(maya, "PUT", `/categories/${groceries?.id}`, pets)).status,
		).toBe(404);
	});

	it("deleting a category moves its expenses and bills to Other", async () => {
		const made = await call<Category>(maya, "POST", "/categories", {
			...pets,
			name: "Plants",
		});
		const id = made.body.data.id;
		const spent = await call<Transaction>(maya, "POST", "/transactions", {
			amountMinor: 4_000,
			currency: "MYR",
			categoryId: id,
			occurredAt: new Date().toISOString(),
		});
		await db.insert(budget).values({
			userId: maya,
			categoryId: id,
			monthlyLimitMinor: 10_000,
		});
		await db.insert(subscription).values({
			userId: maya,
			name: "Plant box",
			amountMinor: 3_000,
			currency: "MYR",
			nextDue: "2027-01-01",
			categoryId: id,
		});

		expect((await call(sam, "DELETE", `/categories/${id}`)).status).toBe(404);
		const gone = await call(maya, "DELETE", `/categories/${id}`);
		expect(gone.status).toBe(200);

		const other = (await listOf(maya)).find((c) => c.slug === "other");
		const [row] = await db
			.select({ categoryId: transaction.categoryId })
			.from(transaction)
			.where(eq(transaction.id, spent.body.data.id));
		expect(row?.categoryId).toBe(other?.id);
		const [sub] = await db
			.select({ categoryId: subscription.categoryId })
			.from(subscription)
			.where(
				and(eq(subscription.userId, maya), eq(subscription.name, "Plant box")),
			);
		expect(sub?.categoryId).toBe(other?.id);
		expect(
			await db.select().from(budget).where(eq(budget.categoryId, id)),
		).toHaveLength(0);
		expect((await listOf(maya)).some((c) => c.id === id)).toBe(false);
	});

	it("never deletes a default", async () => {
		const groceries = (await listOf(maya)).find((c) => c.slug === "groceries");
		expect(
			(await call(maya, "DELETE", `/categories/${groceries?.id}`)).status,
		).toBe(404);
	});

	it("keeps own categories in the order made, even after a delete", async () => {
		const person = await createPerson(db);
		const make = async (name: string) =>
			(await call<Category>(person, "POST", "/categories", { ...pets, name }))
				.body.data;
		const a = await make("Alpha");
		await make("Zulu");
		await call(person, "DELETE", `/categories/${a.id}`);
		await make("Bravo");
		const own = (await listOf(person)).filter((c) => c.own);
		expect(own.map((c) => c.name)).toEqual(["Zulu", "Bravo"]);
	});
});
