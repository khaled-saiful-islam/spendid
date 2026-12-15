import { msA } from "./ms/a";
import { msB } from "./ms/b";
import { msC } from "./ms/c";
import { msD } from "./ms/d";
import { msE } from "./ms/e";
import { msF } from "./ms/f";
import { msG } from "./ms/g";
import { msH } from "./ms/h";
import { msI } from "./ms/i";
import { msJ } from "./ms/j";

/**
 * Bahasa Melayu. Keys are the English text exactly as written in the app.
 * Missing keys fall back to English, so new screens never break.
 */
export const ms: Record<string, string> = {
	...msA,
	...msB,
	...msC,
	...msD,
	...msE,
	...msF,
	...msG,
	...msH,
	...msI,
	...msJ,
};
