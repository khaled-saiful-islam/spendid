import { formatMinor, type SplitDto } from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus, ReceiptText, Trash2 } from "lucide-react";
import { useState } from "react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import {
	familyApi,
	refreshFamily,
	splitsQuery,
	splitsWithMeQuery,
} from "@/lib/family-api";
import { meQuery } from "@/lib/me";
import { formatMoment } from "@/lib/time";
import { SplitDone } from "./SplitDone";
import { SplitSummary } from "./SplitSummary";

const dayOf = (iso: string) =>
	formatMoment(iso, {
		day: "numeric",
		month: "short",
	});

function Row({
	split,
	line,
	onOpen,
	paid,
	lineHasMoney = false,
}: {
	split: SplitDto;
	line: string;
	onOpen: () => void;
	/** The line names an amount, so it blurs with "Hide money". */
	lineHasMoney?: boolean;
	/** For bills I split: how many of the people have paid. */
	paid?: { done: number; of: number };
}) {
	return (
		<li>
			<button
				type="button"
				onClick={onOpen}
				className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60"
			>
				<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
					<ReceiptText className="size-5" aria-hidden="true" />
				</span>
				<span className="min-w-0 flex-1">
					<span className="block font-medium break-words">{split.title}</span>
					<span
						data-money={lineHasMoney || undefined}
						className="block text-[0.85rem] text-ink-soft"
					>
						{line}
					</span>
					{paid && paid.of > 0 && (
						<span className="mt-1.5 flex gap-1" aria-hidden="true">
							{Array.from({ length: paid.of }, (_, i) => (
								<span
									// biome-ignore lint/suspicious/noArrayIndexKey: one fixed slot per person
									key={i}
									className={cn(
										"h-1.5 flex-1 rounded-full",
										i < paid.done ? "bg-safe" : "bg-surface-2",
									)}
								/>
							))}
						</span>
					)}
				</span>
				<span data-money className="num shrink-0 font-semibold">
					{formatMinor(split.result.totalMinor, split.currency)}
				</span>
			</button>
		</li>
	);
}

/** Bills I split, and bills people in my circle split with me. */
export function SplitsSection() {
	const queryClient = useQueryClient();
	const { data: me } = useQuery(meQuery);
	const { data: mine = [] } = useQuery(splitsQuery);
	const { data: withMe = [] } = useQuery(splitsWithMeQuery);
	const [open, setOpen] = useState<SplitDto | null>(null);
	const isMine = open ? mine.some((s) => s.id === open.id) : false;
	const myShare = (s: SplitDto) => {
		const key = s.people.find((p) => p.userId === me?.user.id)?.key;
		return s.result.shares.find((x) => x.key === key);
	};

	return (
		<section aria-labelledby="splits-heading" className="space-y-3">
			<SectionHeader
				id="splits-heading"
				title={t("Split bills")}
				icon={ReceiptText}
				tint="cyan"
				action={
					<Link
						to="/app/family/split"
						className="inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
					>
						<Plus className="size-4" aria-hidden="true" /> {t("New split")}
					</Link>
				}
			/>
			{mine.length === 0 && withMe.length === 0 ? (
				<p className="rounded-panel bg-surface p-5 text-ink-soft shadow-lift">
					{t(
						"Snap a bill, drag each line onto who had it, and send everyone a link with their share.",
					)}
				</p>
			) : (
				<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
					{withMe.map((s) => {
						const share = myShare(s);
						return (
							<Row
								key={s.id}
								split={s}
								onOpen={() => setOpen(s)}
								lineHasMoney
								line={t(
									share && s.paid.includes(share.key)
										? "{name} split this with you, {date}. Your share: {amount}, paid"
										: "{name} split this with you, {date}. Your share: {amount}",
									{
										name: s.ownerName,
										date: dayOf(s.createdAt),
										amount: formatMinor(share?.totalMinor ?? 0, s.currency),
									},
								)}
							/>
						);
					})}
					{mine.map((s) => (
						<Row
							key={s.id}
							split={s}
							onOpen={() => setOpen(s)}
							line={t("{date}, {paid} of {n} paid", {
								date: dayOf(s.createdAt),
								paid: s.paid.length,
								n: s.people.length,
							})}
							paid={{ done: s.paid.length, of: s.people.length }}
						/>
					))}
				</ul>
			)}
			<Sheet
				open={open !== null}
				onClose={() => setOpen(null)}
				title={open?.title ?? t("Split")}
			>
				{open && (
					<div className="space-y-5">
						{isMine ? (
							<SplitDone split={open} showDone={false} />
						) : (
							<SplitSummary split={open} />
						)}
						{isMine && (
							<button
								type="button"
								className="inline-flex items-center gap-2 font-semibold text-over underline-offset-4 hover:underline"
								onClick={() =>
									void familyApi
										.removeSplit(open.id)
										.then(() => refreshFamily(queryClient))
										.then(() => {
											setOpen(null);
											toast(t("Split deleted. Its link no longer works."));
										})
										.catch(() => toast(t("Couldn't delete. Try again.")))
								}
							>
								<Trash2 className="size-5" aria-hidden="true" />{" "}
								{t("Delete this split")}
							</button>
						)}
					</div>
				)}
			</Sheet>
		</section>
	);
}
