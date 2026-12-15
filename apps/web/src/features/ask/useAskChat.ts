import type {
	AskAction,
	ChartSpec,
	Receipt,
	StoredAskMessage,
	VoiceDraft,
} from "@spendid/shared";
import { ASK_THREAD_MAX_MESSAGES } from "@spendid/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { t } from "@/i18n";
import { askThreadsApi, streamAsk, THREADS_KEY } from "@/lib/ask-api";
import { api } from "@/lib/http";
import { receiptPhoto } from "@/lib/receipt-photo";
import { receiptsApi } from "@/lib/receipts-api";
import { uuid } from "@/lib/uuid";
import type { ActionItem, ActionStatus } from "./ActionCards";

export interface ChatMessage {
	id: string;
	role: "user" | "assistant";
	text: string;
	steps: string[];
	charts: ChartSpec[];
	drafts: VoiceDraft[] | null;
	/** Cards to confirm. Older saved chats don't have it. */
	actions?: ActionItem[];
	/** A receipt photo the person attached to this question. */
	receiptId?: string | null;
	status: "streaming" | "done" | "error";
}

const MAX_KEPT = ASK_THREAD_MAX_MESSAGES;
const HISTORY_SENT = 6;
const SAVE_DELAY_MS = 600;

interface LegacyChat {
	messages: ChatMessage[];
	/** The account chat it was open as, when this device knew it. */
	id: string | null;
}

/** The chat this device cached before chats lived only on the account (older versions kept one). */
function takeLegacyChat(key: string, currentKey: string): LegacyChat {
	try {
		const raw = localStorage.getItem(key);
		const id = localStorage.getItem(currentKey);
		localStorage.removeItem(key);
		localStorage.removeItem(currentKey);
		const parsed: unknown = raw ? JSON.parse(raw) : [];
		const messages = Array.isArray(parsed)
			? (parsed as ChatMessage[]).filter((m) => m.status !== "streaming")
			: [];
		return { messages, id };
	} catch {
		return { messages: [], id: null };
	}
}

/**
 * Moves a cached chat to the account. A chat the account already has is only topped up when
 * the cache holds more (its last answer may never have been saved). One the account no longer
 * has was deleted, so it isn't brought back.
 */
async function keepLegacyChat({ messages, id }: LegacyChat): Promise<boolean> {
	const stored = toStored(messages);
	if (stored.length === 0) return false;
	if (id === null) {
		await askThreadsApi.save(uuid(), stored);
		return true;
	}
	const saved = await askThreadsApi.get(id);
	if (saved.messages.length >= stored.length) return false;
	await askThreadsApi.save(id, stored);
	return true;
}

/** What the server keeps: finished messages only, trimmed to the stored limits. */
function toStored(messages: ChatMessage[]): StoredAskMessage[] {
	return messages
		.filter((m) => m.status !== "streaming")
		.slice(-MAX_KEPT)
		.map((m) => ({
			id: m.id,
			role: m.role,
			text: m.text.slice(0, 8000),
			steps: m.steps.slice(0, 20).map((s) => s.slice(0, 120)),
			charts: m.charts.slice(0, 4),
			drafts: m.drafts?.slice(0, 10) ?? null,
			actions: m.actions,
			receiptId: m.receiptId ?? null,
			status: m.status === "error" ? "error" : "done",
		}));
}

/**
 * What an earlier answer looked like to the model. Answers that came with cards say which tool
 * made them, so the model learns that a card needs a tool call, not just the words.
 */
