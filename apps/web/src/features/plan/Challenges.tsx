import {
	CHALLENGE_KINDS,
	CHALLENGES,
	type ChallengeBoard,
	type ChallengeKind,
	type ChallengeView,
	formatMinor,
} from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, Plus, Trophy, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { tintStyle } from "@/components/money/CategoryIcon";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { challengesQuery, delightApi } from "@/lib/delight-api";
import { buzz } from "@/lib/haptics";
import { ApiError } from "@/lib/http";
import { formatDay } from "@/lib/time";
import { CHALLENGE_ICONS, CHALLENGE_TINTS } from "./challenge-icons";

const weekday = (day: string) =>
	formatDay(day, {
		weekday: "narrow",
	});
const shortDate = (day: string) =>
	formatDay(day, {
		day: "numeric",
		month: "short",
	});

const sectionLink =
	"inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft";

/** A challenge's line icon on a wash of its colour. */
function ChallengeIcon({
	kind,
	className,
}: {
	kind: ChallengeKind;
	className?: string;
}) {
	const Icon = CHALLENGE_ICONS[kind];
	return (
		<span
			aria-hidden="true"
			style={tintStyle(CHALLENGE_TINTS[kind])}
			className={cn(
				"tint-wash grid size-10 shrink-0 place-items-center rounded-full",
				className,
			)}
		>
			<Icon className="size-[1.15rem]" />
		</span>
	);
}

/** Plan: challenges tracked from spending, with day-by-day progress and won badges. */
export function Challenges() {
	const { data } = useQuery(challengesQuery);
	const [picking, setPicking] = useState(false);
	if (!data) return null;

	return (
		<section aria-labelledby="challenges-title" className="space-y-3">
			<SectionHeader
				id="challenges-title"
				title={t("Challenges")}
				sub={
					data.active.length > 0
						? t("Checked from your spending, day by day")
						: undefined
				}
				action={
					data.active.length > 0 ? (
						<button
							type="button"
							onClick={() => setPicking(true)}
							className={sectionLink}
						>
							<Plus className="size-4" aria-hidden="true" /> {t("Start one")}
						</button>
					) : undefined
				}
			/>

			{data.active.length === 0 ? (
				<PickTiles onMore={() => setPicking(true)} />
			) : (
				<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{data.active.map((c) => (
						<li key={c.id}>
							<ChallengeCard challenge={c} today={data.today} />
						</li>
					))}
				</ul>
			)}

			{data.won.length > 0 && (
				<div className="space-y-2">
					<p className="px-1 font-semibold">{t("Won")}</p>
					<ul className="flex flex-wrap gap-2">
						{data.won.map((c) => (
							<li
								key={c.id}
								className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[0.92rem] font-medium shadow-lift"
							>
								<Trophy
									className="size-4 text-(--tint-amber)"
									aria-hidden="true"
								/>
								{t(CHALLENGES[c.kind].title)},{" "}
								<span className="text-ink-soft">{shortDate(c.end)}</span>
							</li>
						))}
					</ul>
				</div>
			)}

			<StartSheet
				open={picking}
				onClose={() => setPicking(false)}
				board={data}
			/>
		</section>
	);
}

