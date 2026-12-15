import { daysUntil, formatMinor, type Subscription } from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { summaryQuery } from "@/lib/money-api";
import { subscriptionsQuery } from "@/lib/subscriptions-api";
import { BrandTile, dueLabel, TONE_CLASS } from "./brand";
import { PaySheet } from "./SubscriptionsPage";

/** How many due payments Home lists before "See all". */
const DUE_SHOWN = 3;

/** Bills, not payments: a weekly bill missed three times is still one bill overdue. */
export const overdueBills = (n: number): string =>
	n === 1 ? t("1 bill overdue") : t("{n} bills overdue", { n });

/** On Home: overdue payments only (hidden when none are late), each one tap from paid. */
export function DueSoonCard() {
	const { data } = useQuery(subscriptionsQuery);
	const { data: summary } = useQuery(summaryQuery);
	const [paying, setPaying] = useState<Subscription | null>(null);
	if (!data) return null;
	// Home shows only what's already late; payments still to come live on Subscriptions.
	const due = data.active.filter((s) => daysUntil(s.nextDue, data.today) < 0);
	if (due.length === 0) return null;
	// Every missed payment, in the home currency: the same money safe-to-spend keeps aside.
	const lateBills = summary?.bills.items.filter((b) => b.late) ?? [];
	const total = lateBills.reduce((n, b) => n + b.amountMinor, 0);
	const late = due.length;
	const more = due.length - DUE_SHOWN;

	return (
		<section aria-labelledby="due-soon" className="space-y-2.5">
			<SectionHeader
				id="due-soon"
				title={overdueBills(late)}
				sub={
					summary &&
					total > 0 && (
						<span data-money>
							{t("{amount}, already kept aside", {
								amount: formatMinor(total, summary.homeCurrency),
							})}
						</span>
					)
				}
				action={
					<Link
						to="/app/subscriptions"
						className="inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
					>
						{t("See all")}
						<ChevronRight className="size-4" aria-hidden="true" />
					</Link>
				}
			/>
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{due.slice(0, DUE_SHOWN).map((s) => {
					const label = dueLabel(s.nextDue, data.today);
					return (
						<li key={s.id} className="flex items-center gap-3 px-4 py-3">
							<BrandTile sub={s} size="sm" />
							<span className="min-w-0 flex-1">
								<span className="block truncate font-medium">{s.name}</span>
								<span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
									<span data-money className="num text-[0.85rem] text-ink-soft">
										{formatMinor(s.amountMinor, s.currency)}
									</span>
									<span
										className={cn(
											"rounded-full px-1.5 py-px text-[0.78rem] font-semibold",
											TONE_CLASS[label.tone],
										)}
									>
										{label.text}
									</span>
								</span>
							</span>
							<button
								type="button"
								onClick={() => setPaying(s)}
								className="h-9 shrink-0 rounded-full bg-accent-soft px-3.5 text-[0.85rem] font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
							>
								{t("Mark paid")}
							</button>
						</li>
					);
				})}
				{more > 0 && (
					<li>
						<Link
							to="/app/subscriptions"
							className="flex min-h-12 items-center justify-between px-4 text-[0.92rem] text-ink-soft hover:bg-surface-2/60"
						>
							{t("{n} more due", { n: more })}
							<ChevronRight className="size-4" aria-hidden="true" />
						</Link>
					</li>
				)}
			</ul>
			<PaySheet sub={paying} onClose={() => setPaying(null)} />
		</section>
	);
}

/** Plan's view of regular payments: the month's total and the next few, each with its due date. */
export function SubscriptionsDoorway() {
	const { data } = useQuery(subscriptionsQuery);
	const upcoming = (data?.active ?? []).slice(0, 3);

	return (
		<section aria-labelledby="subs-heading" className="space-y-2.5">
			<SectionHeader
				id="subs-heading"
				title={t("Subscriptions & bills")}
				sub={
					data && data.active.length > 0 ? (
						<span data-money>
							{t("{amount} this month, kept aside for you", {
								amount: formatMinor(data.thisMonthMinor, data.currency),
							})}
						</span>
					) : undefined
				}
				action={
					<Link
						to="/app/subscriptions"
						className="inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
					>
						{t("See all")}
						<ChevronRight className="size-4" aria-hidden="true" />
					</Link>
				}
			/>
			{data && upcoming.length > 0 ? (
				<ol className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
					{upcoming.map((s) => {
						const due = dueLabel(s.nextDue, data.today);
						return (
							<li key={s.id}>
								<Link
									to="/app/subscriptions"
									className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2/60"
								>
									<BrandTile sub={s} size="sm" />
									<span className="min-w-0 flex-1">
										<span className="block font-medium break-words">
											{s.name}
										</span>
										<span
											data-money
											className="num block text-[0.85rem] text-ink-soft"
										>
											{formatMinor(s.amountMinor, s.currency)}
										</span>
									</span>
									<span
										className={cn(
											"shrink-0 rounded-full px-2 py-0.5 text-[0.78rem] font-semibold",
											TONE_CLASS[due.tone],
										)}
									>
										{due.text}
									</span>
								</Link>
							</li>
						);
					})}
				</ol>
			) : (
				<Link
					to="/app/subscriptions"
					className="flex items-center gap-3 rounded-panel bg-surface px-4 py-3.5 shadow-lift transition-colors hover:bg-surface-2/60"
				>
					<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
						<Plus className="size-[1.15rem]" aria-hidden="true" />
					</span>
					<span className="min-w-0 flex-1 text-[0.92rem] text-ink-soft">
						{t("Add what you pay regularly and get reminded before it's due.")}
					</span>
					<ChevronRight
						className="size-4 shrink-0 text-ink-faint"
						aria-hidden="true"
					/>
				</Link>
			)}
		</section>
	);
}
