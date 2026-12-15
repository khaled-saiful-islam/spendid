import type { CategoryIconName, CategoryTint } from "@spendid/shared";
import {
	Baby,
	BookOpen,
	Briefcase,
	Bus,
	Car,
	Coffee,
	Coins,
	Dumbbell,
	FileText,
	Flower2,
	Fuel,
	Gamepad2,
	Gift,
	GraduationCap,
	HandHeart,
	HeartPulse,
	House,
	Landmark,
	Laptop,
	Leaf,
	type LucideIcon,
	Motorbike,
	Music,
	PawPrint,
	PiggyBank,
	Plane,
	ReceiptText,
	Repeat,
	Scissors,
	Shapes,
	ShieldCheck,
	Shirt,
	ShoppingBag,
	ShoppingBasket,
	Smartphone,
	Sparkles,
	Ticket,
	UtensilsCrossed,
	Wrench,
} from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/** Explicit map keeps the bundle small (no "import every icon"). */
export const CATEGORY_ICON_COMPONENTS: Record<
	CategoryIconName | "Motorbike" | "ReceiptText",
	LucideIcon
> = {
	Shapes,
	ShoppingBasket,
	UtensilsCrossed,
	Coffee,
	Bus,
	Car,
	Fuel,
	House,
	Wrench,
	ShoppingBag,
	Shirt,
	Laptop,
	Smartphone,
	HeartPulse,
	Dumbbell,
	ShieldCheck,
	Landmark,
	Ticket,
	Gamepad2,
	Music,
	Repeat,
	Plane,
	GraduationCap,
	BookOpen,
	Baby,
	PawPrint,
	Gift,
	HandHeart,
	Sparkles,
	Scissors,
	FileText,
	Coins,
	PiggyBank,
	Briefcase,
	Leaf,
	Flower2,
	Motorbike,
	ReceiptText,
};

const ICONS: Record<string, LucideIcon> = CATEGORY_ICON_COMPONENTS;

/**
 * Class strings per palette key: a soft wash of the colour with the colour as ink. Older markup
 * pairs these with gradient utilities; with no gradient stops the wash is what shows.
 */
export const TINTS: Record<string, string> = {
	orange: "tint-wash [--tint:var(--tint-orange)]",
	amber: "tint-wash [--tint:var(--tint-amber)]",
	lime: "tint-wash [--tint:var(--tint-lime)]",
	teal: "tint-wash [--tint:var(--tint-teal)]",
	cyan: "tint-wash [--tint:var(--tint-cyan)]",
	sky: "tint-wash [--tint:var(--tint-sky)]",
	blue: "tint-wash [--tint:var(--tint-blue)]",
	indigo: "tint-wash [--tint:var(--tint-indigo)]",
	violet: "tint-wash [--tint:var(--tint-violet)]",
	purple: "tint-wash [--tint:var(--tint-purple)]",
	fuchsia: "tint-wash [--tint:var(--tint-fuchsia)]",
	pink: "tint-wash [--tint:var(--tint-pink)]",
	rose: "tint-wash [--tint:var(--tint-rose)]",
	red: "tint-wash [--tint:var(--tint-red)]",
	slate: "tint-wash [--tint:var(--tint-slate)]",
};

/** The CSS colour of a category's palette key (follows the theme). */
export function tintColor(tint?: string): string {
	return `var(--tint-${tint ?? "slate"}, var(--tint-slate))`;
}

/** Sets `--tint` so `tint-wash`, `bg-(--tint)` and `text-(--tint)` use the category's colour. */
export function tintStyle(tint?: string): CSSProperties {
	return { "--tint": tintColor(tint) } as CSSProperties;
}

interface CategoryIconProps {
	icon?: string;
	tint?: CategoryTint | string;
	size?: "sm" | "md" | "lg";
	className?: string;
}

const SIZES = {
	sm: "size-8 [&_svg]:size-4",
	md: "size-10 [&_svg]:size-[1.15rem]",
	lg: "size-12 [&_svg]:size-6",
};

/** A category's line icon on a soft wash of its own colour. */
export function CategoryIcon({
	icon,
	tint,
	size = "md",
	className,
}: CategoryIconProps) {
	const Icon = (icon && ICONS[icon]) || Shapes;
	return (
		<span
			className={cn(
				"tint-wash grid shrink-0 place-items-center rounded-full",
				SIZES[size],
				className,
			)}
			style={tintStyle(tint)}
			aria-hidden="true"
		>
			<Icon strokeWidth={2} />
		</span>
	);
}
