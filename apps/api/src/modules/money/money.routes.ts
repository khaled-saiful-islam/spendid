import type { MerchantMemory } from "@spendid/server";
import {
	BudgetInputSchema,
	CategoryInputSchema,
	GoalDepositSchema,
	type GoalInput,
	type TransactionInput,
	type TransactionPatch,
	TransfersInputSchema,
} from "@spendid/shared";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { requireMember, type SessionLookup } from "../../auth/guards";
import { badRequest } from "../../http/app-error";
import type { CategoryRepository } from "./categories.repository";
import type { PlanRepository } from "./plan.repository";
import type { PlanSetupService } from "./plan-setup.service";
import type { SummaryService } from "./summary.service";
import type { TransactionRepository } from "./transactions.repository";
import type { TransactionService } from "./transactions.service";

export interface MoneyDeps {
	session: SessionLookup;
	categories: CategoryRepository;
	transactions: TransactionRepository;
	transactionService: TransactionService;
	summary: SummaryService;
	plan: PlanRepository;
	/** The "Your plan" sheet (period, cycle, salary, style). */
	planSetup?: PlanSetupService;
	merchants?: MerchantMemory;
	/** After money goes into a goal (goal-reached email). Never awaited. */
	onDeposit?: (userId: string, goalId: string) => Promise<unknown>;
}

const IdParams = z.object({ id: z.uuid("Unknown item") });
const ListQuery = z.object({
	limit: z.coerce.number().int().min(1).max(100).default(30),
	cursor: z.string().max(200).optional(),
	categoryId: z.uuid().optional(),
	q: z.string().trim().max(80).optional(),
	day: z.iso.date().optional(),
});

const MerchantQuery = z.object({ q: z.string().trim().min(1).max(60) });

const uid = (req: FastifyRequest): string => req.user?.id ?? "";

export async function moneyRoutes(
	app: FastifyInstance,
	deps: MoneyDeps,
): Promise<void> {
	app.addHook("preHandler", requireMember(deps.session));

	app.get("/categories", async (req) => ({
		success: true,
		data: await deps.categories.listFor(uid(req)),
	}));
	/** People add their own categories on top of the shared defaults. */
	app.post("/categories", async (req, reply) => {
		const input = CategoryInputSchema.parse(req.body);
		reply.code(201);
		return {
			success: true,
			data: await deps.categories.create(uid(req), input),
		};
	});
	app.put("/categories/:id", async (req) => {
		const { id } = IdParams.parse(req.params);
		const input = CategoryInputSchema.parse(req.body);
		return {
			success: true,
			data: await deps.categories.update(uid(req), id, input),
		};
	});
	app.delete("/categories/:id", async (req) => {
		const { id } = IdParams.parse(req.params);
		await deps.categories.remove(uid(req), id);
		return { success: true, data: null };
	});
	/** Shops this person has used that match what they're typing, with the category they use. */
	app.get("/merchants", async (req) => {
		const { q } = MerchantQuery.parse(req.query);
		const found = deps.merchants
			? await deps.merchants.suggest(uid(req), q)
			: [];
		return {
			success: true,
			data: found.map((m) => ({ name: m.name, categoryId: m.categoryId })),
		};
	});

	app.get("/summary", async (req) => ({
		success: true,
		data: await deps.summary.forUser(uid(req)),
	}));

	app.get("/transactions", async (req) => {
		const q = ListQuery.parse(req.query);
		const page = await deps.transactions.list(uid(req), {
			limit: q.limit,
			cursor: q.cursor,
			categoryId: q.categoryId,
			search: q.q || undefined,
			day: q.day,
		});
		return { success: true, data: page };
	});

	app.post("/transactions", async (req, reply) => {
		const created = await deps.transactionService.create(
			uid(req),
			req.body as TransactionInput,
		);
		return reply.code(201).send({ success: true, data: created });
	});

	app.patch("/transactions/:id", async (req) => {
		const { id } = IdParams.parse(req.params);
		return {
			success: true,
			data: await deps.transactionService.update(
				uid(req),
				id,
				req.body as TransactionPatch,
			),
		};
	});

	app.delete("/transactions/:id", async (req) => {
		const { id } = IdParams.parse(req.params);
		return {
			success: true,
			data: await deps.transactionService.remove(uid(req), id),
		};
	});

	app.post("/transactions/:id/restore", async (req) => {
		const { id } = IdParams.parse(req.params);
		return {
			success: true,
			data: await deps.transactionService.restore(uid(req), id),
		};
	});

	app.get("/budgets", async (req) => ({
		success: true,
		data: await deps.plan.budgets(uid(req)),
	}));

	app.put("/budgets", async (req) => {
		const input = BudgetInputSchema.parse(req.body);
		if (!(await deps.categories.isVisibleTo(uid(req), input.categoryId)))
			throw badRequest("Pick one of your categories.");
		await deps.plan.setBudget(uid(req), input);
		return { success: true, data: await deps.plan.budgets(uid(req)) };
	});

	app.get("/transfers", async (req) => ({
		success: true,
		data: await deps.plan.transfers(uid(req)),
	}));

	app.get("/transfers/history", async (req) => ({
		success: true,
		data: await deps.plan.transferHistory(uid(req)),
	}));

	app.put("/transfers", async (req) => {
		await deps.plan.setTransfers(
			uid(req),
			TransfersInputSchema.parse(req.body),
		);
		return { success: true, data: await deps.plan.transfers(uid(req)) };
	});

	if (deps.planSetup) {
		const setup = deps.planSetup;
		app.get("/plan/setup", async (req) => ({
			success: true,
			data: await setup.get(uid(req)),
		}));
		app.put("/plan/setup", async (req) => ({
			success: true,
			data: await setup.save(uid(req), req.body),
		}));
		app.post("/plan/setup/preview", async (req) => ({
			success: true,
			data: await setup.preview(uid(req), req.body),
		}));
		app.post("/plan/cycle/confirm", async (req) => ({
			success: true,
			data: await setup.confirm(uid(req)),
		}));
	}

	app.get("/goals", async (req) => ({
		success: true,
		data: await deps.plan.goals(uid(req)),
	}));

	app.post("/goals", async (req, reply) => {
		const created = await deps.plan.createGoal(uid(req), req.body as GoalInput);
		return reply.code(201).send({ success: true, data: created });
	});

	app.put("/goals/:id", async (req) => {
		const { id } = IdParams.parse(req.params);
		return {
			success: true,
			data: await deps.plan.updateGoal(uid(req), id, req.body as GoalInput),
		};
	});

	app.post("/goals/:id/deposit", async (req) => {
		const { id } = IdParams.parse(req.params);
		const { amountMinor } = GoalDepositSchema.parse(req.body);
		const saved = await deps.plan.deposit(uid(req), id, amountMinor);
		deps.onDeposit?.(uid(req), id).catch(() => undefined);
		return { success: true, data: saved };
	});

	app.delete("/goals/:id", async (req) => {
		const { id } = IdParams.parse(req.params);
		await deps.plan.archiveGoal(uid(req), id);
		return { success: true, data: null };
	});
}
