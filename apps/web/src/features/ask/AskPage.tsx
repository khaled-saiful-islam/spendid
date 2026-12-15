import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Copy, MessageSquarePlus, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { meQuery } from "@/lib/me";
import { receiptImageUrl } from "@/lib/receipts-api";
import { VoiceReview } from "../voice/VoiceReview";
import { ActionCards, type ActionStatus } from "./ActionCards";
import { AiAllowance } from "./AiAllowance";
import { AnswerText } from "./AnswerText";
import { AskWelcome } from "./AskWelcome";
import { ChatsDrawerButton, ChatsPanel } from "./ChatsPanel";
import { Composer, type Suggestion } from "./Composer";
import { ChartView } from "./charts/ChartView";
import { NEW_CHAT_EVENT } from "./new-chat";
import { type CoinState, SpendidCoin } from "./SpendidCoin";
import { ThinkingTrail } from "./ThinkingTrail";
import { type ChatMessage, useAskChat } from "./useAskChat";

const FOLLOW_UPS = [
	t("Compare with last month"),
	t("Break it down by category"),
	t("Where could I spend less?"),
];

/** Starts a fresh conversation: a soft blue action with a clear label (icon only on phones). */
function NewChatButton({ onClick }: { onClick: () => void }) {
	return (
		<motion.button
			type="button"
			onClick={onClick}
			whileTap={{ scale: 0.96 }}
			className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-accent-soft px-3 font-semibold text-accent transition-colors hover:bg-accent hover:text-white sm:px-4"
		>
			<MessageSquarePlus className="size-5" aria-hidden="true" />
			<span className="max-sm:sr-only">{t("New chat")}</span>
		</motion.button>
	);
}

function CopyButton({ text }: { text: string }) {
	const [done, setDone] = useState(false);
	return (
		<button
			type="button"
			onClick={() =>
				void navigator.clipboard
					.writeText(text)
					.then(() => {
						setDone(true);
						setTimeout(() => setDone(false), 1800);
					})
					.catch(() => undefined)
			}
			className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[0.85rem] font-medium text-ink-soft hover:bg-surface hover:text-ink"
		>
			{done ? (
				<Check className="size-4 text-safe" aria-hidden="true" />
			) : (
				<Copy className="size-4" aria-hidden="true" />
			)}
			{done ? t("Copied") : t("Copy")}
		</button>
	);
}

