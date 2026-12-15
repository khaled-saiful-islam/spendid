import { AnimatePresence, motion, useMotionValue } from "motion/react";
import { useEffect } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { buttonClass } from "@/components/ui/Button";
import { t } from "@/i18n";
import { capture } from "../capture/capture-store";
import { ListeningOrb } from "./ListeningOrb";
import { LiveCatch } from "./LiveCatch";
import { useVoiceCapture } from "./useVoiceCapture";
import { VoiceReview } from "./VoiceReview";

const EXAMPLES = [
	"“Grab 15, coffee 6, and 40 for dinner with Sam”",
	"“Lunch twelve fifty yesterday”",
	"“Teh tarik tiga ringgit”",
];

/** The whole voice flow inside the sheet: listen → read → review → save. */
export function VoiceCapture() {
	const loudness = useMotionValue(0);
	const { phase, live, start, stop, reset } = useVoiceCapture(loudness);

	// Start listening as soon as the sheet opens — one tap from the + button.
	useEffect(() => {
		void start();
		return reset;
	}, [start, reset]);

	if (phase.kind === "review") {
		return (
			<VoiceReview
				result={phase.result}
				onAgain={() => void start()}
				onDone={capture.close}
			/>
		);
	}

	const listening = phase.kind === "listening";
	const hearing = listening && phase.hearing;
	const caught = live.drafts.length > 0;
	const title =
		phase.kind === "starting"
			? t("Getting the mic ready…")
			: phase.kind === "reading"
				? t("Reading your note…")
				: phase.kind === "finishing"
					? t("Catching the last bit…")
					: phase.kind === "error"
						? t("Let's try that again")
						: hearing
							? t("Listening…")
							: t("Say what you spent");

	return (
		<div className="space-y-6 pb-2 text-center">
			<div className="pt-4 pb-2">
				<ListeningOrb
					loudness={loudness}
					hearing={hearing}
					busy={
						phase.kind === "starting" ||
						phase.kind === "reading" ||
						phase.kind === "finishing"
					}
					label={listening ? t("Done talking") : t("Start listening")}
					onClick={
						listening
							? stop
							: phase.kind === "error" || phase.kind === "idle"
								? () => void start()
								: undefined
					}
				/>
			</div>
			<div aria-live="polite">
				<p className="text-[1.4rem] font-semibold tracking-[-0.01em]">
					{title}
				</p>
				<AnimatePresence mode="wait">
					{listening && !hearing && caught && (
						<motion.p
							key="more"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							className="mt-2 text-ink-soft"
						>
							{t("Keep going, or tap Done. You can fix anything next.")}
						</motion.p>
					)}
					{listening && !hearing && !caught && (
						<motion.p
							key="hint"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							className="mx-auto mt-2 max-w-[32ch] text-ink-soft"
						>
							{t("Several things at once is fine. Try {example}", {
								example: t(EXAMPLES[0] ?? ""),
							})}
						</motion.p>
					)}
					{hearing && (
						<motion.p
							key="hearing"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							className="mt-2 text-ink-soft"
						>
							{t("Take your time. Each pause, I write down what you said.")}
						</motion.p>
					)}
				</AnimatePresence>
			</div>
			{(listening || phase.kind === "finishing") && <LiveCatch live={live} />}
			{phase.kind === "error" && (
				<div className="space-y-3 text-left">
					<MaybeAlert tone="error" message={phase.message} />
					<div className="flex flex-wrap justify-center gap-2">
						<button
							type="button"
							onClick={() => void start()}
							className={buttonClass("coin", "md")}
						>
							{t("Try again")}
						</button>
						<button
							type="button"
							onClick={capture.openType}
							className={buttonClass(
								"ghost",
								"md",
								"bg-surface-2 hover:bg-plum-100 dark:hover:bg-plum-700",
							)}
						>
							{t("Type it instead")}
						</button>
					</div>
				</div>
			)}
			{listening && (
				<button
					type="button"
					onClick={stop}
					className={buttonClass("ink", "lg", "w-full")}
				>
					{caught ? t("Done, check {n}", { n: live.drafts.length }) : t("Done")}
				</button>
			)}
			<p className="text-[0.82rem] text-ink-soft">
				{t(
					"Your voice is turned into text and then deleted. It's never stored.",
				)}
			</p>
		</div>
	);
}
