import { addDays, type Summary } from "@spendid/shared";
import { t } from "@/i18n";
import { shortDay } from "@/lib/period-words";
import { periodPace } from "../home/flow";

export type QuestionKind =
	| "runs-out"
	| "late"
	| "over-today"
	| "rise"
	| "spike"
	| "behind"
	| "category"
	| "weekend"
	| "bills"
	| "goal"
	| "trim"
	| "save"
	| "spent";

export interface MonthQuestion {
	kind: QuestionKind;
	question: string;
	/** Category questions show that category's icon. */
	category?: { icon: string; tint: string };
}

export interface MonthQuestionInput {
	summary: Pick<
		Summary,
		| "incomeMinor"
		| "reservedMinor"
		| "monthSpentMinor"
		| "dailyMinor"
		| "byCategory"
	> & {
		period: Pick<Summary["period"], "kind" | "start" | "end" | "days">;
		safe: Pick<Summary["safe"], "status">;
		bills: Pick<Summary["bills"], "minor" | "items">;
	};
	/** As categoriesQuery gives them: default names already in the app language. */
	categories: {
		id: string;
		name: string;
		icon: string;
		tint: string;
		own: boolean;
	}[];
	goals: { name: string; savedMinor: number; targetMinor: number }[];
	/** Subscriptions whose last charge was higher than the one before. */
	rises: string[];
}

/** A day this many times the period's average is worth asking about. */
const SPIKE = 2.5;
/** Weekends this many times a weekday's average are a pattern. */
const WEEKEND = 1.4;

interface Candidate extends MonthQuestion {
	/** Higher asks first: trouble, then surprises, then habits, then the plain ones. */
	score: number;
}

const isWeekend = (day: string) => {
	const d = new Date(`${day}T12:00:00Z`).getUTCDay();
	return d === 0 || d === 6;
};
const average = (xs: number[]) =>
	xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;

/** Spending questions: the biggest categories, a standout day, weekends. */
function spendingQuestions(i: MonthQuestionInput): Candidate[] {
	const { summary: s } = i;
	const out: Candidate[] = [];
	const ranked = [...s.byCategory]
		.filter((c) => c.spentMinor > 0)
		.sort((a, b) => b.spentMinor - a.spentMinor)
		.flatMap((c) => i.categories.filter((cat) => cat.id === c.categoryId));
	const [top, second] = ranked;
	// Default names read mid-sentence in lower case; a person's own stay exactly as typed.
	const name = (c: { name: string; own: boolean }) =>
		c.own ? c.name : c.name.toLowerCase();
	if (top)
		out.push({
			kind: "category",
			score: 60,
			question: t("Why is {category} my biggest spend?", {
				category: name(top),
			}),
			category: { icon: top.icon, tint: top.tint },
		});
	if (second)
		out.push({
			kind: "trim",
			score: 35,
			question: t("How can I spend less on {category}?", {
				category: name(second),
			}),
			category: { icon: second.icon, tint: second.tint },
		});

	const days = s.dailyMinor.map((minor, n) => ({
		minor,
		day: addDays(s.period.start, n),
	}));
	const avg = average(s.dailyMinor);
	const peak = days.reduce((a, b) => (b.minor > a.minor ? b : a), {
		minor: 0,
		day: "",
	});
	if (days.length >= 3 && peak.minor > 0 && peak.minor >= avg * SPIKE)
		out.push({
			kind: "spike",
			score: 75,
			question: t("What made {date} my biggest day?", {
				date: shortDay(peak.day),
			}),
		});

	const weekend = days.filter((d) => isWeekend(d.day)).map((d) => d.minor);
	const weekday = days.filter((d) => !isWeekend(d.day)).map((d) => d.minor);
	if (
		weekend.length >= 1 &&
		weekday.length >= 3 &&
		average(weekend) > 0 &&
		average(weekend) > average(weekday) * WEEKEND
	)
		out.push({
			kind: "weekend",
			score: 55,
			question: t("Why do I spend more on weekends?"),
		});
	return out;
}

/** Pace questions: running out, behind, or how much could be saved. */
function paceQuestions(i: MonthQuestionInput): Candidate[] {
	const { summary: s } = i;
	const read = periodPace(s);
	const cycle = s.period.kind === "cycle";
	const out: Candidate[] = [];
	if (s.safe.status === "over")
		out.push({
			kind: "over-today",
			score: 85,
			question: t("I went over today. How do I make up for it?"),
		});
	if (!read) return out;
	if (read.pace.runsOutOn !== null)
		out.push({
			kind: "runs-out",
			score: 100,
			question: t("How do I make my money last until {date}?", {
				date: shortDay(s.period.end),
			}),
		});
	else if (read.pace.vsEvenMinor > 0)
		out.push({
			kind: "behind",
			score: 65,
			question: t("Where can I cut back to get on pace?"),
		});
	else
		out.push({
			kind: "save",
			score: 30,
			question: cycle
				? t("How much could I save by the end of this cycle?")
				: t("How much could I save by the end of the month?"),
		});
	return out;
}

/** Money already promised: late payments, bills still to come, price rises, a goal. */
function commitmentQuestions(i: MonthQuestionInput): Candidate[] {
	const { summary: s } = i;
	const out: Candidate[] = [];
	const cycle = s.period.kind === "cycle";
	if (s.bills.items.some((b) => b.late))
		out.push({
			kind: "late",
			score: 90,
			question: t("Which payments am I late on?"),
		});
	else if (s.bills.items.length > 0)
		out.push({
			kind: "bills",
			score: 45,
			question: cycle
				? t("Which bills are still due this cycle?")
				: t("Which bills are still due this month?"),
		});
	const [rise] = i.rises;
	if (rise)
		out.push({
			kind: "rise",
			score: 80,
			question: t("Why did {shop} cost more this time?", { shop: rise }),
		});
	const goal = i.goals.find((g) => g.savedMinor < g.targetMinor);
	if (goal)
		out.push({
			kind: "goal",
			score: 40,
			question: t("Am I on track for {goal}?", { goal: goal.name }),
		});
	return out;
}

/**
 * The questions worth asking about this period, picked from the person's own spending: what's
 * going wrong first, then what stands out, then habits. At most `max`, each about a different thing.
 */
export function monthQuestions(
	input: MonthQuestionInput,
	max = 4,
): MonthQuestion[] {
	const cycle = input.summary.period.kind === "cycle";
	const all: Candidate[] = [
		...paceQuestions(input),
		...commitmentQuestions(input),
		...spendingQuestions(input),
		{
			kind: "spent",
			score: 10,
			question: cycle
				? t("How much have I spent this cycle?")
				: t("How much have I spent this month?"),
		},
	];
	return all
		.sort((a, b) => b.score - a.score)
		.slice(0, max)
		.map(({ score: _score, ...q }) => q);
}