function Message({
	m,
	question,
	last,
	onDraftsSaved,
	onResolveAction,
	onAsk,
}: {
	m: ChatMessage;
	question: string;
	last: boolean;
	onDraftsSaved: () => void;
	onResolveAction: (index: number, status: ActionStatus) => void;
	onAsk: (q: string) => void;
}) {
	if (m.role === "user") {
		return (
			<motion.div
				layout
				initial={{ opacity: 0, y: 12, scale: 0.96 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				className="ml-auto max-w-[85%] rounded-[1.25rem] rounded-br-md bg-accent px-4 py-2.5 text-white dark:bg-accent-soft dark:text-ink"
			>
				{m.receiptId && (
					<img
						src={receiptImageUrl(m.receiptId)}
						alt={t("The receipt you attached")}
						className="mb-2 max-h-48 w-auto rounded-tile bg-white/10 object-contain"
						onError={(e) => {
							e.currentTarget.style.display = "none";
						}}
					/>
				)}
				{m.text}
			</motion.div>
		);
	}
	const live = m.status === "streaming";
	const state: CoinState = live ? (m.text ? "answering" : "thinking") : "idle";
	return (
		<motion.div
			layout
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			className="flex gap-3"
		>
			<SpendidCoin size="sm" state={state} className="mt-1" />
			<div className="min-w-0 flex-1 space-y-3">
				<div
					className={cn(
						"rounded-[1.25rem] rounded-tl-md bg-surface px-4 py-3 shadow-lift transition-shadow",
						m.status === "error"
							? "bg-over/8 ring-1 ring-over/30"
							: live && "ring-1 ring-accent/35",
					)}
				>
					<ThinkingTrail steps={m.steps} live={live && !m.text} />
					{m.text && <AnswerText text={m.text} />}
				</div>
				{m.charts.map((c) => (
					<motion.div
						key={c.title}
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
					>
						<ChartView chart={c} />
					</motion.div>
				))}
				{m.drafts && m.drafts.length > 0 && (
					<div className="rounded-panel bg-surface p-3 shadow-lift">
						<VoiceReview
							result={{ transcript: question, drafts: m.drafts, readBy: "ai" }}
							hideTranscript
							onDone={onDraftsSaved}
						/>
					</div>
				)}
				{m.actions && m.actions.length > 0 && (
					<ActionCards items={m.actions} onResolve={onResolveAction} />
				)}
				{m.status === "done" && m.text && (
					<div className="flex flex-wrap items-center gap-1.5">
						<CopyButton text={m.text} />
						{last &&
							FOLLOW_UPS.map((f, i) => (
								<motion.button
									key={f}
									type="button"
									initial={{ opacity: 0, scale: 0.9 }}
									animate={{ opacity: 1, scale: 1 }}
									transition={{ delay: 0.15 + i * 0.06 }}
									onClick={() => onAsk(f)}
									className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[0.85rem] font-medium text-ink shadow-lift transition-colors hover:bg-accent-soft hover:text-accent"
								>
									<Sparkles
										className="size-3.5 text-accent"
										aria-hidden="true"
									/>
									{f}
								</motion.button>
							))}
					</div>
				)}
			</div>
		</motion.div>
	);
}

/** "Ask your money": questions in plain words, answers with numbers from your own data. */
export function AskPage({ initialQuestion }: { initialQuestion?: string }) {
	const { data: me } = useSuspenseQuery(meQuery);
	const chat = useAskChat(me?.user.id ?? "anon");
	const endRef = useRef<HTMLDivElement>(null);
	const asked = useRef(false);
	const lastMsg = chat.messages.at(-1);
	const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
	/** A tapped question goes into the box to edit; nothing is asked until they press send. */
	function suggest(text: string) {
		setSuggestion({ text, id: Date.now() });
	}

	/** Roast and Hype are one tap: asked straight away, with their tone. */
	function askWithTone(mode: "roast" | "hype") {
		setSuggestion(null);
		void chat.send(
			mode === "roast"
				? t("Roast my spending this month.")
				: t("Hype me up about my money this month."),
			mode,
		);
	}

	// Arriving on a fresh chat opens at the top: the question box first, never mid-page.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only when the page opens
	useEffect(() => {
		if (chat.messages.length === 0) window.scrollTo({ top: 0 });
	}, []);

	// Tapping Ask while here goes back to the start: a new chat, at the top.
	useEffect(() => {
		const toStart = () => {
			chat.clear();
			setSuggestion(null);
			window.scrollTo({ top: 0 });
		};
		window.addEventListener(NEW_CHAT_EVENT, toStart);
		return () => window.removeEventListener(NEW_CHAT_EVENT, toStart);
	}, [chat.clear]);

	// A question from another screen (?q=) arrives ready to edit, not already asked.
	useEffect(() => {
		if (initialQuestion && !asked.current) {
			asked.current = true;
			setSuggestion({ text: initialQuestion, id: Date.now() });
		}
	}, [initialQuestion]);

	// Keep the newest message in view as the answer streams in. Never on a fresh chat: there it
	// would scroll the question box away as the page opens.
	const lastText = lastMsg?.text ?? "";
	// biome-ignore lint/correctness/useExhaustiveDependencies: re-scroll whenever messages or streamed words grow
	useEffect(() => {
		if (chat.messages.length === 0) return;
		endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
	}, [chat.messages.length, lastText.length]);

	const composer = (
		<Composer
			busy={chat.busy}
			floating={chat.messages.length > 0}
			suggestion={suggestion}
			onSend={(q, file) => {
				void chat.send(q, undefined, file ?? undefined);
				// The box moves under the chat once a question is sent; a kept suggestion would
				// fill it again there.
				setSuggestion(null);
			}}
			onStop={chat.stop}
		/>
	);

	const threads = {
		currentId: chat.threadId,
		onOpen: chat.open,
		onDelete: chat.remove,
	};

	return (
		<div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
			<aside
				aria-labelledby="chats-rail"
				className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] self-start overflow-y-auto overscroll-contain rounded-panel bg-surface p-3 shadow-lift lg:block"
			>
				<h2
					id="chats-rail"
					className="px-2 pt-1 pb-3 text-[1.2rem] font-semibold tracking-[-0.01em]"
				>
					{t("Your chats")}
				</h2>
				<ChatsPanel {...threads} />
			</aside>
			<div className="relative flex min-h-[calc(100dvh-10rem)] flex-col">
				<div className="sticky top-0 z-20 -mx-4 -mt-3 bg-bg px-4 py-3 sm:-mx-6 sm:px-6">
					<PageHeader
						title={t("Ask Spendid")}
						sub={<AiAllowance />}
						aside={
							<div className="flex items-center gap-2">
								<ChatsDrawerButton {...threads} />
								{chat.messages.length > 0 && (
									<NewChatButton onClick={chat.clear} />
								)}
							</div>
						}
					/>
					{/* A fresh chat: the question box sits in the pinned header, always in view. */}
					{chat.messages.length === 0 && <div className="mt-3">{composer}</div>}
				</div>

				<div className="flex-1 space-y-5 py-4">
					{chat.messages.length === 0 ? (
						<AskWelcome onAsk={(q) => suggest(q)} onTone={askWithTone} />
					) : (
						<AnimatePresence initial={false}>
							{chat.messages.map((m, i) => (
								<Message
									key={m.id}
									m={m}
									question={chat.messages[i - 1]?.text ?? ""}
									last={i === chat.messages.length - 1}
									onDraftsSaved={() => chat.markDraftsSaved(m.id)}
									onResolveAction={(index, status) =>
										chat.resolveAction(m.id, index, status)
									}
									onAsk={(q) => suggest(q)}
								/>
							))}
						</AnimatePresence>
					)}
					<div ref={endRef} className="scroll-mb-40" />
				</div>

				{chat.messages.length > 0 && composer}
			</div>
		</div>
	);
}
