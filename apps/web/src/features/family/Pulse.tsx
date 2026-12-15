import { formatMinor, type PulseItem, REACTIONS } from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, SmilePlus, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { CategoryIcon } from "@/components/money/CategoryIcon";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { familyApi, pulseQuery } from "@/lib/family-api";
import { ApiError } from "@/lib/http";
import { Avatar, ago } from "./parts";

const PAGE = 6;

function sentence(item: PulseItem): string {
	const who = item.mine ? t("You") : item.actorName;
	const amount =
		item.amountMinor !== null && item.currency
			? formatMinor(Math.abs(item.amountMinor), item.currency)
			: "";
	if (item.kind === "joined")
		return t("You and {name} joined each other's circle", { name: item.title });
	if (item.kind === "deposit")
		return item.amountMinor !== null && item.amountMinor < 0
			? t("{who} took {amount} out of {jar}", { who, amount, jar: item.title })
			: t("{who} added {amount} to {jar}", { who, amount, jar: item.title });
	return t("{who} spent {amount} at {shop}", { who, amount, shop: item.title });
}

function Reactions({ item }: { item: PulseItem }) {
	const queryClient = useQueryClient();
	const [picking, setPicking] = useState(false);
	const mineEmoji = item.reactions.find((r) => r.mine)?.emoji ?? null;
	const canReact = !item.mine && item.kind !== "joined";

	async function react(emoji: string | null) {
		setPicking(false);
		try {
			await familyApi.react({
				kind: item.kind === "deposit" ? "deposit" : "expense",
				targetId: item.id,
				emoji: emoji as (typeof REACTIONS)[number] | null,
			});
			await queryClient.invalidateQueries({ queryKey: pulseQuery.queryKey });
		} catch (err) {
			toast(
				err instanceof ApiError ? err.message : t("Couldn't react. Try again."),
			);
		}
	}

	return (
		<div className="mt-2 flex flex-wrap items-center gap-1.5">
			{item.reactions.map((r) => (
				<motion.button
					key={r.emoji}
					type="button"
					layout
					initial={{ scale: 0.6 }}
					animate={{ scale: 1 }}
					disabled={!canReact}
					onClick={() => void react(r.mine ? null : r.emoji)}
					title={r.names.join(", ")}
					aria-label={`${r.emoji} ${r.count}${r.names.length ? ` ${t("from {names}", { names: r.names.join(", ") })}` : ""}${r.mine ? `. ${t("Tap to take yours back")}` : ""}`}
					className={cn(
						"inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[0.9rem] font-semibold",
						r.mine
							? "border-accent bg-accent-soft"
							: "border-transparent bg-surface-2",
					)}
				>
					<span aria-hidden="true">{r.emoji}</span>
					<span className="num">{r.count}</span>
				</motion.button>
			))}
			{canReact && (
				<div className="relative">
					<button
						type="button"
						onClick={() => setPicking((p) => !p)}
						aria-expanded={picking}
						aria-label={t("React")}
						className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-surface-2 hover:text-ink"
					>
						<SmilePlus className="size-5" aria-hidden="true" />
					</button>
					<AnimatePresence>
						{picking && (
							<motion.div
								initial={{ opacity: 0, y: 6, scale: 0.9 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: 6, scale: 0.9 }}
								className="absolute bottom-10 left-0 z-10 flex gap-1 rounded-full bg-surface p-1 shadow-float"
							>
								{REACTIONS.map((emoji, i) => (
									<motion.button
										key={emoji}
										type="button"
										initial={{ scale: 0 }}
										animate={{ scale: 1 }}
										transition={{ delay: i * 0.03 }}
										whileHover={{ scale: 1.3, y: -3 }}
										onClick={() =>
											void react(mineEmoji === emoji ? null : emoji)
										}
										aria-label={t("React {emoji}", { emoji })}
										className="grid size-10 place-items-center rounded-full text-[1.4rem]"
									>
										{emoji}
									</motion.button>
								))}
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			)}
		</div>
	);
}

/** Live family feed: what people chose to share, jar deposits and new connections. */
export function Pulse() {
	const { data = [], isPending } = useQuery(pulseQuery);
	const [shown, setShown] = useState(PAGE);
	return (
		<section aria-labelledby="pulse-heading" className="space-y-3">
			<SectionHeader
				id="pulse-heading"
				title={t("Family pulse")}
				icon={Activity}
				tint="rose"
				sub={t("What your circle shares, as it happens")}
			/>
			{isPending ? (
				<div className="h-32 animate-pulse rounded-panel bg-surface-2" />
			) : data.length === 0 ? (
				<PulsePreview />
			) : (
				<ol className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
					<AnimatePresence initial={false}>
						{data.slice(0, shown).map((item) => (
							<motion.li
								key={`${item.kind}-${item.id}`}
								layout
								initial={{ opacity: 0, y: -12 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0 }}
								className="flex gap-3 px-4 py-3"
							>
								<div className="relative shrink-0">
									<Avatar name={item.actorName} seed={item.actorId} />
									<span className="absolute -right-1 -bottom-1 rounded-full bg-surface">
										{item.kind === "expense" ? (
											<CategoryIcon
												icon={item.icon}
												tint={item.tint ?? undefined}
												size="sm"
												className="size-6 ring-2 ring-surface [&_svg]:size-3.5"
											/>
										) : (
											<span
												className="grid size-6 place-items-center rounded-full bg-surface text-[0.9rem] ring-2 ring-surface"
												aria-hidden="true"
											>
												{item.icon}
											</span>
										)}
									</span>
								</div>
								<div className="min-w-0 flex-1">
									<p
										data-money
										className="leading-snug font-semibold break-words"
									>
										{sentence(item)}
									</p>
									<p className="text-[0.8rem] text-ink-soft">{ago(item.at)}</p>
									<Reactions item={item} />
								</div>
							</motion.li>
						))}
					</AnimatePresence>
				</ol>
			)}
			{data.length > shown && (
				<button
					type="button"
					onClick={() => setShown((n) => n + PAGE * 2)}
					className="min-h-11 w-full rounded-full font-medium text-accent hover:bg-accent-soft"
				>
					{t("Show more")} ({data.length - shown})
				</button>
			)}
		</section>
	);
}

/** Before anything is shared: a faded sample of what an entry will look like, and what fills it. */
function PulsePreview() {
	return (
		<div className="overflow-hidden rounded-panel bg-surface shadow-lift">
			<div
				aria-hidden="true"
				className="pointer-events-none flex items-start gap-3 border-b border-dashed border-line bg-surface-2/40 px-4 py-4 select-none"
			>
				<span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft">
					<Users className="size-[1.1rem]" />
				</span>
				<span className="min-w-0 flex-1">
					<span className="block font-medium text-ink-soft">
						{t("Someone in your circle added to a shared jar")}
					</span>
					<span className="mt-0.5 flex items-center gap-2 text-[0.82rem] text-ink-soft">
						{t("Just now")}
						<span className="rounded-full border border-dashed border-ink/30 px-1.5 text-[0.72rem] font-semibold tracking-wide uppercase">
							{t("Example")}
						</span>
					</span>
					<span className="mt-2 flex gap-1.5">
						{["🎉", "💪"].map((e, i) => (
							<span
								key={e}
								className="inline-flex h-7 items-center gap-1 rounded-full bg-surface-2 px-2 text-[0.85rem]"
							>
								{e}
								<span className="num font-semibold">{i + 1}</span>
							</span>
						))}
					</span>
				</span>
			</div>
			<p className="px-4 py-3.5 text-[0.92rem] leading-snug text-ink-soft">
				{t(
					"When people share expenses or add to a shared jar, it shows up here as it happens.",
				)}
			</p>
		</div>
	);
}
