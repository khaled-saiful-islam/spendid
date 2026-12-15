import { formatMinor, LEVEL_INFO, type SharedView } from "@spendid/shared";
import {
	EyeOff,
	PauseCircle,
	ReceiptText,
	TrendingDown,
	TrendingUp,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { CategoryIcon, tintColor } from "@/components/money/CategoryIcon";
import { Sheet } from "@/components/ui/Sheet";
import { t } from "@/i18n";
import { receiptImageUrl } from "@/lib/family-api";
import { cycleDates } from "@/lib/period-words";
import { appToday, formatMoment } from "@/lib/time";

const day = (iso: string) =>
	formatMoment(iso, {
		weekday: "short",
		day: "numeric",
		month: "short",
	});

function Month({ view }: { view: SharedView }) {
	const m = view.month;
	if (!m) return null;
	const diff = m.spentMinor - m.lastMonthMinor;
	const Trend = diff > 0 ? TrendingUp : TrendingDown;
	return (
		<div className="rounded-panel bg-surface p-5 shadow-lift">
			<p className="text-[0.95rem] font-medium text-ink-soft">
				{m.kind === "cycle"
					? t("Spent this cycle ({dates})", {
							dates: cycleDates(m.from, m.to, appToday()),
						})
					: t("Spent this month")}
			</p>
			<p
				data-money
				className="num mt-1 text-[clamp(2.2rem,9vw,2.8rem)] leading-[1.05] font-bold tracking-[-0.03em]"
			>
				{formatMinor(m.spentMinor, view.currency)}
			</p>
			<p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.92rem] text-ink-soft">
				<span>
					{m.count === 1 ? t("1 expense") : t("{n} expenses", { n: m.count })}
				</span>
				{m.lastMonthMinor > 0 && (
					<span data-money className="inline-flex items-center gap-1">
						<Trend className="size-4 shrink-0" aria-hidden="true" />
						{t(
							m.beforeKind === "cycle"
								? diff > 0
									? "{amount} more than all of last cycle"
									: "{amount} less than all of last cycle"
								: diff > 0
									? "{amount} more than all of last month"
									: "{amount} less than all of last month",
							{
								amount: formatMinor(Math.abs(diff), view.currency),
							},
						)}
					</span>
				)}
			</p>
		</div>
	);
}

function Categories({ view }: { view: SharedView }) {
	const reduce = useReducedMotion();
	const list = view.categories;
	if (!list) return null;
	if (list.length === 0)
		return (
			<p className="rounded-panel bg-surface p-5 text-ink-soft shadow-lift">
				{view.month?.kind === "cycle"
					? t("No spending this cycle yet.")
					: t("No spending this month yet.")}
			</p>
		);
	const max = Math.max(...list.map((c) => c.spentMinor), 1);
	return (
		<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
			{list.map((c, i) => (
				<li key={c.name} className="flex items-center gap-3 px-4 py-3">
					<CategoryIcon icon={c.icon} tint={c.tint} />
					<span className="min-w-0 flex-1">
						<span className="flex flex-wrap justify-between gap-x-3">
							<span className="font-medium break-words">{t(c.name)}</span>
							<span data-money className="num font-semibold">
								{formatMinor(c.spentMinor, view.currency)}
							</span>
						</span>
						<span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2">
							<motion.span
								className="block h-full rounded-full"
								style={{ backgroundColor: tintColor(c.tint) }}
								initial={{
									width: reduce ? `${(c.spentMinor / max) * 100}%` : 0,
								}}
								animate={{ width: `${(c.spentMinor / max) * 100}%` }}
								transition={{
									delay: i * 0.05,
									type: "spring",
									stiffness: 80,
									damping: 18,
								}}
							/>
						</span>
					</span>
				</li>
			))}
		</ul>
	);
}

