import {
	formatMinor,
	minorDigits,
	monthlyEquivalent,
	parseAmount,
	type Subscription,
	type SubscriptionOverview,
	toMinor,
} from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check, ChevronRight, Plus, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type FormEvent, useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { Field } from "@/components/form/Field";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonClass } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { buzz } from "@/lib/haptics";
import { ApiError } from "@/lib/http";
import {
	refreshSubscriptions,
	subscriptionsApi,
	subscriptionsQuery,
} from "@/lib/subscriptions-api";
import { formatDay } from "@/lib/time";
import { BrandTile, CYCLE_LABEL, dueLabel, TONE_CLASS } from "./brand";
import { MonthHero } from "./MonthHero";
import { RemoveSubscription } from "./RemoveSubscription";
import { type SubscriptionDraft, SubscriptionSheet } from "./SubscriptionSheet";

const shortDay = (day: string) =>
	formatDay(day, {
		weekday: "short",
		day: "numeric",
		month: "short",
	});

/** Everything you pay for regularly: what's due, reminders, and one tap to log a payment. */
export function SubscriptionsPage() {
	const { data } = useQuery(subscriptionsQuery);
	const [adding, setAdding] = useState<Partial<SubscriptionDraft> | null>(null);
	const [editing, setEditing] = useState<Subscription | null>(null);
	const [paying, setPaying] = useState<Subscription | null>(null);

	if (!data)
		return <div className="h-64 animate-pulse rounded-panel bg-surface-2" />;

	return (
		<div className="space-y-5">
			<PageHeader
				title={t("Subscriptions & bills")}
				sub={t(
					"Add what you pay regularly. Spendid keeps it aside each month and reminds you before it's due.",
				)}
				aside={
					<button
						type="button"
						onClick={() => setAdding({})}
						className={buttonClass("coin", "md")}
					>
						<Plus className="size-5" aria-hidden="true" /> {t("Add")}
					</button>
				}
			/>

			{data.active.length === 0 ? (
				<EmptyStart onAdd={() => setAdding({})} />
			) : (
				<>
					<MonthHero data={data} />
					<ComingUp data={data} onPay={setPaying} />
					<AllSubscriptions data={data} onEdit={setEditing} />
				</>
			)}

			<Suggestions data={data} onAdd={setAdding} />
			<Cancelled data={data} />

			<SubscriptionSheet
				open={adding !== null}
				onClose={() => setAdding(null)}
				start={adding ?? undefined}
			/>
			<SubscriptionSheet
				open={editing !== null}
				onClose={() => setEditing(null)}
				editing={editing ?? undefined}
			/>
			<PaySheet sub={paying} onClose={() => setPaying(null)} />
		</div>
	);
}

function EmptyStart({ onAdd }: { onAdd: () => void }) {
	return (
		<section className="rounded-panel bg-surface p-5 shadow-lift sm:p-6">
			<span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
				<BellRing className="size-6" aria-hidden="true" />
			</span>
			<h2 className="mt-4 max-w-[24ch] text-[1.2rem] leading-snug font-semibold">
				{t("Never be surprised by a bill again")}
			</h2>
			<p className="mt-1.5 max-w-[48ch] text-[0.95rem] text-ink-soft">
				{t(
					"Add Netflix, your phone bill, the gym or insurance. On the 1st, Spendid works out what's due this month and keeps it aside, then reminds you a few days before each one.",
				)}
			</p>
			<button
				type="button"
				onClick={onAdd}
				className={buttonClass("coin", "md", "mt-5")}
			>
				<Plus className="size-5" aria-hidden="true" /> {t("Add your first")}
			</button>
		</section>
	);
}

