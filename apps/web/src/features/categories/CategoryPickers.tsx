import {
	CATEGORY_ICONS,
	CATEGORY_TINTS,
	type CategoryIconName,
	type CategoryKind,
	type CategoryTint,
} from "@spendid/shared";
import { Check } from "lucide-react";
import {
	CATEGORY_ICON_COMPONENTS,
	tintStyle,
} from "@/components/money/CategoryIcon";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";

const legend = "mb-2 font-semibold";

/** Spoken names for the swatches and icons (screen readers, never shown). */
const TINT_NAMES: Record<CategoryTint, string> = {
	orange: "Orange",
	amber: "Amber",
	lime: "Lime",
	teal: "Teal",
	cyan: "Cyan",
	sky: "Sky blue",
	blue: "Blue",
	indigo: "Indigo",
	violet: "Violet",
	purple: "Purple",
	fuchsia: "Fuchsia",
	pink: "Pink",
	rose: "Rose",
	red: "Red",
	slate: "Grey",
};

const ICON_NAMES: Record<CategoryIconName, string> = {
	Shapes: "Shapes",
	ShoppingBasket: "Basket",
	UtensilsCrossed: "Cutlery",
	Coffee: "Coffee",
	Bus: "Bus",
	Car: "Car",
	Fuel: "Fuel",
	House: "House",
	Wrench: "Wrench",
	ShoppingBag: "Shopping bag",
	Shirt: "Shirt",
	Laptop: "Laptop",
	Smartphone: "Phone",
	HeartPulse: "Health",
	Dumbbell: "Gym",
	ShieldCheck: "Insurance",
	Landmark: "Bank",
	Ticket: "Ticket",
	Gamepad2: "Games",
	Music: "Music",
	Repeat: "Repeat",
	Plane: "Plane",
	GraduationCap: "Education",
	BookOpen: "Book",
	Baby: "Baby",
	PawPrint: "Pet",
	Gift: "Gift",
	HandHeart: "Charity",
	Sparkles: "Sparkles",
	Scissors: "Haircut",
	FileText: "Document",
	Coins: "Coins",
	PiggyBank: "Piggy bank",
	Briefcase: "Work",
	Leaf: "Leaf",
	Flower2: "Flower",
};

/** The colour row: one solid swatch per tint, the chosen one ringed. */
export function TintPicker({
	value,
	onChange,
}: {
	value: CategoryTint;
	onChange: (tint: CategoryTint) => void;
}) {
	return (
		<fieldset>
			<legend className={legend}>{t("Colour")}</legend>
			<div className="flex flex-wrap gap-2">
				{CATEGORY_TINTS.map((tint) => (
					<button
						key={tint}
						type="button"
						aria-label={t(TINT_NAMES[tint])}
						aria-pressed={value === tint}
						onClick={() => onChange(tint)}
						style={{ backgroundColor: `var(--tint-${tint})` }}
						className={cn(
							"grid size-11 place-items-center rounded-full text-white transition-transform active:scale-95",
							value === tint &&
								"ring-2 ring-ink ring-offset-2 ring-offset-surface",
						)}
					>
						{value === tint && <Check className="size-4" aria-hidden="true" />}
					</button>
				))}
			</div>
		</fieldset>
	);
}

/** The icon grid, drawn in the chosen colour. */
export function IconPicker({
	value,
	tint,
	onChange,
}: {
	value: CategoryIconName;
	tint: CategoryTint;
	onChange: (icon: CategoryIconName) => void;
}) {
	return (
		<fieldset>
			<legend className={legend}>{t("Icon")}</legend>
			<div className="grid grid-cols-6 gap-2">
				{CATEGORY_ICONS.map((name) => {
					const Icon = CATEGORY_ICON_COMPONENTS[name];
					const on = value === name;
					return (
						<button
							key={name}
							type="button"
							aria-label={t(ICON_NAMES[name])}
							aria-pressed={on}
							onClick={() => onChange(name)}
							style={on ? tintStyle(tint) : undefined}
							className={cn(
								"grid aspect-square min-h-11 place-items-center rounded-full transition-colors",
								on
									? "tint-wash ring-2 ring-(--tint) ring-inset"
									: "bg-surface-2 text-ink-soft hover:text-ink",
							)}
						>
							<Icon className="size-5" strokeWidth={2} aria-hidden="true" />
						</button>
					);
				})}
			</div>
		</fieldset>
	);
}

const KINDS: { id: CategoryKind; label: string }[] = [
	{ id: "need", label: "Need" },
	{ id: "want", label: "Want" },
	{ id: "saving", label: "Saving" },
];

/** Need, want or saving: how the plan groups this category's spending. */
export function KindPicker({
	value,
	onChange,
}: {
	value: CategoryKind;
	onChange: (kind: CategoryKind) => void;
}) {
	return (
		<fieldset>
			<legend className={legend}>{t("Counts as")}</legend>
			<div className="grid grid-cols-3 rounded-full bg-surface-2 p-0.5">
				{KINDS.map((k) => (
					<button
						key={k.id}
						type="button"
						aria-pressed={value === k.id}
						onClick={() => onChange(k.id)}
						className={cn(
							"h-10 rounded-full text-[0.92rem] font-semibold transition-colors",
							value === k.id
								? "bg-surface text-ink shadow-sm dark:bg-plum-700"
								: "text-ink-soft hover:text-ink",
						)}
					>
						{t(k.label)}
					</button>
				))}
			</div>
			<p className="mt-1.5 text-[0.85rem] text-ink-soft">
				{t(
					"Your plan uses this to split spending into needs, wants and savings.",
				)}
			</p>
		</fieldset>
	);
}
