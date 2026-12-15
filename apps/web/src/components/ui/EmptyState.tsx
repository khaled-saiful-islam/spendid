import type { LucideIcon } from "lucide-react";
import { t } from "@/i18n";

interface EmptyStateProps {
	icon: LucideIcon;
	title: string;
	body: string;
	milestone: string;
	/** Use 2 when the page already has its own h1. */
	level?: 1 | 2;
}

/** Placeholder for screens still being built — says what will live here and when. */
export function EmptyState({
	icon: Icon,
	title,
	body,
	milestone,
	level = 1,
}: EmptyStateProps) {
	const Heading = level === 1 ? "h1" : "h2";
	return (
		<div className="grid place-items-center rounded-panel bg-surface px-6 py-14 text-center shadow-lift">
			<span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
				<Icon className="size-6" aria-hidden="true" />
			</span>
			<Heading className="mt-4 text-[1.4rem] font-semibold tracking-[-0.01em]">
				{title}
			</Heading>
			<p className="mt-1.5 max-w-[40ch] text-[0.95rem] text-ink-soft">{body}</p>
			<span className="mt-4 rounded-full bg-surface-2 px-3 py-1 text-[0.82rem] font-medium text-ink-soft">
				{t("Arrives in {when}", { when: milestone })}
			</span>
		</div>
	);
}