/** Payments due soon first, then the rest of the month; each with one-tap Mark paid. */
function ComingUp({
	data,
	onPay,
}: {
	data: SubscriptionOverview;
	onPay: (s: Subscription) => void;
}) {
	const byId = new Map(data.active.map((s) => [s.id, s]));
	const soonest = [...data.active].sort((a, b) =>
		a.nextDue.localeCompare(b.nextDue),
	);
	const paidThisMonth = data.thisMonth.filter((p) => p.paid);

	return (
		<section aria-labelledby="coming-up" className="space-y-2.5">
			<SectionHeader
				id="coming-up"
				title={t("Coming up")}
				sub={t("Soonest first. Mark one paid when it goes out.")}
			/>
			<ol className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				<AnimatePresence initial={false}>
					{soonest.map((s, i) => {
						const due = dueLabel(s.nextDue, data.today);
						const near = due.tone !== "later";
						return (
							<motion.li
								key={s.id}
								layout
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: i * 0.04 }}
								className="flex items-center gap-3 px-4 py-3"
							>
								<BrandTile sub={s} size="sm" />
								<div className="min-w-0 flex-1">
									<p className="font-medium break-words">{s.name}</p>
									<p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
										<span
											data-money
											className="num text-[0.85rem] text-ink-soft"
										>
											{s.amountVaries
												? t("about {amount}", {
														amount: formatMinor(s.amountMinor, s.currency),
													})
												: formatMinor(s.amountMinor, s.currency)}
										</span>
										<span className="text-[0.85rem] text-ink-faint">
											{shortDay(s.nextDue)}
										</span>
										<span
											className={cn(
												"rounded-full px-1.5 py-px text-[0.75rem] font-semibold",
												TONE_CLASS[due.tone],
											)}
										>
											{due.text}
										</span>
									</p>
								</div>
								{near && (
									<button
										type="button"
										onClick={() => onPay(s)}
										className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-accent-soft px-3.5 text-[0.85rem] font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
									>
										<Check className="size-4" aria-hidden="true" />
										{t("Mark paid")}
									</button>
								)}
							</motion.li>
						);
					})}
				</AnimatePresence>
			</ol>
			{paidThisMonth.length > 0 && (
				<p className="flex flex-wrap items-center gap-2 px-1 text-[0.9rem] text-ink-soft">
					<Check className="size-4 text-safe" aria-hidden="true" />
					{t("Paid this month: {list}", {
						list: paidThisMonth
							.map((p) => byId.get(p.subscriptionId)?.name ?? "")
							.filter(Boolean)
							.join(", "),
					})}
				</p>
			)}
		</section>
	);
}

function AllSubscriptions({
	data,
	onEdit,
}: {
	data: SubscriptionOverview;
	onEdit: (s: Subscription) => void;
}) {
	return (
		<section aria-labelledby="all-subs" className="space-y-2.5">
			<SectionHeader
				id="all-subs"
				title={t("All of them")}
				sub={t("Tap one to change it, cancel it or remove it.")}
			/>
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{data.active.map((s) => (
					<li key={s.id}>
						<button
							type="button"
							onClick={() => onEdit(s)}
							className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60"
						>
							<BrandTile sub={s} size="sm" />
							<span className="min-w-0 flex-1">
								<span className="block font-medium break-words">{s.name}</span>
								<span className="block text-[0.85rem] text-ink-soft">
									{s.remindDays === 0
										? t("Reminder on the day")
										: s.remindDays === 1
											? t("Reminder 1 day before")
											: t("Reminder {n} days before", { n: s.remindDays })}
								</span>
							</span>
							<span
								data-money
								className="num shrink-0 text-right text-[0.92rem]"
							>
								<span className="block font-semibold">
									{formatMinor(s.amountMinor, s.currency)}
								</span>
								<span className="block text-[0.8rem] text-ink-soft">
									{t(CYCLE_LABEL[s.cycle])}
								</span>
							</span>
							<ChevronRight
								className="size-4 shrink-0 text-ink-faint"
								aria-hidden="true"
							/>
						</button>
					</li>
				))}
			</ul>
		</section>
	);
}

/** Repeating payments found in spending that aren't added yet: one tap to add. */
function Suggestions({
	data,
	onAdd,
}: {
	data: SubscriptionOverview;
	onAdd: (start: Partial<SubscriptionDraft>) => void;
}) {
	if (data.suggestions.length === 0) return null;
	const digits = minorDigits(data.currency);
	return (
		<section aria-labelledby="noticed" className="space-y-2.5">
			<SectionHeader id="noticed" title={t("Spendid noticed these repeat")} />
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{data.suggestions.map((s) => (
					<li key={s.merchant} className="flex items-center gap-3 px-4 py-3">
						<BrandTile sub={{ brand: null, name: s.merchant }} size="sm" />
						<span className="min-w-0 flex-1">
							<span className="block font-medium break-words">
								{s.merchant}
							</span>
							<span
								data-money
								className="num block text-[0.85rem] text-ink-soft"
							>
								{formatMinor(s.amountMinor, data.currency)},{" "}
								{t(
									s.cadence === "weekly"
										? "weekly"
										: s.cadence === "yearly"
											? "yearly"
											: "monthly",
								)}
							</span>
						</span>
						<button
							type="button"
							onClick={() =>
								onAdd({
									name: s.merchant,
									amountText: (s.amountMinor / 10 ** digits).toFixed(digits),
									cycle:
										s.cadence === "weekly"
											? "weekly"
											: s.cadence === "yearly"
												? "yearly"
												: "monthly",
								})
							}
							className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-accent-soft px-3.5 text-[0.85rem] font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
						>
							<Plus className="size-4" aria-hidden="true" /> {t("Add")}
						</button>
					</li>
				))}
			</ul>
		</section>
	);
}

