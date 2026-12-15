import {
	type Category,
	formatMinor,
	MAX_OWN_CATEGORIES,
} from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { CategoryIcon, tintColor } from "@/components/money/CategoryIcon";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { categoriesQuery, summaryQuery } from "@/lib/money-api";
import { CategorySheet } from "./CategorySheet";

const KIND_LABEL: Record<Category["kind"], string> = {
	need: "Need",
	want: "Want",
	saving: "Saving",
};
const KIND_COLOR: Record<Category["kind"], string> = {
	need: "var(--chart-1)",
	want: "var(--chart-2)",
	saving: "var(--safe)",
};
const KINDS: Category["kind"][] = ["need", "want", "saving"];

type Money = (m: number) => string;

/** The person's own categories (editable) above the built-in set everyone shares. */
export function CategoriesPage() {
	const { data: categories = [], isPending } = useQuery(categoriesQuery);
	const { data: summary } = useQuery(summaryQuery);
	const [editing, setEditing] = useState<Category | null>(null);
	const [adding, setAdding] = useState(false);
	const spent = new Map(
		summary?.byCategory.map((c) => [c.categoryId, c.spentMinor]) ?? [],
	);
	const spentOn = (c: Category) => spent.get(c.id) ?? 0;
	const byUse = (a: Category, b: Category) => spentOn(b) - spentOn(a);
	const own = categories.filter((c) => c.own).sort(byUse);
	const builtIn = categories.filter((c) => !c.own).sort(byUse);
	const full = own.length >= MAX_OWN_CATEGORIES;
	const top = Math.max(1, ...categories.map(spentOn));
	const money: Money = (m) => formatMinor(m, summary?.homeCurrency ?? "MYR");

	return (
		<div className="space-y-6">
			<Link
				to="/app/plan"
				className="-mb-2 -ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-full pr-3 pl-1 font-medium text-accent hover:bg-accent-soft"
			>
				<ChevronLeft className="size-5" aria-hidden="true" />
				{t("Plan")}
			</Link>
			<PageHeader
				title={t("Categories")}
				sub={t("Add your own on top of the built-in set")}
			/>

			{summary && summary.monthSpentMinor > 0 && (
				<KindSplit
					categories={categories}
					spentOn={spentOn}
					cycle={summary.period.kind === "cycle"}
					money={money}
				/>
			)}

			<section aria-labelledby="own-title" className="space-y-2.5">
				<SectionHeader
					id="own-title"
					title={t("Yours")}
					sub={
						own.length > 0
							? t("{n} of {max}", { n: own.length, max: MAX_OWN_CATEGORIES })
							: undefined
					}
				/>
				<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
					{own.map((c) => (
						<li key={c.id}>
							<button
								type="button"
								onClick={() => setEditing(c)}
								className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2/60"
							>
								<RowBody c={c} minor={spentOn(c)} top={top} money={money} />
								<ChevronRight
									className="size-4 shrink-0 text-ink-faint"
									aria-hidden="true"
								/>
							</button>
						</li>
					))}
					<li>
						<button
							type="button"
							onClick={() => setAdding(true)}
							disabled={full || isPending}
							className="flex w-full items-center gap-3 px-4 py-3 text-left text-accent hover:bg-surface-2/60 disabled:text-ink-faint"
						>
							<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft">
								<Plus className="size-5" aria-hidden="true" />
							</span>
							<span className="min-w-0 flex-1">
								<span className="block font-medium">{t("New category")}</span>
								{own.length === 0 && (
									<span className="block text-[0.84rem] text-ink-soft">
										{t(
											"Pet care, side hustle, wedding fund: name it your way.",
										)}
									</span>
								)}
								{full && (
									<span className="block text-[0.84rem] text-ink-soft">
										{t("You've reached {max}. Delete one to add another.", {
											max: MAX_OWN_CATEGORIES,
										})}
									</span>
								)}
							</span>
						</button>
					</li>
				</ul>
			</section>

			<section aria-labelledby="builtin-title" className="space-y-2.5">
				<SectionHeader
					id="builtin-title"
					title={t("Built in")}
					sub={t("The same for everyone, so they can't be changed.")}
				/>
				<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
					{builtIn.map((c) => (
						<li key={c.id} className="flex items-center gap-3 px-4 py-3">
							<RowBody c={c} minor={spentOn(c)} top={top} money={money} />
						</li>
					))}
				</ul>
			</section>

			<CategorySheet
				open={adding || editing !== null}
				category={editing}
				onClose={() => {
					setAdding(false);
					setEditing(null);
				}}
			/>
		</div>
	);
}

