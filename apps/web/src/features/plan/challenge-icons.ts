import type { ChallengeKind } from "@spendid/shared";
import {
	ChefHat,
	type LucideIcon,
	NotebookPen,
	ShoppingBag,
	Sun,
	TrendingDown,
	UtensilsCrossed,
} from "lucide-react";

/** Each challenge's line icon (Plan and Ask); colour comes from CHALLENGE_TINTS. */
export const CHALLENGE_ICONS: Record<ChallengeKind, LucideIcon> = {
	"no-spend-weekend": Sun,
	"cook-at-home": ChefHat,
	"eat-out-cap": UtensilsCrossed,
	"shopping-pause": ShoppingBag,
	"daily-cap": TrendingDown,
	"log-daily": NotebookPen,
};

/** Palette keys (see CategoryIcon's tintStyle) for each challenge's tinted circle. */
export const CHALLENGE_TINTS: Record<ChallengeKind, string> = {
	"no-spend-weekend": "teal",
	"cook-at-home": "amber",
	"eat-out-cap": "orange",
	"shopping-pause": "rose",
	"daily-cap": "blue",
	"log-daily": "violet",
};
