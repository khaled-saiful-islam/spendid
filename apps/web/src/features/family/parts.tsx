import {
	LEVEL_INFO,
	RELATION_LABELS,
	type Relation,
	SHARE_LEVELS,
	type ShareLevel,
} from "@spendid/shared";
import { tintColor, tintStyle } from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { formatMoment } from "@/lib/time";

/** Palette keys people are drawn in (the category colours). */
const PERSON_TINTS = ["blue", "orange", "teal", "pink", "violet", "amber"];

function hash(text: string): number {
	let h = 0;
	for (const ch of text) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
	return h;
}

const initials = (name: string) =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0]?.toUpperCase())
		.join("") || "?";

const AVATAR_SIZES = {
	xs: "size-7 text-[0.75rem] ring-1",
	sm: "size-9 text-[0.8rem]",
	md: "size-12 text-[1rem]",
	lg: "size-20 text-[1.6rem]",
};

const personTint = (seed: string): string =>
	PERSON_TINTS[hash(seed) % PERSON_TINTS.length] ?? "blue";

/** A person's own colour (a CSS colour value), the same as their avatar. */
export const personColor = (seed: string): string =>
	tintColor(personTint(seed));

/** A person's initials on a wash of their own colour; the colour stays the same everywhere. */
export function Avatar({
	name,
	seed,
	size = "md",
	className,
}: {
	name: string;
	seed?: string;
	size?: keyof typeof AVATAR_SIZES;
	className?: string;
}) {
	return (
		<span
			aria-hidden="true"
			className={cn(
				"grid shrink-0 place-items-center rounded-full bg-[color-mix(in_oklab,var(--tint)_16%,var(--surface))] font-semibold text-[color-mix(in_oklab,var(--tint)_62%,var(--ink))] ring-2 ring-surface",
				AVATAR_SIZES[size],
				className,
			)}
			style={tintStyle(personTint(seed ?? name))}
		>
			{initials(name)}
		</span>
	);
}

export const relationLabel = (r: Relation) => t(RELATION_LABELS[r]);

/** Pick what to share. Each step adds to the one before, shown as a growing stack of bars. */
export function LevelPicker({
	value,
	onChange,
	legend,
	name,
}: {
	value: ShareLevel;
	onChange: (level: ShareLevel) => void;
	legend: string;
	name: string;
}) {
	return (
		<fieldset className="space-y-2">
			<legend className="mb-2 font-semibold">{legend}</legend>
			{SHARE_LEVELS.map((level, i) => {
				const on = value === level;
				return (
					<label
						key={level}
						className={cn(
							"flex cursor-pointer items-start gap-3 rounded-tile border px-4 py-3 transition-colors",
							on
								? "border-accent bg-accent-soft"
								: "border-line hover:bg-surface-2",
						)}
					>
						<input
							type="radio"
							name={name}
							value={level}
							checked={on}
							onChange={() => onChange(level)}
							className="mt-1 size-5 shrink-0 accent-[var(--accent)]"
						/>
						<span className="min-w-0 flex-1">
							<span className="block font-semibold">
								{t(LEVEL_INFO[level].label)}
							</span>
							<span className="block text-[0.9rem] text-ink-soft">
								{t(LEVEL_INFO[level].sees)}
							</span>
						</span>
						<span
							aria-hidden="true"
							className="mt-1 flex shrink-0 items-end gap-0.5"
						>
							{SHARE_LEVELS.slice(1).map((l, j) => (
								<span
									key={l}
									className={cn(
										"w-1.5 rounded-full transition-colors",
										j < i ? (on ? "bg-accent" : "bg-ink-faint") : "bg-line",
									)}
									style={{ height: `${8 + j * 5}px` }}
								/>
							))}
						</span>
					</label>
				);
			})}
		</fieldset>
	);
}

export const sinceLabel = (iso: string) =>
	formatMoment(iso, {
		month: "short",
		year: "numeric",
	});

export const ago = (iso: string): string => {
	const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
	if (mins < 1) return "just now";
	if (mins < 60) return t("{n} min ago", { n: mins });
	const hours = Math.round(mins / 60);
	if (hours < 24) return `${hours} h ago`;
	return formatMoment(iso, {
		day: "numeric",
		month: "short",
	});
};
