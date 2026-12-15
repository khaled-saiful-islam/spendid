import { formatMinor, type Me } from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Languages, LogOut, Wallet } from "lucide-react";
import { LanguageSwitch } from "@/components/system/LanguageSwitch";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { dateLocale, t } from "@/i18n";
import { authClient } from "@/lib/auth-client";
import { summaryQuery } from "@/lib/money-api";
import { cycleDates } from "@/lib/period-words";
import { appToday } from "@/lib/time";
import { PushSwitch } from "../notices/PushSwitch";
import { METHODS } from "../onboarding/options";
import { EmailSettings } from "./EmailSettings";
import { GetTheApp } from "./GetTheApp";
import { PasskeyPanel } from "./PasskeyPanel";
import { YourData } from "./YourData";

function initials(name: string): string {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0]?.toUpperCase())
		.join("");
}

export function MePage({ me }: { me: Me }) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { data: summary } = useQuery(summaryQuery);
	const { user, profile } = me;
	// On a cycle the plan uses the cycle's salary, not the monthly income.
	const cycle = summary?.period.kind === "cycle" ? summary : null;
	const method =
		METHODS.find((m) => m.id === profile.budgetMethod)?.title ??
		t("No plan yet");

	async function signOut() {
		await authClient.signOut();
		queryClient.clear();
		await navigate({ to: "/" });
	}

	const rows: [string, string][] = [
		[
			t("Home currency"),
			new Intl.DisplayNames(dateLocale(), { type: "currency" }).of(
				profile.homeCurrency,
			) ?? profile.homeCurrency,
		],
		...(cycle
			? ([
					[
						t("Budget period"),
						cycleDates(cycle.period.start, cycle.period.end, appToday()),
					],
					[
						t("Salary this cycle"),
						formatMinor(cycle.incomeMinor ?? 0, profile.homeCurrency),
					],
				] as [string, string][])
			: ([
					[
						t("Monthly income"),
						profile.monthlyIncomeMinor === null
							? t("Not set")
							: formatMinor(profile.monthlyIncomeMinor, profile.homeCurrency),
					],
				] as [string, string][])),
		[t("Budget style"), method],
	];
	// Amounts blur with "Hide money"; the other settings stay readable.
	const moneyRows = new Set([t("Salary this cycle"), t("Monthly income")]);

	return (
		<div className="space-y-5">
			<PageHeader
				lead={
					<span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft text-[1.05rem] font-semibold text-accent">
						{initials(user.name)}
					</span>
				}
				title={user.name}
				sub={<span className="break-all">{user.email}</span>}
			/>

			<section
				aria-labelledby="money-heading"
				className="rounded-panel bg-surface shadow-lift p-5 sm:p-6"
			>
				<SectionHeader
					id="money-heading"
					title={t("Money settings")}
					icon={Wallet}
					tint="lime"
					action={
						<Link
							to="/onboarding"
							search={{ edit: true }}
							className="inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-[0.92rem] font-medium text-accent hover:bg-accent-soft"
						>
							{t("Change")}
						</Link>
					}
				/>
				<dl className="mt-3 divide-y divide-line">
					{rows.map(([label, value]) => (
						<div
							key={label}
							className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3"
						>
							<dt className="text-ink-soft">{label}</dt>
							<dd
								data-money={moneyRows.has(label) || undefined}
								className="font-semibold"
							>
								{value}
							</dd>
						</div>
					))}
				</dl>
			</section>

			<section
				aria-labelledby="language-heading"
				className="flex flex-wrap items-center justify-between gap-3 rounded-panel bg-surface shadow-lift p-5 sm:p-6"
			>
				<SectionHeader
					id="language-heading"
					title={t("Language")}
					icon={Languages}
					tint="sky"
				/>
				<LanguageSwitch signedIn />
			</section>

			<GetTheApp />

			<PushSwitch />

			<EmailSettings />

			<PasskeyPanel />

			<YourData />

			<button
				type="button"
				onClick={signOut}
				className="flex h-13 w-full items-center justify-center gap-2 rounded-panel bg-surface font-semibold text-over shadow-lift transition-colors hover:bg-surface-2"
			>
				<LogOut className="size-5" aria-hidden="true" /> {t("Sign out")}
			</button>
		</div>
	);
}