function ChallengeCard({
	challenge: c,
	today,
}: {
	challenge: ChallengeView;
	today: string;
}) {
	const queryClient = useQueryClient();
	const reduce = useReducedMotion();
	const info = CHALLENGES[c.kind];
	const passed = c.result.days.filter((d) => d.state === "pass").length;
	const notStarted = today < c.start;
	const status =
		c.result.status === "lost"
			? t("This one slipped. Start it again whenever you like.")
			: c.result.status === "won"
				? t("Done! Well played.")
				: notStarted
					? t("Starts {date}.", { date: shortDate(c.start) })
					: t("{passed} of {total} days done.", {
							passed,
							total: c.result.days.length,
						});

	return (
		<article className="flex h-full flex-col rounded-panel bg-surface p-4 shadow-lift">
			<div className="flex items-start gap-3">
				<ChallengeIcon kind={c.kind} />
				<div className="min-w-0 flex-1">
					<h3 className="font-sans font-semibold">{t(info.title)}</h3>
					<p className="text-[0.9rem] leading-snug text-ink-soft">
						{t(info.body)}
					</p>
				</div>
			</div>
			<ol className="mt-4 flex flex-wrap gap-1.5" aria-label={t("Days")}>
				{c.result.days.map((d, i) => (
					<motion.li
						key={d.day}
						initial={reduce ? false : { scale: 0.6, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						transition={{ delay: i * 0.04 }}
						aria-label={`${shortDate(d.day)}: ${d.state === "pass" ? t("kept") : d.state === "fail" ? t("broken") : t("still to come")}`}
						className={cn(
							"grid size-9 place-items-center rounded-full text-[0.75rem] font-semibold",
							d.state === "pass" && "bg-safe text-white dark:text-plum-950",
							d.state === "fail" && "bg-over text-white dark:text-plum-950",
							d.state === "pending" && "bg-surface-2 text-ink-soft",
							d.day === today &&
								"ring-2 ring-accent ring-offset-2 ring-offset-surface",
						)}
					>
						{d.state === "pass" ? (
							<Check className="size-4" aria-hidden="true" />
						) : d.state === "fail" ? (
							<X className="size-4" aria-hidden="true" />
						) : (
							weekday(d.day)
						)}
					</motion.li>
				))}
			</ol>
			{c.result.usedMinor !== null && c.targetMinor && (
				<p data-money className="mt-3 text-[0.9rem] text-ink-soft">
					{t("{used} of {target} used.", {
						used: formatMinor(c.result.usedMinor, c.currency),
						target: formatMinor(c.targetMinor, c.currency),
					})}
				</p>
			)}
			{c.kind === "daily-cap" && c.targetMinor && (
				<p data-money className="mt-3 text-[0.9rem] text-ink-soft">
					{t("Target: under {amount} a day.", {
						amount: formatMinor(c.targetMinor, c.currency),
					})}
				</p>
			)}
			<p
				className={cn(
					"mt-2 font-semibold",
					c.result.status === "lost" && "text-over",
					c.result.status === "won" && "text-safe",
				)}
			>
				{status}
			</p>
			{c.result.status === "active" && (
				<button
					type="button"
					onClick={() =>
						void delightApi
							.giveUpChallenge(c.id)
							.then(() =>
								queryClient.invalidateQueries({
									queryKey: challengesQuery.queryKey,
								}),
							)
							.catch(() => toast(t("Couldn't save. Try again.")))
					}
					className="mt-auto self-start pt-3 text-[0.9rem] font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline"
				>
					{t("Stop this challenge")}
				</button>
			)}
		</article>
	);
}

const PICKS: ChallengeKind[] = [
	"no-spend-weekend",
	"cook-at-home",
	"shopping-pause",
];

/** Starts a challenge and refreshes the board; `pending` is the one being started. */
function useStartChallenge(onStarted?: () => void) {
	const queryClient = useQueryClient();
	const [pending, setPending] = useState<ChallengeKind | null>(null);

	async function start(kind: ChallengeKind) {
		setPending(kind);
		try {
			await delightApi.startChallenge({ kind });
			await queryClient.invalidateQueries({
				queryKey: challengesQuery.queryKey,
			});
			buzz("success");
			toast(
				t("{title} started. Spendid will keep track.", {
					title: t(CHALLENGES[kind].title),
				}),
			);
			onStarted?.();
		} catch (err) {
			toast(
				err instanceof ApiError ? err.message : t("Couldn't save. Try again."),
			);
		} finally {
			setPending(null);
		}
	}

	return { start, pending };
}

/** Three good first challenges as a short list: one tap starts one. */
function PickTiles({ onMore }: { onMore: () => void }) {
	const { start, pending } = useStartChallenge();
	return (
		<div className="space-y-2">
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{PICKS.map((kind) => {
					const info = CHALLENGES[kind];
					return (
						<li key={kind}>
							<button
								type="button"
								disabled={pending !== null}
								onClick={() => void start(kind)}
								className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60 disabled:opacity-60"
							>
								<ChallengeIcon kind={kind} />
								<span className="min-w-0 flex-1">
									<span className="block font-medium">
										{t(info.title)}
										<span className="font-normal text-ink-soft">
											{" · "}
											{t(info.days === 2 ? "2 days" : "{n} days", {
												n: info.days,
											})}
										</span>
									</span>
									<span className="block text-[0.85rem] leading-snug text-ink-soft">
										{t(info.body)}
									</span>
								</span>
								<span className="shrink-0 text-[0.92rem] font-semibold text-accent">
									{pending === kind ? t("Starting…") : t("Start")}
								</span>
							</button>
						</li>
					);
				})}
			</ul>
			<p className="px-1 text-[0.85rem] text-ink-soft">
				{t(
					"Spendid checks it from your spending, so there's nothing to tick off.",
				)}
			</p>
			<button type="button" onClick={onMore} className={sectionLink}>
				{t("See all challenges")}
				<ChevronRight className="size-4" aria-hidden="true" />
			</button>
		</div>
	);
}

function StartSheet({
	open,
	onClose,
	board,
}: {
	open: boolean;
	onClose: () => void;
	board: ChallengeBoard;
}) {
	const { start, pending } = useStartChallenge(onClose);
	const running = new Set(
		board.active.filter((c) => c.result.status === "active").map((c) => c.kind),
	);
	const cur = board.active[0]?.currency ?? "MYR";

	return (
		<Sheet open={open} onClose={onClose} title={t("Pick a challenge")}>
			<ul className="-mx-5 divide-y divide-line">
				{CHALLENGE_KINDS.map((kind) => {
					const info = CHALLENGES[kind];
					const target =
						kind === "eat-out-cap"
							? t("Your target: {amount} this week.", {
									amount: formatMinor(board.suggested.eatOutWeekMinor, cur),
								})
							: kind === "daily-cap"
								? t("Your target: under {amount} a day.", {
										amount: formatMinor(board.suggested.dailyMinor, cur),
									})
								: null;
					return (
						<li key={kind}>
							<button
								type="button"
								disabled={running.has(kind) || pending !== null}
								onClick={() => void start(kind)}
								className="flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-surface-2/60 disabled:opacity-50"
							>
								<ChallengeIcon kind={kind} />
								<span className="min-w-0 flex-1">
									<span className="block font-semibold">{t(info.title)}</span>
									<span className="block text-[0.9rem] text-ink-soft">
										{t(info.body)}
									</span>
									{target && (
										<span
											data-money
											className="mt-1 block text-[0.92rem] font-semibold text-accent"
										>
											{target}
										</span>
									)}
									{running.has(kind) && (
										<span className="mt-1 block text-[0.85rem] font-semibold text-safe">
											{t("Running now")}
										</span>
									)}
								</span>
							</button>
						</li>
					);
				})}
			</ul>
		</Sheet>
	);
}
