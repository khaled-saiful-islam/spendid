import {
	formatMinor,
	type PeriodKind,
	type TransferPeriod,
} from "@spendid/shared";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { transferHistoryQuery } from "@/lib/money-api";
import { PeriodSheet } from "./PeriodSheet";
import { periodLabel, signedMoney } from "./TransferParts";
import { transferColor } from "./transfer-drafts";
import { comparePeriods } from "./transfer-history";

function PeriodRow({
	period,
	before,
	currency,
	onOpen,
}: {
	period: TransferPeriod;
	before?: TransferPeriod;
	currency: string;
	onOpen: () => void;
}) {
	const { rows, totalChangeMinor } = comparePeriods(period, before);
	const count = period.transfers.length;
	return (
		<li>
			<button
				type="button"
				onClick={onOpen}
				className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-surface-2/60"
			>
				<span className="min-w-0 flex-1">
					<span className="flex items-baseline justify-between gap-3">
						<span className="truncate font-medium">{periodLabel(period)}</span>
						<span data-money className="num shrink-0 font-semibold">
							{formatMinor(period.totalMinor, currency)}
						</span>
					</span>
					<span className="mt-0.5 flex items-baseline justify-between gap-3 text-[0.84rem] text-ink-soft">
						<span>
							{count === 0
								? t("No transfers")
								: count === 1
									? t("1 transfer")
									: t("{n} transfers", { n: count })}
						</span>
						{totalChangeMinor !== null && totalChangeMinor !== 0 && (
							<span data-money className="num shrink-0">
								{t("{change} on the one before", {
									change: signedMoney(totalChangeMinor, currency),
								})}
							</span>
						)}
					</span>
					{rows.length > 0 && (
						<span className="mt-2.5 block space-y-1.5">
							{rows.map((r, i) => (
								<span
									key={r.id}
									className="flex items-center gap-2 text-[0.92rem]"
								>
									<span
										aria-hidden="true"
										className="size-2 shrink-0 rounded-full"
										style={{ backgroundColor: transferColor(i) }}
									/>
									<span className="min-w-0 flex-1 truncate">{r.name}</span>
									<span data-money className="num shrink-0 text-ink-soft">
										{formatMinor(r.amountMinor, currency)}
									</span>
								</span>
							))}
						</span>
					)}
				</span>
				<ChevronRight
					className="size-4 shrink-0 text-ink-faint"
					aria-hidden="true"
				/>
			</button>
		</li>
	);
}

/** Pay yourself first: what went out in earlier periods, each one tap from its full list. */
export function TransferHistory({
	currency,
	kind,
}: {
	currency: string;
	kind: PeriodKind;
}) {
	const { data, isError, refetch } = useQuery(transferHistoryQuery);
	const [openIndex, setOpenIndex] = useState<number | null>(null);
	const title = kind === "cycle" ? t("Earlier cycles") : t("Earlier months");

	if (isError)
		return (
			<div className="flex flex-wrap items-center gap-3">
				<MaybeAlert
					tone="error"
					message={t("Couldn't load earlier transfers.")}
				/>
				<button
					type="button"
					onClick={() => void refetch()}
					className="h-11 rounded-full px-4 font-semibold text-accent hover:bg-accent-soft"
				>
					{t("Try again")}
				</button>
			</div>
		);
	if (!data || data.length === 0) return null;

	const open = openIndex === null ? undefined : data[openIndex];
	return (
		<section aria-labelledby="earlier-title" className="space-y-2.5 pt-2">
			<SectionHeader
				id="earlier-title"
				title={title}
				sub={t("What went out before. These lists can't be changed.")}
			/>
			<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
				{data.map((period, i) => (
					<PeriodRow
						key={period.start}
						period={period}
						before={data[i + 1]}
						currency={currency}
						onOpen={() => setOpenIndex(i)}
					/>
				))}
			</ul>
			<PeriodSheet
				period={open}
				before={openIndex === null ? undefined : data[openIndex + 1]}
				currency={currency}
				onClose={() => setOpenIndex(null)}
			/>
		</section>
	);
}
