import {
	formatMinor,
	parseAmount,
	toMinor,
	WISH_COOLDOWN_HOURS,
	type Wish,
} from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { Clock, ExternalLink, PiggyBank, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type FormEvent, useEffect, useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { Field } from "@/components/form/Field";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonClass } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { delightApi, wishesQuery } from "@/lib/delight-api";
import { ApiError } from "@/lib/http";
import { capture } from "../capture/capture-store";
import { currencySymbol } from "../onboarding/options";

const COOL_MS = WISH_COOLDOWN_HOURS * 3_600_000;

/** Re-render every minute so countdowns move. */
function useNow(): number {
	const [now, setNow] = useState(Date.now());
	useEffect(() => {
		const t = setInterval(() => setNow(Date.now()), 60_000);
		return () => clearInterval(t);
	}, []);
	return now;
}

/** A ring that fills as the 48 hours pass, with the hours left inside. */
function CooldownRing({ wish, now }: { wish: Wish; now: number }) {
	const left = Math.max(0, new Date(wish.coolUntil).getTime() - now);
	const done = 1 - left / COOL_MS;
	const r = 22;
	const c = 2 * Math.PI * r;
	return (
		<div className="relative grid size-16 shrink-0 place-items-center">
			<svg
				viewBox="0 0 56 56"
				className="absolute inset-0 -rotate-90"
				aria-hidden="true"
			>
				<circle
					cx="28"
					cy="28"
					r={r}
					fill="none"
					stroke="var(--surface-2)"
					strokeWidth="6"
				/>
				<motion.circle
					cx="28"
					cy="28"
					r={r}
					fill="none"
					stroke={left === 0 ? "var(--safe)" : "var(--accent)"}
					strokeWidth="6"
					strokeLinecap="round"
					strokeDasharray={c}
					initial={{ strokeDashoffset: c }}
					animate={{ strokeDashoffset: c * (1 - done) }}
					transition={{ duration: 1 }}
				/>
			</svg>
			<span className="num text-center text-[0.8rem] leading-tight font-semibold">
				{left === 0
					? t("Ready")
					: `${Math.min(WISH_COOLDOWN_HOURS, Math.ceil(left / 3_600_000))} h`}
			</span>
		</div>
	);
}

function AddWish({
	open,
	onClose,
	currency,
}: {
	open: boolean;
	onClose: () => void;
	currency: string;
}) {
	const queryClient = useQueryClient();
	const [name, setName] = useState("");
	const [price, setPrice] = useState("");
	const [link, setLink] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	async function onSubmit(e: FormEvent) {
		e.preventDefault();
		const amount = parseAmount(price);
		if (!name.trim()) return setError(t("What do you want to buy?"));
		if (!(amount > 0)) return setError(t("Add the price."));
		setPending(true);
		setError(null);
		try {
			await delightApi.addWish({
				name: name.trim(),
				priceMinor: toMinor(amount, currency),
				currency,
				link: link.trim() || null,
			});
			await queryClient.invalidateQueries({ queryKey: wishesQuery.queryKey });
			toast(
				t("{name} is waiting. Decide in {n} hours.", {
					name: name.trim(),
					n: WISH_COOLDOWN_HOURS,
				}),
			);
			setName("");
			setPrice("");
			setLink("");
			onClose();
		} catch (err) {
			setError(
				err instanceof ApiError ? err.message : t("Couldn't save. Try again."),
			);
		}
		setPending(false);
	}

	return (
		<Sheet open={open} onClose={onClose} title={t("Want something?")}>
			<form onSubmit={onSubmit} className="space-y-4" noValidate>
				<p className="text-ink-soft">
					{t(
						"Park it here for {n} hours. If you still want it then, buy it with a clear head.",
						{ n: WISH_COOLDOWN_HOURS },
					)}
				</p>
				<Field
					label={t("What is it?")}
					data-autofocus
					value={name}
					maxLength={80}
					placeholder={t("Noise-cancelling headphones")}
					onChange={(e) => setName(e.target.value)}
				/>
				<Field
					label={t("Price")}
					inputMode="decimal"
					adornment={currencySymbol(currency)}
					value={price}
					onChange={(e) => setPrice(e.target.value.replace(/[^\d.,]/g, ""))}
				/>
				<Field
					label={t("Link (optional)")}
					type="url"
					value={link}
					placeholder={t("https://")}
					onChange={(e) => setLink(e.target.value)}
				/>
				<MaybeAlert tone="error" message={error} />
				<SubmitButton pending={pending}>
					{t("Start the {n}-hour wait", { n: WISH_COOLDOWN_HOURS })}
				</SubmitButton>
			</form>
		</Sheet>
	);
}

