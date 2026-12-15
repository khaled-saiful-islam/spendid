import { useQuery } from "@tanstack/react-query";
import {
	CalendarClock,
	CalendarX,
	ChevronRight,
	Flame,
	Hourglass,
	Lock,
	type LucideIcon,
	PartyPopper,
	PiggyBank,
	Receipt,
	Sun,
	Target,
	TrendingDown,
	TrendingUp,
	TriangleAlert,
	Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { CategoryIcon, tintStyle } from "@/components/money/CategoryIcon";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { summaryQuery } from "@/lib/money-api";
import { LogDemo } from "./LogDemo";
import type { QuestionKind } from "./month-questions";
import { useMonthQuestions } from "./use-month-questions";

const KIND_ICONS: Record<QuestionKind, LucideIcon> = {
	"runs-out": Hourglass,
	late: CalendarX,
	"over-today": TriangleAlert,
	rise: TrendingUp,
	spike: Zap,
	behind: TrendingDown,
	category: Receipt,
	weekend: Sun,
	bills: CalendarClock,
	goal: Target,
	trim: TrendingDown,
	save: PiggyBank,
	spent: Receipt,
};

/** The blue circle behind a question's line icon. */
function QuestionIcon({ children }: { children: ReactNode }) {
	return (
		<span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent [&_svg]:size-[1.15rem]">
			{children}
		</span>
	);
}

/**
 * A question to ask, nothing more: no numbers in the row, the answer comes from the chat.
 * Tapping asks it.
 */
function QuestionRow({
	icon,
	question,
	onAsk,
}: {
	icon: ReactNode;
	question: string;
	onAsk: (q: string) => void;
}) {
	return (
		<li>
			<button
				type="button"
				onClick={() => onAsk(question)}
				className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2"
			>
				{icon}
				<span className="min-w-0 flex-1 leading-snug font-medium break-words">
					{question}
				</span>
				<ChevronRight
					className="size-4 shrink-0 text-ink-faint"
					aria-hidden="true"
				/>
			</button>
		</li>
	);
}

/** Roast or Hype: one tap, asked straight away in that tone. */
function ToneButton({
	tint,
	icon,
	title,
	sub,
	onClick,
}: {
	tint: string;
	icon: ReactNode;
	title: string;
	sub: string;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex flex-col items-start gap-3 rounded-panel bg-surface p-4 text-left shadow-lift transition-[background-color,transform] hover:bg-surface-2/60 active:scale-[0.98]"
		>
			<span
				className="tint-wash grid size-10 shrink-0 place-items-center rounded-full [&_svg]:size-[1.15rem]"
				style={tintStyle(tint)}
			>
				{icon}
			</span>
			<span className="min-w-0">
				<span className="block font-semibold">{title}</span>
				<span className="mt-0.5 block text-[0.85rem] leading-snug text-ink-soft">
					{sub}
				</span>
			</span>
		</button>
	);
}

/** First screen, under the question box: questions about this month, two modes, an example. */
export function AskWelcome({
	onAsk,
	onTone,
}: {
	onAsk: (q: string) => void;
	/** A roast of the month's spending, or a hype-up of its wins. */
	onTone: (tone: "roast" | "hype") => void;
}) {
	const { data: summary } = useQuery(summaryQuery);
	const questions = useMonthQuestions();

	return (
		<div className="space-y-6">
			{questions.length > 0 && (
				<section aria-labelledby="ask-ideas" className="space-y-2.5">
					<SectionHeader
						id="ask-ideas"
						title={t("Questions about your month")}
					/>
					<ul className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift">
						{questions.map((q) => {
							const Icon = KIND_ICONS[q.kind];
							return (
								<QuestionRow
									key={q.kind}
									onAsk={onAsk}
									question={q.question}
									icon={
										q.category ? (
											<CategoryIcon
												icon={q.category.icon}
												tint={q.category.tint}
											/>
										) : (
											<QuestionIcon>
												<Icon aria-hidden="true" />
											</QuestionIcon>
										)
									}
								/>
							);
						})}
					</ul>
				</section>
			)}

			<div className="grid grid-cols-2 gap-3">
				<ToneButton
					tint="orange"
					icon={<Flame aria-hidden="true" />}
					title={t("Roast my month")}
					sub={t("Honest, funny, and with one tip")}
					onClick={() => onTone("roast")}
				/>
				<ToneButton
					tint="violet"
					icon={<PartyPopper aria-hidden="true" />}
					title={t("Hype me up")}
					sub={t("Your real wins this month, cheered")}
					onClick={() => onTone("hype")}
				/>
			</div>

			<LogDemo currency={summary?.homeCurrency ?? "MYR"} />

			<p className="flex items-start gap-2 px-1 text-[0.85rem] text-ink-soft">
				<Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
				{t(
					"Answers use only your own data. Chats are saved to your account, and only you can see them.",
				)}
			</p>
		</div>
	);
}
