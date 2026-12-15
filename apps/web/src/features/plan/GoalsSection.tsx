import {
	formatMinor,
	type Goal,
	type PeriodKind,
	parseAmount,
	toMinor,
} from "@spendid/shared";
import { useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { Plus } from "lucide-react";
import { motion } from "motion/react";
import { type FormEvent, useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { Field } from "@/components/form/Field";
import { SubmitButton } from "@/components/form/SubmitButton";
import { tintColor } from "@/components/money/CategoryIcon";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { ApiError } from "@/lib/http";
import { moneyApi, refreshMoney } from "@/lib/money-api";
import { periodWords } from "@/lib/period-words";
import { formatDay } from "@/lib/time";
import { currencySymbol } from "../onboarding/options";
import { GoalJar } from "./GoalJar";
import { goalTintKey } from "./goal-tint";

const EMOJIS = ["🎯", "🏝️", "🏠", "🚗", "🎓", "💍", "☂️", "🎁"];

function cheer() {
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	void confetti({
		particleCount: 140,
		spread: 90,
		origin: { y: 0.6 },
		colors: ["#2563EB", "#16A34A", "#F5B53D"],
	});
}

/** Progress with quarter marks, so a step like "past halfway" is easy to see. */
function MilestoneBar({ ratio, color }: { ratio: number; color: string }) {
	return (
		<span className="relative mt-2.5 block h-2 overflow-hidden rounded-full bg-surface-2">
			<motion.span
				className="block h-full rounded-full"
				style={{ backgroundColor: color }}
				initial={{ width: 0 }}
				animate={{ width: `${ratio * 100}%` }}
				transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
			/>
			{[25, 50, 75].map((m) => (
				<span
					key={m}
					aria-hidden="true"
					className="absolute inset-y-0 w-0.5 bg-surface"
					style={{ left: `${m}%` }}
				/>
			))}
		</span>
	);
}

function untilLabel(goal: Goal, cur: string, kind: PeriodKind): string {
	if (goal.savedMinor >= goal.targetMinor) return t("Done! Time to enjoy it.");
	if (!goal.targetDate) return t("No deadline. Add whenever you like.");
	const when = formatDay(goal.targetDate, { month: "short", year: "numeric" });
	return periodWords(kind).goalShare(
		formatMinor(goal.monthlyNeededMinor, cur),
		when,
	);
}

function DepositForm({
	goal,
	cur,
	onDone,
}: {
	goal: Goal;
	cur: string;
	onDone: () => void;
}) {
	const queryClient = useQueryClient();
	const [value, setValue] = useState("");
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string>();
	const quick = [50, 100, 500];

	async function add(amount: number) {
		if (!(amount > 0)) return setError(t("Enter an amount above zero."));
		setError(undefined);
		setPending(true);
		try {
			const updated = await moneyApi.depositGoal(goal.id, toMinor(amount, cur));
			await refreshMoney(queryClient);
			if (
				updated.savedMinor >= updated.targetMinor &&
				goal.savedMinor < goal.targetMinor
			)
				cheer();
			toast(
				t("Added {amount} to {name}.", {
					amount: formatMinor(toMinor(amount, cur), cur),
					name: goal.name,
				}),
			);
			onDone();
		} catch (err) {
			setError(
				err instanceof ApiError ? err.message : t("Couldn't save. Try again."),
			);
		} finally {
			setPending(false);
		}
	}

	return (
		<form
			className="space-y-4"
			onSubmit={(e) => {
				e.preventDefault();
				void add(parseAmount(value));
			}}
		>
			<div className="flex flex-wrap gap-2">
				{quick.map((q) => (
					<button
						key={q}
						type="button"
						onClick={() => void add(q)}
						data-money
						className="num h-11 rounded-full bg-surface-2 px-5 font-semibold transition-colors hover:bg-accent-soft hover:text-accent"
					>
						+{formatMinor(toMinor(q, cur), cur)}
					</button>
				))}
			</div>
			<Field
				label={t("Or another amount")}
				inputMode="decimal"
				data-autofocus
				adornment={currencySymbol(cur)}
				value={value}
				error={error}
				onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ""))}
			/>
			<SubmitButton pending={pending}>
				{t("Add to {name}", { name: goal.name })}
			</SubmitButton>
		</form>
	);
}

