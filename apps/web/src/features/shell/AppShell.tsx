import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { useEffect } from "react";
import { Logo } from "@/components/brand/Logo";
import { HideMoneyToggle } from "@/components/system/HideMoneyToggle";
import { OfflineBanner } from "@/components/system/OfflineBanner";
import { ThemeToggle } from "@/components/system/ThemeToggle";
import { Toaster } from "@/components/ui/Toast";
import { getLang, setLang, t } from "@/i18n";
import { cn } from "@/lib/cn";
import { meQuery } from "@/lib/me";
import { useSharedIntoSpendid } from "@/lib/shared-in";
import { requestNewChat } from "../ask/new-chat";
import { CaptureHost } from "../capture/CaptureHost";
import { useResumeInvite } from "../family/useResumeInvite";
import { useLiveEvents } from "../live/useLiveEvents";
import { NoticesBell } from "../notices/NoticesBell";
import { AccountCard } from "./AccountCard";
import { AddButton } from "./AddButton";
import { ASK_ITEM, NAV_ITEMS, type NavItem } from "./nav";

/** Ask always opens on a new chat; tapping it while there goes back to that start. */
function onAskClick(): void {
	if (window.location.pathname.startsWith("/app/ask")) requestNewChat();
}

function NavLink({ item, compact }: { item: NavItem; compact?: boolean }) {
	const Icon = item.icon;
	return (
		<Link
			to={item.to}
			activeOptions={{ exact: item.to === "/app" }}
			onClick={item.to === "/app/ask" ? onAskClick : undefined}
			className={cn(
				"group flex items-center font-medium text-ink-soft transition-colors",
				compact
					? "h-14 flex-1 flex-col justify-center gap-1 text-[0.7rem] tracking-[0.01em]"
					: "h-11 gap-3 rounded-xl px-3 text-ink-soft hover:bg-surface-2 hover:text-ink",
			)}
			activeProps={{
				className: compact ? "text-accent" : "bg-surface-2 text-ink",
			}}
		>
			<Icon
				className={cn(
					compact ? "size-6" : "size-5",
					"group-data-[status=active]:text-accent",
				)}
				strokeWidth={compact ? 1.9 : 2}
				aria-hidden="true"
			/>
			{item.label}
		</Link>
	);
}

/** Initials avatar that opens the Me page (phone header). */
function MeLink() {
	const { data: me } = useQuery(meQuery);
	const name = me?.user.name ?? "";
	const initials = name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0]?.toUpperCase())
		.join("");
	return (
		<Link
			to="/app/me"
			className="flex items-center rounded-full p-1 hover:bg-surface-2 data-[status=active]:bg-surface-2"
		>
			<span
				aria-hidden="true"
				className="grid size-9 shrink-0 place-items-center rounded-full bg-plum-200 text-[0.85rem] font-semibold text-ink dark:bg-plum-800"
			>
				{initials || "?"}
			</span>
			<span className="sr-only">{name}</span>
			<span className="sr-only">, {t("profile and settings")}</span>
		</Link>
	);
}

/** The app follows the language saved in the profile (e.g. chosen during onboarding). */
function useProfileLanguage(): void {
	const { data: me } = useQuery(meQuery);
	const locale = me?.profile.locale;
	useEffect(() => {
		if (locale && locale !== getLang()) setLang(locale);
	}, [locale]);
}

/** Phone: bottom bar with a centre + button. Desktop: sidebar. */
export function AppShell() {
	useLiveEvents();
	useResumeInvite();
	useProfileLanguage();
	useSharedIntoSpendid();
	const [first, second, ...rest] = NAV_ITEMS;
	// Ask Spendid shows its chats beside the conversation on wide screens.
	const wide = useRouterState({
		select: (s) => s.location.pathname.startsWith("/app/ask"),
	});

	return (
		<div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
			<aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-line bg-surface p-5 md:flex">
				<div className="flex items-center justify-between gap-2">
					<Link to="/app" aria-label={t("Spendid home")}>
						<Logo />
					</Link>
					<NoticesBell />
				</div>
				<AddButton wide />
				<nav className="flex flex-col gap-1" aria-label={t("Main")}>
					{NAV_ITEMS.map((item) => (
						<NavLink key={item.to} item={item} />
					))}
					<NavLink item={ASK_ITEM} />
				</nav>
				<div className="mt-auto">
					<AccountCard />
				</div>
			</aside>

			<div className="min-w-0 pb-28 md:pb-0">
				<header className="flex items-center justify-between gap-2 px-4 pt-safe md:hidden">
					<Link to="/app" aria-label={t("Spendid home")} className="shrink-0">
						{/* Under 400px wide (most Android phones are 360) the coin alone, so the
						    five buttons fit without pushing the page sideways. */}
						<Logo wordClassName="max-[399px]:sr-only" />
					</Link>
					<div className="flex items-center gap-1">
						<Link
							to="/app/ask"
							aria-label={t("Ask Spendid")}
							onClick={onAskClick}
							className="grid size-11 place-items-center rounded-full text-accent hover:bg-surface-2 data-[status=active]:bg-accent-soft"
						>
							<MessageCircle className="size-5" />
						</Link>
						<NoticesBell />
						<HideMoneyToggle />
						<ThemeToggle />
						<MeLink />
					</div>
				</header>
				<main
					className={cn(
						"mx-auto max-w-3xl px-4 py-6 sm:px-6 md:py-10",
						wide && "lg:max-w-6xl",
					)}
				>
					<Outlet />
				</main>
			</div>

			<nav
				aria-label={t("Main")}
				className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/85 px-2 pb-[max(env(safe-area-inset-bottom),0.25rem)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
			>
				<div className="mx-auto flex max-w-md items-center">
					{first && <NavLink item={first} compact />}
					{second && <NavLink item={second} compact />}
					<div className="flex flex-1 justify-center">
						<AddButton />
					</div>
					{rest.map((item) => (
						<NavLink key={item.to} item={item} compact />
					))}
				</div>
			</nav>

			<OfflineBanner />
			<CaptureHost />
			<Toaster />
		</div>
	);
}