const CLAIMS_A_CARD =
	/\b(i'?ve prepared|i have prepared|prepared (a|your|the)|ready to confirm|tap (the|a) card|saya (telah )?sediakan)\b/i;

/**
 * Finished turns worth sending back. An answer that claimed a card but made none (and the
 * question before it) is left out, so the model can't learn to talk instead of act.
 */
function usefulHistory(messages: ChatMessage[]): ChatMessage[] {
	const done = messages.filter((m) => m.status === "done" && m.text);
	const keep: ChatMessage[] = [];
	for (const [i, m] of done.entries()) {
		const next = done[i + 1];
		const fake = (x: ChatMessage | undefined) =>
			x?.role === "assistant" &&
			!x.drafts?.length &&
			!x.actions?.length &&
			CLAIMS_A_CARD.test(x.text);
		if (fake(m) || (m.role === "user" && fake(next))) continue;
		keep.push(m);
	}
	return keep;
}

/** Which tool made each kind of card (for the note on earlier answers). */
const TOOL_OF: Record<AskAction["kind"], string> = {
	goal: "propose_goal",
	deposit: "propose_goal_deposit",
	budget: "propose_budget",
	subscription: "propose_subscription",
	wish: "propose_wish",
	"expense-edit": "propose_expense_change",
	"expense-delete": "propose_expense_change",
	"subscription-paid": "propose_subscription_change",
	"subscription-edit": "propose_subscription_change",
	"subscription-cancel": "propose_subscription_change",
	"goal-edit": "propose_goal_change",
	"goal-archive": "propose_goal_change",
	plan: "propose_plan_change",
	"challenge-start": "propose_challenge",
	"challenge-stop": "propose_challenge",
	share: "propose_sharing",
	invite: "propose_invite",
	split: "propose_split",
	setting: "propose_setting",
	export: "propose_export",
	receipt: "propose_receipt_review",
};

/** How long to wait for an attached receipt to be read. */
const RECEIPT_WAIT_MS = 90_000;

/** Waits until the worker has read the receipt; throws with a plain message if it couldn't. */
async function readReceipt(id: string, signal: AbortSignal): Promise<void> {
	const until = Date.now() + RECEIPT_WAIT_MS;
	while (Date.now() < until) {
		if (signal.aborted) throw new DOMException("Stopped", "AbortError");
		const r = await api<Receipt>(`/api/receipts/${id}`);
		if (r.status === "ready") return;
		if (r.status === "failed")
			throw new Error(
				r.error ?? t("We couldn't read that receipt. Try a sharper photo."),
			);
		await new Promise((res) => setTimeout(res, 2_000));
	}
	throw new Error(
		t("Reading the receipt is taking long. Try again in a moment."),
	);
}

function historyText(m: ChatMessage): string {
	const kinds = [
		...(m.drafts?.length ? ["propose_expenses"] : []),
		...(m.actions ?? []).map((a) => TOOL_OF[a.action.kind]),
	];
	if (kinds.length)
		return `${m.text}\n(This answer's card came from calling ${[...new Set(kinds)].join(", ")}.)`.slice(
			0,
			4000,
		);
	return m.text.slice(0, 1500);
}

/**
 * One Ask Spendid conversation, saved to the person's account so it stays in Chats on every
 * device. Opening Ask always starts on a new chat: its home page, with suggestions.
 */
export function useAskChat(userId: string) {
	const key = `spendid-ask:${userId}`;
	const currentKey = `spendid-ask-current:${userId}`;
	const queryClient = useQueryClient();
	const [threadId, setThreadId] = useState(() => uuid());
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [saveFailed, setSaveFailed] = useState(false);
	const controller = useRef<AbortController | null>(null);
	// Only changes made here are saved: opening or deleting a chat must never re-save it.
	const dirty = useRef(false);
	// The chat as it stands, kept beside the state so it can still be saved after Ask closes
	// (an answer finishing after the person left, or New chat right after one).
	const latest = useRef<ChatMessage[]>([]);
	const thread = useRef(threadId);
	const mounted = useRef(false);
	const busy = messages.at(-1)?.status === "streaming";

	/** Changes the chat; a change made here is saved shortly after. */
	const update = useCallback((fn: (ms: ChatMessage[]) => ChatMessage[]) => {
		dirty.current = true;
		latest.current = fn(latest.current);
		setMessages(latest.current);
	}, []);

	/** Shows another chat (or a new, empty one) without saving it again. */
	const show = useCallback((id: string, ms: ChatMessage[]) => {
		dirty.current = false;
		latest.current = ms;
		thread.current = id;
		setMessages(ms);
		setThreadId(id);
	}, []);

	/** Saves what changed now, finished messages only. Safe to call after Ask has closed. */
	const flush = useCallback(() => {
		if (!dirty.current) return;
		const stored = toStored(latest.current);
		if (stored.length === 0) return;
		dirty.current = false;
		askThreadsApi
			.save(thread.current, stored)
			.then(() => {
				if (mounted.current) setSaveFailed(false);
				return queryClient.invalidateQueries({ queryKey: THREADS_KEY });
			})
			.catch(() => {
				if (mounted.current) setSaveFailed(true);
			});
	}, [queryClient]);

	// Leaving Ask saves what's there. No abort: React may mount twice in development, and
	// leaving mid-answer should simply let it finish (send saves it then). Stop cancels.
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			flush();
		};
	}, [flush]);

	// A chat cached by an older version of the app moves to the account once, so it isn't lost.
	useEffect(() => {
		keepLegacyChat(takeLegacyChat(key, currentKey))
			.then((moved) =>
				moved
					? queryClient.invalidateQueries({ queryKey: THREADS_KEY })
					: undefined,
			)
			.catch(() => {
				// Not moved: it was only ever on this device, and Ask still works.
			});
	}, [key, currentKey, queryClient]);

	// Save finished chats to the account, shortly after the last change.
	useEffect(() => {
		if (busy || messages.length === 0 || !dirty.current) return;
		const timer = setTimeout(flush, SAVE_DELAY_MS);
		return () => clearTimeout(timer);
	}, [busy, messages, flush]);

	/** Changes one message; a no-op once the chat it belonged to is gone (New chat, another chat). */
	const patch = useCallback(
		(id: string, fn: (m: ChatMessage) => ChatMessage) => {
			if (!latest.current.some((m) => m.id === id)) return;
			update((ms) => ms.map((m) => (m.id === id ? fn(m) : m)));
		},
		[update],
	);

	const send = useCallback(
		async (question: string, tone?: "roast" | "hype", attachment?: File) => {
			const q =
				question.trim() || (attachment ? t("What's on this receipt?") : "");
			if (!q || busy) return;
			const history = usefulHistory(messages)
				.slice(-HISTORY_SENT)
				.map((m) => ({ role: m.role, text: historyText(m) }));
			const now = Date.now();
			const answerId = `a${now}`;
			update((ms) => [
				...ms,
				{
					id: `u${now}`,
					role: "user",
					text: q,
					steps: [],
					charts: [],
					drafts: null,
					status: "done",
				},
				{
					id: answerId,
					role: "assistant",
					text: "",
					steps: attachment ? [t("Reading your receipt…")] : [],
					charts: [],
					drafts: null,
					status: "streaming",
				},
			]);
			const abort = new AbortController();
			controller.current = abort;
			try {
				let receiptId: string | undefined;
				if (attachment) {
					const uploaded = await receiptsApi.upload(
						await receiptPhoto(attachment),
					);
					receiptId = uploaded.id;
					// Show the photo on the question as soon as it's uploaded.
					patch(`u${now}`, (m) => ({ ...m, receiptId }));
					await readReceipt(uploaded.id, abort.signal);
				}
				await streamAsk(
					{ question: q, history, tone, receiptId },
					(e) => {
						if (e.type === "step")
							patch(answerId, (m) =>
								m.steps.includes(e.label)
									? m
									: { ...m, steps: [...m.steps, e.label] },
							);
						if (e.type === "token")
							patch(answerId, (m) => ({ ...m, text: m.text + e.text }));
						if (e.type === "chart")
							patch(answerId, (m) => ({
								...m,
								charts: [...m.charts, e.chart],
							}));
						if (e.type === "drafts")
							patch(answerId, (m) => ({ ...m, drafts: e.drafts }));
						if (e.type === "actions")
							patch(answerId, (m) => ({
								...m,
								actions: e.actions.map((action) => ({
									action,
									status: "ready" as const,
								})),
							}));
						if (e.type === "error")
							patch(answerId, (m) => ({
								...m,
								text: e.message,
								status: "error",
							}));
						if (e.type === "done")
							patch(answerId, (m) => ({
								...m,
								status: m.status === "error" ? "error" : "done",
							}));
					},
					abort.signal,
				);
				patch(answerId, (m) =>
					m.status === "streaming"
						? {
								...m,
								status: abort.signal.aborted ? "done" : "error",
								text: m.text || "Stopped.",
							}
						: m,
				);
			} catch (error) {
				patch(answerId, (m) => ({
					...m,
					status: "error",
					text:
						error instanceof Error
							? error.message
							: t("Something went wrong. Try again."),
				}));
			} finally {
				void queryClient.invalidateQueries({ queryKey: ["ai-status"] });
				// Ask closed while the answer came in: nothing else will save it now.
				if (!mounted.current) flush();
			}
		},
		[busy, messages, patch, update, flush, queryClient],
	);

	const stop = useCallback(() => controller.current?.abort(), []);
	/** Starts a new chat; the current one stays in History. */
	const clear = useCallback(() => {
		controller.current?.abort();
		flush();
		show(uuid(), []);
	}, [flush, show]);
	/** Opens a saved chat from History. */
	const open = useCallback(
		async (id: string) => {
			controller.current?.abort();
			flush();
			const saved = await askThreadsApi.get(id);
			show(saved.id, saved.messages as ChatMessage[]);
		},
		[flush, show],
	);
	/** Deletes a saved chat; deleting the open one starts a new chat. */
	const remove = useCallback(
		async (id: string) => {
			if (id === thread.current) {
				// Leave the chat first, so nothing can save it again while it's deleted.
				controller.current?.abort();
				show(uuid(), []);
			}
			await askThreadsApi.remove(id);
			await queryClient.invalidateQueries({ queryKey: THREADS_KEY });
		},
		[queryClient, show],
	);
	const markDraftsSaved = useCallback(
		(id: string) => patch(id, (m) => ({ ...m, drafts: [] })),
		[patch],
	);

	const resolveAction = useCallback(
		(id: string, index: number, status: ActionStatus) =>
			patch(id, (m) =>
				m.actions
					? {
							...m,
							actions: m.actions.map((a, i) =>
								i === index ? { ...a, status } : a,
							),
						}
					: m,
			),
		[patch],
	);

	return {
		threadId,
		messages,
		busy,
		saveFailed,
		send,
		stop,
		clear,
		open,
		remove,
		markDraftsSaved,
		resolveAction,
	};
}