function Expenses({
	view,
	ownerId,
}: {
	view: SharedView;
	ownerId: string | null;
}) {
	const [receipt, setReceipt] = useState<string | null>(null);
	const list = view.expenses;
	if (!list) return null;
	if (list.length === 0)
		return (
			<p className="rounded-panel bg-surface p-5 text-ink-soft shadow-lift">
				{t("No expenses yet.")}
			</p>
		);
	return (
		<>
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{list.map((e) => (
					<li key={e.id} className="flex items-center gap-3 px-4 py-3">
						<CategoryIcon icon={e.icon} tint={e.tint} />
						<span className="min-w-0 flex-1">
							<span className="block font-medium break-words">
								{e.merchant ?? t(e.category)}
							</span>
							<span className="block text-[0.85rem] text-ink-soft">
								{t(e.category)}, {day(e.occurredAt)}
							</span>
						</span>
						{e.receiptId && ownerId && (
							<button
								type="button"
								onClick={() => setReceipt(e.receiptId)}
								className="grid size-11 shrink-0 place-items-center rounded-full text-accent hover:bg-accent-soft"
								aria-label={t("See the receipt for {name}", {
									name: e.merchant ?? e.category,
								})}
							>
								<ReceiptText className="size-5" aria-hidden="true" />
							</button>
						)}
						{e.receiptId && !ownerId && (
							<ReceiptText
								className="size-5 shrink-0 text-accent"
								aria-label={t("Receipt shared")}
							/>
						)}
						<span data-money className="num shrink-0 font-semibold">
							{formatMinor(-e.amountMinor, view.currency)}
						</span>
					</li>
				))}
			</ul>
			<Sheet
				open={receipt !== null}
				onClose={() => setReceipt(null)}
				title={t("Receipt")}
			>
				{receipt && ownerId && (
					<img
						src={receiptImageUrl(ownerId, receipt)}
						alt={t("Receipt for this expense")}
						className="mx-auto max-h-[70dvh] rounded-tile"
					/>
				)}
			</Sheet>
		</>
	);
}

/**
 * One person's money exactly as a grant allows. Used for "what they share with me" and,
 * unchanged, for "what they see of mine" — so the preview is the real thing.
 * `ownerId` enables receipt photos (viewer side only).
 */
export function SharedViewCard({
	view,
	ownerId,
}: {
	view: SharedView;
	ownerId: string | null;
}) {
	if (view.paused)
		return (
			<div className="flex items-start gap-3 rounded-panel bg-surface p-5 shadow-lift">
				<PauseCircle
					className="size-7 shrink-0 text-ink-soft"
					aria-hidden="true"
				/>
				<p className="text-ink-soft">
					{t(
						"Sharing is paused, so nothing is visible right now. It comes back the moment it's turned on again.",
					)}
				</p>
			</div>
		);
	if (view.level === "none")
		return (
			<div className="flex items-start gap-3 rounded-panel bg-surface p-5 shadow-lift">
				<EyeOff className="size-7 shrink-0 text-ink-soft" aria-hidden="true" />
				<p className="text-ink-soft">
					{t(
						"{name} shares nothing about their spending with you. You're still in each other's circle, and can save in family jars together.",
						{ name: view.ownerName.split(/\s+/)[0] ?? view.ownerName },
					)}
				</p>
			</div>
		);
	return (
		<div className="space-y-5">
			<span className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-[0.85rem] font-semibold text-accent">
				{t(LEVEL_INFO[view.level].label)}
			</span>
			<Month view={view} />
			{view.categories && (
				<section className="space-y-2.5">
					<h3 className="px-1 text-[1.2rem] leading-tight font-semibold tracking-[-0.01em]">
						{t("By category")}
					</h3>
					<Categories view={view} />
				</section>
			)}
			{view.expenses && (
				<section className="space-y-2.5">
					<h3 className="px-1 text-[1.2rem] leading-tight font-semibold tracking-[-0.01em]">
						{t("Latest expenses")}
					</h3>
					<Expenses view={view} ownerId={ownerId} />
				</section>
			)}
		</div>
	);
}