function NewGoalForm({
	cur,
	kind,
	onDone,
}: {
	cur: string;
	kind: PeriodKind;
	onDone: () => void;
}) {
	const queryClient = useQueryClient();
	const [name, setName] = useState("");
	const [emoji, setEmoji] = useState("🎯");
	const [target, setTarget] = useState("");
	const [date, setDate] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		const n = parseAmount(target);
		if (!name.trim()) return setError(t("Name your goal."));
		if (!(n > 0)) return setError(t("Set a target above zero."));
		setPending(true);
		try {
			await moneyApi.createGoal({
				name: name.trim(),
				emoji,
				targetMinor: toMinor(n, cur),
				targetDate: date || null,
			});
			await refreshMoney(queryClient);
			toast(t("New goal: {name}.", { name: name.trim() }));
			onDone();
		} catch (err) {
			setPending(false);
			setError(
				err instanceof ApiError ? err.message : t("Couldn't save. Try again."),
			);
		}
	}

	return (
		<form onSubmit={onSubmit} className="space-y-4" noValidate>
			<MaybeAlert tone="error" message={error} />
			<Field
				label={t("What are you saving for?")}
				data-autofocus
				value={name}
				placeholder={t("Holiday, new laptop…")}
				onChange={(e) => setName(e.target.value)}
			/>
			<fieldset>
				<legend className="mb-2 font-semibold">{t("Pick an icon")}</legend>
				<div className="flex flex-wrap gap-2">
					{EMOJIS.map((e) => (
						<button
							key={e}
							type="button"
							aria-pressed={emoji === e}
							onClick={() => setEmoji(e)}
							className={cn(
								"grid size-12 place-items-center rounded-full text-[1.4rem] transition-colors",
								emoji === e
									? "bg-accent-soft ring-2 ring-accent ring-inset"
									: "bg-surface-2 hover:bg-plum-100 dark:hover:bg-plum-700",
							)}
						>
							{e}
						</button>
					))}
				</div>
			</fieldset>
			<Field
				label={t("Target")}
				inputMode="decimal"
				adornment={currencySymbol(cur)}
				value={target}
				onChange={(e) => setTarget(e.target.value.replace(/[^\d.,]/g, ""))}
			/>
			<Field
				label={t("By when? (optional)")}
				type="date"
				value={date}
				hint={
					kind === "cycle"
						? t("With a date, Spendid sets aside enough each cycle.")
						: t("With a date, Spendid sets aside enough each month.")
				}
				onChange={(e) => setDate(e.target.value)}
			/>
			<SubmitButton pending={pending}>{t("Create goal")}</SubmitButton>
		</form>
	);
}

/** Goal jars with "add money" and a new-goal sheet. */
export function GoalsSection({
	goals,
	cur,
	kind,
}: {
	goals: Goal[];
	cur: string;
	/** Goals set money aside per period: a month, or the person's cycle. */
	kind: PeriodKind;
}) {
	const [depositFor, setDepositFor] = useState<Goal | null>(null);
	const [creating, setCreating] = useState(false);

	return (
		<section aria-labelledby="goals-heading" className="space-y-3">
			<SectionHeader
				id="goals-heading"
				title={t("Goals")}
				sub={
					goals.length > 0 ? (
						<span data-money>
							{t("{saved} saved of {target}", {
								saved: formatMinor(
									goals.reduce((s, g) => s + g.savedMinor, 0),
									cur,
								),
								target: formatMinor(
									goals.reduce((s, g) => s + g.targetMinor, 0),
									cur,
								),
							})}
						</span>
					) : undefined
				}
				action={
					<button
						type="button"
						onClick={() => setCreating(true)}
						className="inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
					>
						<Plus className="size-4" aria-hidden="true" /> {t("New goal")}
					</button>
				}
			/>
			{goals.length === 0 ? (
				<button
					type="button"
					onClick={() => setCreating(true)}
					className="w-full rounded-panel bg-surface p-5 text-left shadow-lift transition-colors hover:bg-surface-2/60"
				>
					<span className="flex items-center gap-4">
						<GoalJar ratio={0.35} emoji="🏝️" className="h-20 shrink-0" />
						<span className="min-w-0 flex-1">
							<span className="block font-semibold">
								{t("Saving for something?")}
							</span>
							<span className="block text-[0.92rem] text-ink-soft">
								{t("Make a jar, set a date, and watch it fill.")}
							</span>
							<span className="mt-2 inline-flex items-center gap-1 text-[0.92rem] font-semibold text-accent">
								<Plus className="size-4" aria-hidden="true" />
								{t("New goal")}
							</span>
						</span>
					</span>
				</button>
			) : (
				<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{goals.map((g) => {
						const ratio = Math.min(1, g.savedMinor / g.targetMinor);
						const color = tintColor(goalTintKey(g.id));
						return (
							<li
								key={g.id}
								className="rounded-panel bg-surface p-4 shadow-lift"
							>
								<div className="flex gap-4">
									<GoalJar
										ratio={ratio}
										emoji={g.emoji}
										fill={color}
										className="h-24 shrink-0"
									/>
									<div className="min-w-0 flex-1">
										<p className="text-[1.05rem] leading-tight font-semibold break-words">
											{g.name}
										</p>
										<p data-money className="num mt-1 leading-tight">
											<span className="text-[1.6rem] font-bold tracking-[-0.02em]">
												{Math.round(ratio * 100)}%
											</span>{" "}
											<span className="block text-[0.92rem] text-ink-soft">
												{t("{saved} of {target}", {
													saved: formatMinor(g.savedMinor, cur),
													target: formatMinor(g.targetMinor, cur),
												})}
											</span>
										</p>
										<MilestoneBar ratio={ratio} color={color} />
									</div>
								</div>
								<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
									<span
										data-money
										className="rounded-full bg-surface-2 px-3 py-1 text-[0.82rem] font-medium text-ink-soft"
									>
										{untilLabel(g, cur, kind)}
									</span>
									<button
										type="button"
										onClick={() => setDepositFor(g)}
										className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[0.92rem] font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
									>
										<Plus className="size-4" aria-hidden="true" />{" "}
										{t("Add money")}
									</button>
								</div>
							</li>
						);
					})}
				</ul>
			)}

			<Sheet
				open={depositFor !== null}
				onClose={() => setDepositFor(null)}
				title={t("Add to {name}", { name: depositFor?.name ?? t("goal") })}
			>
				{depositFor && (
					<DepositForm
						goal={depositFor}
						cur={cur}
						onDone={() => setDepositFor(null)}
					/>
				)}
			</Sheet>
			<Sheet
				open={creating}
				onClose={() => setCreating(false)}
				title={t("New goal")}
			>
				<NewGoalForm cur={cur} kind={kind} onDone={() => setCreating(false)} />
			</Sheet>
		</section>
	);
}