/** Icon, name and kind, this period's spend, and a bar against the biggest category. */
function RowBody({
	c,
	minor,
	top,
	money,
}: {
	c: Category;
	minor: number;
	top: number;
	money: Money;
}) {
	return (
		<>
			<CategoryIcon icon={c.icon} tint={c.tint} />
			<span className="min-w-0 flex-1">
				<span className="flex items-baseline justify-between gap-3">
					<span className="min-w-0 font-medium break-words text-ink">
						{c.name}
					</span>
					<span
						data-money
						className={cn(
							"num shrink-0 text-[0.92rem]",
							minor > 0 ? "font-semibold text-ink" : "text-ink-faint",
						)}
					>
						{minor > 0 ? money(minor) : "–"}
					</span>
				</span>
				<span className="mt-1.5 flex items-center gap-2.5">
					<span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
						<span
							className="block h-full rounded-full"
							style={{
								width: `${(minor / top) * 100}%`,
								backgroundColor: tintColor(c.tint),
							}}
						/>
					</span>
					<span className="w-12 shrink-0 text-right text-[0.75rem] text-ink-soft">
						{t(KIND_LABEL[c.kind])}
					</span>
				</span>
			</span>
		</>
	);
}

/** This period's spending split into needs, wants and saving, from each category's kind. */
function KindSplit({
	categories,
	spentOn,
	cycle,
	money,
}: {
	categories: Category[];
	spentOn: (c: Category) => number;
	cycle: boolean;
	money: Money;
}) {
	const parts = KINDS.map((kind) => ({
		kind,
		minor: categories
			.filter((c) => c.kind === kind)
			.reduce((n, c) => n + spentOn(c), 0),
	})).filter((p) => p.minor > 0);
	// Shares of what the kinds add up to, so the bar and the percentages always make 100%.
	const sum = parts.reduce((n, p) => n + p.minor, 0) || 1;
	const used = categories.filter((c) => spentOn(c) > 0).length;
	return (
		<section
			aria-labelledby="kind-title"
			className="rounded-panel bg-surface p-5 shadow-lift"
		>
			<div className="flex items-baseline justify-between gap-3">
				<h2 id="kind-title" className="text-[1.05rem] font-semibold">
					{cycle ? t("This cycle by kind") : t("This month by kind")}
				</h2>
				<span className="shrink-0 text-[0.85rem] text-ink-soft">
					{t(used === 1 ? "1 category used" : "{n} categories used", {
						n: used,
					})}
				</span>
			</div>
			<div
				className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full"
				aria-hidden="true"
			>
				{parts.map((p) => (
					<span
						key={p.kind}
						className="h-full first:rounded-l-full last:rounded-r-full"
						style={{
							width: `${(p.minor / sum) * 100}%`,
							backgroundColor: KIND_COLOR[p.kind],
						}}
					/>
				))}
			</div>
			<dl className="mt-4 grid grid-cols-3 gap-3">
				{parts.map((p) => (
					<div
						key={p.kind}
						className="flex min-w-0 flex-col-reverse justify-end"
					>
						<dt className="mt-0.5 flex items-center gap-1.5 text-[0.78rem] text-ink-soft">
							<span
								aria-hidden="true"
								className="size-2 shrink-0 rounded-full"
								style={{ backgroundColor: KIND_COLOR[p.kind] }}
							/>
							{t(KIND_LABEL[p.kind])} · {Math.round((p.minor / sum) * 100)}%
						</dt>
						<dd
							data-money
							className="num text-[1rem] leading-tight font-semibold break-words"
						>
							{money(p.minor)}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
