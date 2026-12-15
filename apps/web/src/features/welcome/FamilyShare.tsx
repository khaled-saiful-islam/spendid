import { PauseCircle, ShieldCheck } from "lucide-react";
import { tintStyle } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";

const PEOPLE = [
	{
		initials: "AI",
		name: t("Aisha"),
		relation: t("Wife"),
		sees: t("Sees your categories"),
		tint: "pink",
	},
	{
		initials: "MA",
		name: t("Mak"),
		relation: t("Mother"),
		sees: t("Sees totals only"),
		tint: "sky",
	},
	{
		initials: "DA",
		name: t("Danial"),
		relation: t("Son"),
		sees: t("Shares his allowance with you"),
		tint: "teal",
	},
];

export function FamilyShare() {
	return (
		<section aria-labelledby="family-title">
			<div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
				<div>
					<h2
						id="family-title"
						className="max-w-[16ch] text-[clamp(2rem,6vw,3.4rem)] font-bold tracking-[-0.025em]"
					>
						{t("Share with family, on your terms.")}
					</h2>
					<p className="mt-4 max-w-[48ch] text-[1.05rem] text-ink-soft">
						{t(
							"Invite your partner, parents or kids with a link. Each of you chooses what the other sees, from a single total to every receipt.",
						)}
					</p>
					<ul className="mt-6 space-y-3 text-[1rem]">
						<li className="flex gap-3">
							<ShieldCheck
								className="mt-0.5 size-5 shrink-0 text-safe"
								aria-hidden="true"
							/>
							{t("Both of you agree before anything is shared.")}
						</li>
						<li className="flex gap-3">
							<PauseCircle
								className="mt-0.5 size-5 shrink-0 text-safe"
								aria-hidden="true"
							/>
							{t("Pause or stop sharing at any time, and they are told.")}
						</li>
					</ul>
				</div>

				<ul
					className="divide-y divide-line overflow-hidden rounded-panel bg-surface shadow-lift"
					aria-label={t("Example family circle")}
				>
					{PEOPLE.map((p) => (
						<li
							key={p.name}
							className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
						>
							<span
								className="tint-wash grid size-11 shrink-0 place-items-center rounded-full text-[0.95rem] font-semibold"
								style={tintStyle(p.tint)}
								aria-hidden="true"
							>
								{p.initials}
							</span>
							<span className="min-w-0 flex-1">
								<span className="block font-semibold">{p.name}</span>
								<span className="block text-[0.9rem] text-ink-soft">
									{p.relation}
								</span>
							</span>
							<span className="rounded-full bg-surface-2 px-3 py-1 text-[0.82rem] font-medium text-ink-soft">
								{p.sees}
							</span>
						</li>
					))}
				</ul>
			</div>
		</section>
	);
}
