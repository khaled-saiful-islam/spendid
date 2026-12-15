import { formatMinor } from "@spendid/shared";
import {
	Bell,
	House,
	MessageCircle,
	Plus,
	ReceiptText,
	Target,
	UsersRound,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { CategoryIcon, tintColor } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { DEMO_CURRENCY, DEMO_LOCALE } from "./HeroDemo";

const money = (minor: number) => formatMinor(minor, DEMO_CURRENCY, DEMO_LOCALE);

/** A sample month, the same shape as Home's flow card (the parts add up to the income). */
const FLOW = [
	{ key: "aside", label: "Transfers", minor: 96000, bar: "bg-(--tint-teal)" },
	{ key: "bills", label: "Bills due", minor: 38000, bar: "bg-(--tint-amber)" },
	{ key: "spent", label: "Spent", minor: 201000, bar: "bg-accent" },
	{ key: "left", label: "Left to spend", minor: 145000, bar: "bg-surface-2" },
] as const;
const INCOME = FLOW.reduce((sum, part) => sum + part.minor, 0);

const WENT = [
	{ name: "Eating out", minor: 64000, icon: "UtensilsCrossed", tint: "orange" },
	{ name: "Groceries", minor: 52000, icon: "ShoppingBasket", tint: "lime" },
	{ name: "Transport", minor: 31000, icon: "Car", tint: "sky" },
] as const;

const DAY = 19;
const DAYS = 30;

/** The top of Spendid's Home, drawn small for the phone on the landing page. */
export function HomeMock() {
	return (
		<div className="relative aspect-[390/844] overflow-hidden bg-bg text-ink">
			<div className="space-y-2.5 px-3 pt-9">
				<div className="flex items-center justify-between">
					<Logo className="[&_svg]:size-6" wordClassName="text-[1rem]" />
					<span className="flex items-center gap-2 text-ink-soft">
						<MessageCircle className="size-4" />
						<Bell className="size-4" />
						<span className="size-6 rounded-full bg-accent-soft" />
					</span>
				</div>
				<p className="text-[0.95rem] font-semibold">{t("Good morning")}</p>

				<div className="rounded-[0.9rem] bg-surface p-3 shadow-lift">
					<p className="text-[0.75rem] font-medium text-ink-soft">
						{t("Safe to spend today")}
					</p>
					<p className="num text-[1.85rem] leading-[1.1] font-bold tracking-[-0.03em]">
						{money(4820)}
					</p>
					<p className="mt-1 text-[0.75rem] leading-snug text-ink-soft">
						{t("{amount} a day for the next {n} days", {
							amount: money(4100),
							n: DAYS - DAY + 1,
						})}
						.
					</p>
					<div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
						<div
							className="h-full rounded-full bg-ink/80"
							style={{ width: `${(DAY / DAYS) * 100}%` }}
						/>
					</div>
				</div>

				<div className="rounded-[0.9rem] bg-surface p-3 shadow-lift">
					<p className="text-[0.8rem] font-semibold">{t("This month")}</p>
					<div className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full">
						{FLOW.map((part) => (
							<span
								key={part.key}
								className={`h-full ${part.bar}`}
								style={{ flexGrow: part.minor / INCOME, flexBasis: 0 }}
							/>
						))}
					</div>
					<dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1.5">
						{FLOW.map((part) => (
							<div key={part.key} className="min-w-0">
								<dt className="truncate text-[0.75rem] text-ink-soft">
									{t(part.label)}
								</dt>
								<dd className="num text-[0.8rem] font-semibold">
									{money(part.minor)}
								</dd>
							</div>
						))}
					</dl>
				</div>

				<p className="px-0.5 pt-1 text-[0.85rem] font-semibold">
					{t("Where it went")}
				</p>
				<ul className="divide-y divide-line overflow-hidden rounded-[0.9rem] bg-surface shadow-lift">
					{WENT.map((row) => (
						<li key={row.name} className="flex items-center gap-2 px-3 py-2">
							<CategoryIcon icon={row.icon} tint={row.tint} size="sm" />
							<span className="min-w-0 flex-1">
								<span className="flex justify-between gap-2 text-[0.75rem]">
									<span className="truncate font-medium">{t(row.name)}</span>
									<span className="num font-semibold">{money(row.minor)}</span>
								</span>
								<span className="mt-1 block h-1 overflow-hidden rounded-full bg-surface-2">
									<span
										className="block h-full rounded-full"
										style={{
											width: `${(row.minor / WENT[0].minor) * 100}%`,
											backgroundColor: tintColor(row.tint),
										}}
									/>
								</span>
							</span>
						</li>
					))}
				</ul>
			</div>

			<div className="absolute inset-x-0 bottom-0 flex items-center justify-around border-t border-line bg-surface px-2 pt-1.5 pb-4 text-ink-faint">
				<House className="size-5 text-accent" />
				<ReceiptText className="size-5" />
				<span className="grid size-9 place-items-center rounded-full bg-accent text-white">
					<Plus className="size-5" strokeWidth={2.5} />
				</span>
				<Target className="size-5" />
				<UsersRound className="size-5" />
			</div>
		</div>
	);
}
