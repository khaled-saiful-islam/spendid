import {
	BILLING_CYCLES,
	type BillingCycle,
	minorDigits,
	parseAmount,
	SUBSCRIPTION_BRANDS,
	SUBSCRIPTION_GROUPS,
	type Subscription,
	type SubscriptionBrand,
	toMinor,
} from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { type FormEvent, useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { Field } from "@/components/form/Field";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { buzz } from "@/lib/haptics";
import { ApiError } from "@/lib/http";
import { categoriesQuery, summaryQuery } from "@/lib/money-api";
import {
	refreshSubscriptions,
	subscriptionsApi,
} from "@/lib/subscriptions-api";
import { addDays, appToday } from "@/lib/time";
import { BrandTile } from "./brand";
import { RemoveSubscription } from "./RemoveSubscription";

export interface SubscriptionDraft {
	name: string;
	brand: string | null;
	amountText: string;
	amountVaries: boolean;
	cycle: BillingCycle;
	nextDue: string;
	remindDays: number;
	categoryId: string;
}

const CYCLES: Record<BillingCycle, string> = {
	weekly: "Weekly",
	monthly: "Monthly",
	quarterly: "Every 3 months",
	yearly: "Yearly",
};
const REMIND = [0, 1, 3, 5, 7];

const inAWeek = () => addDays(appToday(), 7);

export function draftFrom(sub: Subscription): SubscriptionDraft {
	const digits = minorDigits(sub.currency);
	return {
		name: sub.name,
		brand: sub.brand,
		amountText: (sub.amountMinor / 10 ** digits).toFixed(digits),
		amountVaries: sub.amountVaries,
		cycle: sub.cycle,
		nextDue: sub.nextDue,
		remindDays: sub.remindDays,
		categoryId: sub.categoryId,
	};
}

interface SheetProps {
	open: boolean;
	onClose: () => void;
	/** Editing an existing one, or starting from a suggestion. */
	editing?: Subscription;
	start?: Partial<SubscriptionDraft>;
}

/** Add or edit a subscription: pick a known service (or type your own), then the details. */
export function SubscriptionSheet({
	open,
	onClose,
	editing,
	start,
}: SheetProps) {
	return (
		<Sheet
			open={open}
			onClose={onClose}
			title={editing ? t("Edit subscription") : t("Add a subscription")}
		>
			{open && (
				<SubscriptionForm onDone={onClose} editing={editing} start={start} />
			)}
		</Sheet>
	);
}

function SubscriptionForm({
	onDone,
	editing,
	start,
}: {
	onDone: () => void;
	editing?: Subscription;
	start?: Partial<SubscriptionDraft>;
}) {
	const queryClient = useQueryClient();
	const { data: categories = [] } = useQuery(categoriesQuery);
	const { data: summary } = useQuery(summaryQuery);
	const currency = editing?.currency ?? summary?.homeCurrency ?? "MYR";
	const slugId = (slug: string) =>
		categories.find((c) => c.slug === slug)?.id ?? "";
	const [picking, setPicking] = useState(!editing && !start?.name);
	const [d, setD] = useState<SubscriptionDraft>(() =>
		editing
			? draftFrom(editing)
			: {
					name: "",
					brand: null,
					amountText: "",
					amountVaries: false,
					cycle: "monthly",
					nextDue: inAWeek(),
					remindDays: 3,
					categoryId: "",
					...start,
				},
	);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const patch = (p: Partial<SubscriptionDraft>) =>
		setD((x) => ({ ...x, ...p }));
	const categoryId = d.categoryId || slugId("subscriptions");

	function pick(key: string | null, typedName = "") {
		const brand = SUBSCRIPTION_BRANDS.find((b) => b.key === key);
		patch(
			brand
				? {
						name: brand.name,
						brand: brand.key,
						categoryId: slugId(brand.slug),
						amountVaries: brand.slug === "bills",
					}
				: { name: typedName, brand: null },
		);
		setPicking(false);
	}

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		const amount = parseAmount(d.amountText);
		if (!d.name.trim()) return setError(t("Name it"));
		if (!(amount > 0)) return setError(t("Add the amount"));
		setPending(true);
		setError(null);
		const input = {
			name: d.name.trim(),
			brand: d.brand,
			amountMinor: toMinor(amount, currency),
			currency,
			amountVaries: d.amountVaries,
			cycle: d.cycle,
			nextDue: d.nextDue,
			remindDays: d.remindDays,
			categoryId,
		};
		try {
			if (editing) await subscriptionsApi.update(editing.id, input);
			else await subscriptionsApi.create(input);
			await refreshSubscriptions(queryClient);
			buzz("success");
			toast(
				editing
					? t("Saved your changes.")
					: t("{name} added. You'll get a reminder before each payment.", {
							name: input.name,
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

	if (picking) return <BrandPicker onPick={pick} />;

	return (
		<form onSubmit={onSubmit} className="space-y-5">
			<div className="flex items-center gap-3">
				<BrandTile sub={{ brand: d.brand, name: d.name || "?" }} size="lg" />
				<Field
					label={t("Name")}
					value={d.name}
					maxLength={60}
					onChange={(e) => patch({ name: e.target.value })}
					className="min-w-0 flex-1"
					data-autofocus={d.name ? undefined : true}
				/>
			</div>
			<Field
				label={d.amountVaries ? t("Usual amount") : t("Amount")}
				inputMode="decimal"
				adornment={currency}
				value={d.amountText}
				data-autofocus={d.name ? true : undefined}
				onChange={(e) =>
					patch({ amountText: e.target.value.replace(/[^\d.,]/g, "") })
				}
			/>
			<label className="flex items-center gap-3 font-medium">
				<input
					type="checkbox"
					checked={d.amountVaries}
					onChange={(e) => patch({ amountVaries: e.target.checked })}
					className="size-5 shrink-0 accent-(--accent)"
				/>
				{t("The amount changes each time (like electricity)")}
			</label>

			<fieldset className="space-y-2">
				<legend className="mb-1.5 font-semibold">{t("How often")}</legend>
				<div className="flex flex-wrap gap-2">
					{BILLING_CYCLES.map((c) => (
						<Chip
							key={c}
							on={d.cycle === c}
							onClick={() => patch({ cycle: c })}
						>
							{t(CYCLES[c])}
						</Chip>
					))}
				</div>
			</fieldset>

			<Field
				label={t("Next payment")}
				type="date"
				value={d.nextDue}
				onChange={(e) => patch({ nextDue: e.target.value })}
			/>

			<fieldset className="space-y-2">
				<legend className="mb-1.5 font-semibold">{t("Remind me")}</legend>
				<div className="flex flex-wrap gap-2">
					{REMIND.map((n) => (
						<Chip
							key={n}
							on={d.remindDays === n}
							onClick={() => patch({ remindDays: n })}
						>
							{n === 0
								? t("On the day")
								: n === 1
									? t("1 day before")
									: t("{n} days before", { n })}
						</Chip>
					))}
				</div>
			</fieldset>

			<label className="block space-y-1.5">
				<span className="block font-semibold">{t("Category")}</span>
				<select
					value={categoryId}
					onChange={(e) => patch({ categoryId: e.target.value })}
					className="h-13 w-full rounded-tile border border-line bg-surface px-4 text-[1.02rem] outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-4 focus:ring-accent/15"
				>
					{categories.map((c) => (
						<option key={c.id} value={c.id}>
							{t(c.name)}
						</option>
					))}
				</select>
			</label>

			<MaybeAlert tone="error" message={error} />
			<SubmitButton pending={pending} pendingLabel={t("Saving…")}>
				{editing ? t("Save changes") : t("Add subscription")}
			</SubmitButton>
			{!editing && (
				<button
					type="button"
					onClick={() => setPicking(true)}
					className="h-11 w-full font-medium text-ink-soft hover:text-ink"
				>
					{t("Pick a different service")}
				</button>
			)}
			{editing && (
				<button
					type="button"
					onClick={() =>
						void subscriptionsApi
							.cancel(editing.id)
							.then(() => refreshSubscriptions(queryClient))
							.then(() => {
								toast(
									t("{name} cancelled. It's no longer kept aside.", {
										name: editing.name,
									}),
									{
										label: t("Undo"),
										run: () =>
											void subscriptionsApi
												.restore(editing.id)
												.then(() => refreshSubscriptions(queryClient)),
									},
								);
								onDone();
							})
							.catch(() => setError(t("Couldn't save. Try again.")))
					}
					className="h-11 w-full font-medium text-ink-soft hover:text-over"
				>
					{t("I cancelled it")}
				</button>
			)}
			{editing && (
				<RemoveSubscription sub={editing} variant="sheet" onRemoved={onDone} />
			)}
		</form>
	);
}

function Chip({
	on,
	onClick,
	children,
}: {
	on: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			aria-pressed={on}
			onClick={onClick}
			className={cn(
				"h-10 rounded-full px-4 text-[0.92rem] font-semibold transition-colors",
				on
					? "bg-accent-soft text-accent ring-1 ring-accent ring-inset"
					: "bg-surface-2 text-ink-soft hover:text-ink",
			)}
		>
			{children}
		</button>
	);
}

/**
 * Pick a service: search by name, or browse by kind. Logos where the brand offers one.
 * "Something else" is always first, for anything not listed.
 */
function BrandPicker({
	onPick,
}: {
	onPick: (key: string | null, typedName?: string) => void;
}) {
	const [query, setQuery] = useState("");
	const q = query.trim().toLowerCase();
	const matches = (b: SubscriptionBrand) =>
		!q ||
		b.name.toLowerCase().includes(q) ||
		t(b.name).toLowerCase().includes(q) ||
		b.key.includes(q.replace(/\s+/g, ""));
	const sections = SUBSCRIPTION_GROUPS.map((g) => ({
		...g,
		brands: SUBSCRIPTION_BRANDS.filter((b) => b.group === g.key && matches(b)),
	})).filter((g) => g.brands.length > 0);

	const tile = (b: SubscriptionBrand) => (
		<li key={b.key}>
			<button
				type="button"
				onClick={() => onPick(b.key)}
				className="flex h-full w-full flex-col items-center gap-2 rounded-tile p-3 text-center transition-colors hover:bg-surface-2"
			>
				<BrandTile sub={{ brand: b.key, name: b.name }} />
				<span className="text-[0.82rem] leading-tight font-semibold break-words">
					{t(b.name)}
				</span>
			</button>
		</li>
	);

	return (
		<div className="space-y-4">
			<label className="relative block">
				<span className="sr-only">{t("Search services")}</span>
				<Search
					className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft"
					aria-hidden="true"
				/>
				<input
					type="search"
					data-autofocus
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder={t("Search {n} services", {
						n: SUBSCRIPTION_BRANDS.length,
					})}
					className="h-12 w-full rounded-full bg-surface-2 pr-4 pl-12 text-[1.02rem] outline-none transition-shadow placeholder:text-ink-faint focus:ring-4 focus:ring-accent/15"
				/>
			</label>
			<button
				type="button"
				onClick={() => onPick(null, query.trim())}
				className="flex w-full items-center gap-3 rounded-tile bg-surface-2 p-3 text-left transition-colors hover:bg-accent-soft"
			>
				<span className="grid size-12 shrink-0 place-items-center rounded-[28%] bg-accent-soft text-accent">
					<Plus className="size-6" aria-hidden="true" />
				</span>
				<span>
					<span className="block font-semibold">{t("Something else")}</span>
					<span className="block text-[0.85rem] text-ink-soft">
						{q
							? t('Add "{name}" yourself', { name: query.trim() })
							: t("Anything you pay again and again")}
					</span>
				</span>
			</button>
			{sections.length === 0 ? (
				<p className="text-center text-ink-soft">
					{t("Not in the list. Add it as something else.")}
				</p>
			) : (
				sections.map((g) => (
					<section key={g.key} aria-labelledby={`group-${g.key}`}>
						<h3
							id={`group-${g.key}`}
							className="mb-1 font-sans text-[0.85rem] font-semibold text-ink-soft"
						>
							{t(g.name)}
						</h3>
						<ul className="-mx-1 grid grid-cols-3 gap-1 sm:grid-cols-4">
							{g.brands.map(tile)}
						</ul>
					</section>
				))
			)}
		</div>
	);
}
