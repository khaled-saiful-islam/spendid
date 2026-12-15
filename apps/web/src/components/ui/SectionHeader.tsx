import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * A page section's heading: one size everywhere, a plain title (no badge), an optional line
 * under it and an optional action on the right. `icon` and `tint` are kept for older callers.
 */
export function SectionHeader({
	id,
	title,
	sub,
	action,
}: {
	id: string;
	title: ReactNode;
	icon?: LucideIcon;
	tint?: string;
	sub?: ReactNode;
	action?: ReactNode;
}) {
	return (
		<div className="flex items-end justify-between gap-3 px-1">
			<div className="min-w-0 flex-1">
				<h2
					id={id}
					className="text-[1.2rem] leading-tight font-semibold tracking-[-0.01em]"
				>
					{title}
				</h2>
				{sub && (
					<p className="mt-0.5 text-[0.85rem] leading-snug text-ink-soft">
						{sub}
					</p>
				)}
			</div>
			{action && <div className="shrink-0">{action}</div>}
		</div>
	);
}
