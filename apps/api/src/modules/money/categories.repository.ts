import { randomUUID } from "node:crypto";
import { category, type Db, subscription, transaction } from "@spendid/db";
import {
	type Category,
	type CategoryInput,
	FALLBACK_CATEGORY_SLUG,
	MAX_OWN_CATEGORIES,
} from "@spendid/shared";
import { and, asc, count, eq, isNull, max, ne, or, sql } from "drizzle-orm";
import { AppError, notFound } from "../../http/app-error";

export interface CategoryRepository {
	listFor(userId: string): Promise<Category[]>;
	isVisibleTo(userId: string, categoryId: string): Promise<boolean>;
	create(userId: string, input: CategoryInput): Promise<Category>;
	update(userId: string, id: string, input: CategoryInput): Promise<Category>;
	/** Deletes one of the person's own categories; its expenses and bills move to Other. */
	remove(userId: string, id: string): Promise<void>;
}

const visibleTo = (userId: string) =>
	or(isNull(category.userId), eq(category.userId, userId));

const columns = {
	id: category.id,
	slug: category.slug,
	name: category.name,
	icon: category.icon,
	tint: category.tint,
	kind: category.kind,
	own: sql<boolean>`${category.userId} is not null`,
};

/** Own categories sort after the defaults ("Other" is 100 + its index), in the order made. */
const OWN_SORT = 1_000;

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function createCategoryRepository(db: Db): CategoryRepository {
	/** A name already in the person's list (defaults included), ignoring case. */
	async function assertNameFree(
		tx: Tx,
		userId: string,
		name: string,
		exceptId?: string,
	): Promise<void> {
		const [clash] = await tx
			.select({ id: category.id })
			.from(category)
			.where(
				and(
					visibleTo(userId),
					sql`lower(${category.name}) = lower(${name})`,
					exceptId ? ne(category.id, exceptId) : undefined,
				),
			)
			.limit(1);
		if (clash)
			throw new AppError(409, `You already have a category called ${name}.`);
	}

	/** Serialises one person's category changes, so two quick saves can't both pass the checks. */
	async function lockPerson(tx: Tx, userId: string): Promise<void> {
		await tx.execute(
			sql`select pg_advisory_xact_lock(hashtext(${`category:${userId}`}))`,
		);
	}

	return {
		async listFor(userId) {
			return db
				.select(columns)
				.from(category)
				.where(visibleTo(userId))
				.orderBy(asc(category.sort), asc(category.name));
		},

		async isVisibleTo(userId, categoryId) {
			const [row] = await db
				.select({ id: category.id })
				.from(category)
				.where(and(eq(category.id, categoryId), visibleTo(userId)))
				.limit(1);
			return Boolean(row);
		},

		async create(userId, input) {
			return db.transaction(async (tx) => {
				await lockPerson(tx, userId);
				const [{ n, last } = { n: 0, last: null }] = await tx
					.select({ n: count(), last: max(category.sort) })
					.from(category)
					.where(eq(category.userId, userId));
				if (n >= MAX_OWN_CATEGORIES)
					throw new AppError(
						409,
						`You can add up to ${MAX_OWN_CATEGORIES} categories of your own.`,
					);
				await assertNameFree(tx, userId, input.name);
				const [made] = await tx
					.insert(category)
					.values({
						userId,
						slug: `own-${randomUUID()}`,
						name: input.name,
						icon: input.icon,
						tint: input.tint,
						kind: input.kind,
						// After the newest, even when an older one was deleted: in the order made.
						sort: last === null ? OWN_SORT : last + 1,
					})
					.returning(columns);
				if (!made) throw new Error("category insert returned nothing");
				return made;
			});
		},

		async update(userId, id, input) {
			return db.transaction(async (tx) => {
				await lockPerson(tx, userId);
				const [own] = await tx
					.select({ id: category.id })
					.from(category)
					.where(and(eq(category.id, id), eq(category.userId, userId)))
					.limit(1);
				if (!own) throw notFound("Category");
				await assertNameFree(tx, userId, input.name, id);
				const [changed] = await tx
					.update(category)
					.set({
						name: input.name,
						icon: input.icon,
						tint: input.tint,
						kind: input.kind,
					})
					.where(and(eq(category.id, id), eq(category.userId, userId)))
					.returning(columns);
				if (!changed) throw notFound("Category");
				return changed;
			});
		},

		async remove(userId, id) {
			await db.transaction(async (tx) => {
				await lockPerson(tx, userId);
				const [own] = await tx
					.select({ id: category.id })
					.from(category)
					.where(and(eq(category.id, id), eq(category.userId, userId)))
					.limit(1);
				if (!own) throw notFound("Category");
				const [fallback] = await tx
					.select({ id: category.id })
					.from(category)
					.where(
						and(
							isNull(category.userId),
							eq(category.slug, FALLBACK_CATEGORY_SLUG),
						),
					)
					.limit(1);
				if (!fallback) throw new Error("the Other category is missing");
				// Expenses and bills keep existing; budgets and shop memory go with the category.
				// Every row is moved, not only the owner's: a split can copy a category to someone else.
				await tx
					.update(transaction)
					.set({ categoryId: fallback.id })
					.where(eq(transaction.categoryId, id));
				await tx
					.update(subscription)
					.set({ categoryId: fallback.id })
					.where(eq(subscription.categoryId, id));
				await tx.delete(category).where(eq(category.id, id));
			});
		},
	};
}
