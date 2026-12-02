import {
	type Db,
	monthlyTransfer,
	payCycle,
	profile,
	transferList,
} from "@spendid/db";
import {
	type DayRange,
	listForPeriod,
	monthsBefore,
	TRANSFER_HISTORY_PERIODS,
	type Transfer,
	type TransferInput,
	type TransferPeriod,
	TransfersInputSchema,
} from "@spendid/shared";
import { and, asc, desc, eq, gte, inArray, lt, lte } from "drizzle-orm";
import { type PeriodBounds, periodBounds } from "./period";

interface ListHead {
	id: string;
	startsOn: string;
}

async function listHeads(db: Db, userId: string): Promise<ListHead[]> {
	return db
		.select({ id: transferList.id, startsOn: transferList.startsOn })
		.from(transferList)
		.where(eq(transferList.userId, userId))
		.orderBy(asc(transferList.startsOn));
}

/** Items of the given lists, in the order the person listed them. */
async function itemsOf(
	db: Db,
	listIds: string[],
): Promise<Map<string, Transfer[]>> {
	const byList = new Map<string, Transfer[]>();
	if (listIds.length === 0) return byList;
	const rows = await db
		.select({
			listId: monthlyTransfer.listId,
			id: monthlyTransfer.id,
			name: monthlyTransfer.name,
			amountMinor: monthlyTransfer.amountMinor,
		})
		.from(monthlyTransfer)
		.where(inArray(monthlyTransfer.listId, listIds))
		.orderBy(asc(monthlyTransfer.position), asc(monthlyTransfer.createdAt));
	for (const { listId, ...t } of rows)
		byList.set(listId, [...(byList.get(listId) ?? []), t]);
	return byList;
}

/** The transfers a period uses (its own list, or the last one carried forward). */
export async function transfersFor(
	db: Db,
	userId: string,
	periodEnd: string,
): Promise<Transfer[]> {
	const list = listForPeriod(await listHeads(db, userId), periodEnd);
	if (!list) return [];
	return (await itemsOf(db, [list.id])).get(list.id) ?? [];
}

/** Earlier periods of the same kind as the current one, newest first. */
async function earlierPeriods(
	db: Db,
	userId: string,
	bounds: PeriodBounds,
	since: string,
): Promise<DayRange[]> {
	if (bounds.kind === "month")
		return monthsBefore(bounds.start, TRANSFER_HISTORY_PERIODS).filter(
			(m) => m.end >= since,
		);
	return db
		.select({ start: payCycle.startsOn, end: payCycle.endsOn })
		.from(payCycle)
		.where(
			and(
				eq(payCycle.userId, userId),
				lt(payCycle.endsOn, bounds.start),
				gte(payCycle.endsOn, since),
			),
		)
		.orderBy(desc(payCycle.startsOn))
		.limit(TRANSFER_HISTORY_PERIODS);
}

/** Pay yourself first: one list per period. Only the current period can be changed. */
export function createTransfersRepository(db: Db) {
	return {
		async current(userId: string): Promise<Transfer[]> {
			const bounds = await periodBounds(db, userId);
			return transfersFor(db, userId, bounds.end);
		},

		/** Replaces this period's list at once, so it never shows half-saved. */
		async set(userId: string, raw: TransferInput[]): Promise<void> {
			const list = TransfersInputSchema.parse(raw);
			const bounds = await periodBounds(db, userId);
			await db.transaction(async (tx) => {
				// One save at a time per person, so two saves can't both insert this period's list.
				await tx
					.select({ id: profile.userId })
					.from(profile)
					.where(eq(profile.userId, userId))
					.for("update");
				// Any list starting inside this period is this period's list (dates can move).
				await tx
					.delete(transferList)
					.where(
						and(
							eq(transferList.userId, userId),
							gte(transferList.startsOn, bounds.start),
							lte(transferList.startsOn, bounds.end),
						),
					);
				const [head] = await tx
					.insert(transferList)
					.values({ userId, startsOn: bounds.start })
					.returning({ id: transferList.id });
				if (!head) throw new Error("transfer list insert returned nothing");
				if (list.length > 0)
					await tx.insert(monthlyTransfer).values(
						list.map((t, position) => ({
							userId,
							listId: head.id,
							...t,
							position,
						})),
					);
			});
		},

		/** Earlier periods that had a list, newest first. View only. */
		async history(userId: string): Promise<TransferPeriod[]> {
			const heads = await listHeads(db, userId);
			const first = heads[0];
			if (!first) return [];
			const bounds = await periodBounds(db, userId);
			const periods = await earlierPeriods(db, userId, bounds, first.startsOn);
			const picked = periods.flatMap((p) => {
				const list = listForPeriod(heads, p.end);
				return list ? [{ ...p, listId: list.id }] : [];
			});
			const items = await itemsOf(db, [
				...new Set(picked.map((p) => p.listId)),
			]);
			return picked.map(({ start, end, listId }) => {
				const transfers = items.get(listId) ?? [];
				return {
					kind: bounds.kind,
					start,
					end,
					transfers,
					totalMinor: transfers.reduce((sum, t) => sum + t.amountMinor, 0),
				};
			});
		},
	};
}

export type TransfersRepository = ReturnType<typeof createTransfersRepository>;
