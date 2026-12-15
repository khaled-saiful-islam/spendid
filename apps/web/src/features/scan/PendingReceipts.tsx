import { formatMinor } from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, LoaderCircle } from "lucide-react";
import { motion } from "motion/react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { pendingReceiptsQuery, receiptImageUrl } from "@/lib/receipts-api";
import { capture } from "../capture/capture-store";

/** Receipts still being read or waiting for a quick check. Hidden when there are none. */
export function PendingReceipts() {
	const { data: receipts = [] } = useQuery(pendingReceiptsQuery);
	if (receipts.length === 0) return null;

	return (
		<motion.section
			initial={{ opacity: 0, y: -8 }}
			animate={{ opacity: 1, y: 0 }}
			aria-labelledby="pending-title"
			className="space-y-2.5"
		>
			<SectionHeader
				id="pending-title"
				title={
					receipts.length === 1
						? t("1 receipt to check")
						: t("{n} receipts to check", { n: receipts.length })
				}
			/>
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{receipts.map((r) => (
					<li key={r.id}>
						<button
							type="button"
							onClick={() => capture.openReceipt(r.id)}
							className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60"
						>
							<img
								src={receiptImageUrl(r.id)}
								alt=""
								className="h-12 w-9 shrink-0 rounded-md border border-line object-cover object-top"
							/>
							<span className="min-w-0 flex-1">
								<span className="block font-medium break-words">
									{r.draft?.merchant ??
										(r.status === "reading" ? t("Reading…") : t("Receipt"))}
								</span>
								<span
									className={
										r.status === "failed"
											? "block text-[0.85rem] text-warn"
											: "block text-[0.85rem] text-ink-soft"
									}
								>
									{r.status === "reading"
										? t("Reading the details")
										: r.status === "failed"
											? t("Couldn't read it, fill it in")
											: t("Ready to check")}
								</span>
							</span>
							{r.status === "reading" ? (
								<LoaderCircle
									className="size-5 shrink-0 animate-spin text-ink-faint"
									aria-hidden="true"
								/>
							) : (
								<span className="flex shrink-0 items-center gap-1">
									{r.draft && (
										<span data-money className="num font-semibold">
											{formatMinor(r.draft.totalMinor, r.draft.currency)}
										</span>
									)}
									<ChevronRight
										className="size-4 text-ink-faint"
										aria-hidden="true"
									/>
								</span>
							)}
						</button>
					</li>
				))}
			</ul>
		</motion.section>
	);
}
