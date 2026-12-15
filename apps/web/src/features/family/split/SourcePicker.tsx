import { formatMinor } from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { Camera, PencilLine, ReceiptText } from "lucide-react";
import { motion } from "motion/react";
import { t } from "@/i18n";
import { type ReceiptChoice, splitReceiptsQuery } from "@/lib/family-api";
import { formatDay } from "@/lib/time";

/** Where the bill comes from: a new photo, a receipt Spendid already read, or typing it. */
export function SourcePicker({
	onSnap,
	onPick,
	onManual,
}: {
	onSnap: () => void;
	onPick: (receipt: ReceiptChoice) => void;
	onManual: () => void;
}) {
	const { data = [], isPending } = useQuery(splitReceiptsQuery);
	const tile =
		"flex w-full items-center gap-4 rounded-panel bg-surface p-4 text-left shadow-lift transition-colors hover:bg-surface-2/60";
	return (
		<div className="space-y-6">
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<motion.button
					type="button"
					whileTap={{ scale: 0.97 }}
					onClick={onSnap}
					className={tile}
				>
					<span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-white">
						<Camera className="size-6" aria-hidden="true" />
					</span>
					<span>
						<span className="block text-[1.05rem] font-semibold">
							{t("Snap the bill")}
						</span>
						<span className="block text-[0.92rem] text-ink-soft">
							{t("Spendid reads every line for you.")}
						</span>
					</span>
				</motion.button>
				<button type="button" onClick={onManual} className={tile}>
					<span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
						<PencilLine className="size-6" aria-hidden="true" />
					</span>
					<span>
						<span className="block text-[1.05rem] font-semibold">
							{t("Type it in")}
						</span>
						<span className="block text-[0.92rem] text-ink-soft">
							{t("Add the items yourself.")}
						</span>
					</span>
				</button>
			</div>
			<section aria-labelledby="recent-receipts" className="space-y-2.5">
				<h2
					id="recent-receipts"
					className="px-1 text-[1.2rem] leading-tight font-semibold tracking-[-0.01em]"
				>
					{t("Or use a recent receipt")}
				</h2>
				{isPending ? (
					<div className="h-24 animate-pulse rounded-panel bg-surface-2" />
				) : data.length === 0 ? (
					<p className="rounded-panel bg-surface p-5 text-ink-soft shadow-lift">
						{t("Receipts you snap show up here with their items.")}
					</p>
				) : (
					<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
						{data.map((r) => (
							<li key={r.id}>
								<button
									type="button"
									onClick={() => onPick(r)}
									className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60"
								>
									<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
										<ReceiptText className="size-5" aria-hidden="true" />
									</span>
									<span className="min-w-0 flex-1">
										<span className="block font-medium break-words">
											{r.merchant}
										</span>
										<span className="block text-[0.92rem] text-ink-soft">
											{t("{n} items", { n: r.items.length })}
											{r.date
												? `, ${formatDay(r.date, { day: "numeric", month: "short" })}`
												: ""}
										</span>
									</span>
									<span data-money className="num shrink-0 font-semibold">
										{formatMinor(r.totalMinor, r.currency)}
									</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