/** Impulse pause: wishes wait 48 hours; skipping them adds up as money saved. */
export function ImpulsePause() {
	const queryClient = useQueryClient();
	const { data } = useQuery(wishesQuery);
	const now = useNow();
	const [adding, setAdding] = useState(false);
	if (!data)
		return <div className="h-40 animate-pulse rounded-panel bg-surface-2" />;
	const money = (minor: number, cur = data.currency) => formatMinor(minor, cur);

	async function decide(w: Wish, decision: "bought" | "skipped") {
		try {
			await delightApi.decide(w.id, decision);
			await queryClient.invalidateQueries({ queryKey: wishesQuery.queryKey });
			if (decision === "skipped") {
				if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
					void confetti({
						particleCount: 70,
						spread: 60,
						origin: { y: 0.7 },
						colors: ["#16A34A", "#2563EB"],
					});
				toast(
					t("Skipped. {amount} stays with you.", {
						amount: money(w.priceMinor, w.currency),
					}),
				);
			} else {
				capture.openTypeWith({
					merchant: w.name,
					amountMinor: w.priceMinor,
					currency: w.currency,
				});
			}
		} catch {
			toast(t("Couldn't save. Try again."));
		}
	}

	return (
		<section aria-labelledby="pause-heading" className="space-y-3">
			<SectionHeader
				id="pause-heading"
				title={t("Wait before you buy")}
				sub={t("48 hours to be sure, and what skipping saves")}
				action={
					<button
						type="button"
						onClick={() => setAdding(true)}
						className="inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
					>
						<Plus className="size-4" aria-hidden="true" /> {t("Add a want")}
					</button>
				}
			/>
			{data.savedMinor > 0 && (
				<p
					data-money
					className="inline-flex items-center gap-2 rounded-full bg-safe/12 px-4 py-2 text-[0.92rem] font-semibold text-safe"
				>
					<PiggyBank className="size-4" aria-hidden="true" />{" "}
					{t("{amount} not spent thanks to waiting", {
						amount: money(data.savedMinor),
					})}
				</p>
			)}
			{data.waiting.length === 0 ? (
				<p className="rounded-panel bg-surface p-5 text-[0.95rem] text-ink-soft shadow-lift">
					{t(
						"Tempted by something? Add it here and wait {n} hours. You'll see what it costs in hours of work, and most urges pass.",
						{ n: WISH_COOLDOWN_HOURS },
					)}
				</p>
			) : (
				<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
					<AnimatePresence initial={false}>
						{data.waiting.map((w) => {
							const ready = new Date(w.coolUntil).getTime() <= now;
							return (
								<motion.li
									key={w.id}
									layout
									initial={{ opacity: 0, y: 10 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, x: -40 }}
									className="flex flex-wrap items-center gap-4 px-4 py-4"
								>
									<CooldownRing wish={w} now={now} />
									<div className="min-w-0 flex-1">
										<p className="flex flex-wrap items-center gap-x-1 font-medium break-words">
											{w.name}
											{w.link && (
												<a
													href={w.link}
													target="_blank"
													rel="noopener noreferrer"
													className="-my-2 inline-grid size-10 place-items-center rounded-full text-accent hover:bg-accent-soft"
													aria-label={t("Open the link for {name}", {
														name: w.name,
													})}
												>
													<ExternalLink className="size-4" aria-hidden="true" />
												</a>
											)}
										</p>
										<p data-money className="num text-[1.05rem] font-semibold">
											{money(w.priceMinor, w.currency)}
										</p>
										{w.hoursOfWork !== null && (
											<p className="inline-flex items-center gap-1.5 text-[0.92rem] text-ink-soft">
												<Clock className="size-3.5" aria-hidden="true" />{" "}
												{t("About {n} hours of work", { n: w.hoursOfWork })}
											</p>
										)}
									</div>
									<div className="flex w-full flex-wrap gap-2 sm:w-auto">
										{ready ? (
											<>
												<button
													type="button"
													onClick={() => void decide(w, "skipped")}
													className={buttonClass("coin", "md")}
												>
													{t("Skip it")}
												</button>
												<button
													type="button"
													onClick={() => void decide(w, "bought")}
													className="inline-flex h-11 items-center justify-center rounded-full bg-surface-2 px-5 text-[0.95rem] font-semibold transition-colors hover:bg-plum-100 dark:hover:bg-plum-700"
												>
													{t("Still want it")}
												</button>
											</>
										) : (
											<button
												type="button"
												onClick={() => void decide(w, "skipped")}
												className="inline-flex h-11 items-center justify-center rounded-full bg-surface-2 px-5 text-[0.95rem] font-semibold transition-colors hover:bg-plum-100 dark:hover:bg-plum-700"
											>
												{t("Skip now")}
											</button>
										)}
									</div>
								</motion.li>
							);
						})}
					</AnimatePresence>
				</ul>
			)}
			{data.decided.length > 0 && (
				<details className="rounded-panel bg-surface px-4 py-3 shadow-lift">
					<summary className="flex min-h-8 cursor-pointer items-center font-medium">
						{t("Earlier decisions")}
					</summary>
					<ul className="mt-2 divide-y divide-line">
						{data.decided.map((w) => (
							<li
								key={w.id}
								className="flex flex-wrap justify-between gap-x-4 py-2"
							>
								<span className="break-words">{w.name}</span>
								<span
									data-money={w.decision === "skipped" ? true : undefined}
									className={
										w.decision === "skipped"
											? "font-semibold text-safe"
											: "text-ink-soft"
									}
								>
									{w.decision === "skipped"
										? t("Skipped, {amount} kept", {
												amount: money(w.priceMinor, w.currency),
											})
										: t("Bought")}
								</span>
							</li>
						))}
					</ul>
				</details>
			)}
			<AddWish
				open={adding}
				onClose={() => setAdding(false)}
				currency={data.currency}
			/>
		</section>
	);
}