function Cancelled({ data }: { data: SubscriptionOverview }) {
	const queryClient = useQueryClient();
	if (data.cancelled.length === 0) return null;
	const saved = data.cancelled.reduce(
		(n, s) => n + monthlyEquivalent(s.amountMinor, s.cycle),
		0,
	);
	return (
		<section aria-labelledby="cancelled" className="space-y-2.5">
			<SectionHeader
				id="cancelled"
				title={t("Cancelled")}
				sub={
					<span data-money className="font-medium text-safe">
						{t("You're saving {amount} a month by cancelling these.", {
							amount: formatMinor(saved, data.currency),
						})}
					</span>
				}
			/>
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{data.cancelled.map((s) => (
					<li
						key={s.id}
						className="flex flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3"
					>
						<BrandTile sub={s} size="sm" className="opacity-70 grayscale" />
						<span className="ml-1 min-w-0 flex-1 font-medium break-words text-ink-soft line-through decoration-ink-soft/60">
							{s.name}
						</span>
						<button
							type="button"
							onClick={() =>
								void subscriptionsApi
									.restore(s.id)
									.then(() => refreshSubscriptions(queryClient))
									.catch(() => toast(t("Couldn't save. Try again.")))
							}
							className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[0.92rem] font-semibold text-accent hover:bg-accent-soft"
						>
							<RotateCcw className="size-4" aria-hidden="true" />{" "}
							{t("Bring back")}
						</button>
						<RemoveSubscription sub={s} variant="row" />
					</li>
				))}
			</ul>
		</section>
	);
}

/** Confirms the amount, logs it as an expense, and moves the due date on. */
export function PaySheet({
	sub,
	onClose,
}: {
	sub: Subscription | null;
	onClose: () => void;
}) {
	return (
		<Sheet
			open={sub !== null}
			onClose={onClose}
			title={sub ? t("Paid {name}?", { name: sub.name }) : ""}
		>
			{sub && <PayForm key={sub.id} sub={sub} onDone={onClose} />}
		</Sheet>
	);
}

function PayForm({ sub, onDone }: { sub: Subscription; onDone: () => void }) {
	const queryClient = useQueryClient();
	const digits = minorDigits(sub.currency);
	const [amount, setAmount] = useState(
		(sub.amountMinor / 10 ** digits).toFixed(digits),
	);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		const value = parseAmount(amount);
		if (!(value > 0)) return setError(t("Add the amount"));
		setPending(true);
		try {
			const res = await subscriptionsApi.markPaid(
				sub.id,
				toMinor(value, sub.currency),
			);
			await refreshSubscriptions(queryClient);
			buzz("success");
			toast(
				t("{name} paid and logged. Next one: {date}.", {
					name: sub.name,
					date: shortDay(res.subscription.nextDue),
				}),
			);
			onDone();
		} catch (err) {
			setPending(false);
			setError(
				err instanceof ApiError ? err.message : t("Couldn't save. Try again."),
			);
		}
	}

	return (
		<form onSubmit={onSubmit} className="space-y-5">
			<div className="flex items-center gap-3">
				<BrandTile sub={sub} size="lg" />
				<p className="text-ink-soft">
					{t(
						"It's logged as an expense today, and the next payment is set for you.",
					)}
				</p>
			</div>
			<Field
				label={t("Amount paid")}
				inputMode="decimal"
				adornment={sub.currency}
				value={amount}
				data-autofocus
				onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ""))}
			/>
			<MaybeAlert tone="error" message={error} />
			<SubmitButton pending={pending} pendingLabel={t("Saving…")}>
				{t("Mark paid")}
			</SubmitButton>
			<CancelLink sub={sub} onDone={onDone} />
		</form>
	);
}

/** Cancelling lives here too: when paying is the moment people wonder if it's worth it. */
function CancelLink({
	sub,
	onDone,
}: {
	sub: Subscription;
	onDone: () => void;
}) {
	const queryClient = useQueryClient();
	return (
		<button
			type="button"
			onClick={() =>
				void subscriptionsApi
					.cancel(sub.id)
					.then(() => refreshSubscriptions(queryClient))
					.then(() => {
						toast(
							t("{name} cancelled. It's no longer kept aside.", {
								name: sub.name,
							}),
							{
								label: t("Undo"),
								run: () =>
									void subscriptionsApi
										.restore(sub.id)
										.then(() => refreshSubscriptions(queryClient)),
							},
						);
						onDone();
					})
					.catch(() => toast(t("Couldn't save. Try again.")))
			}
			className="h-11 w-full font-medium text-ink-soft hover:text-over"
		>
			{t("I cancelled it")}
		</button>
	);
}
