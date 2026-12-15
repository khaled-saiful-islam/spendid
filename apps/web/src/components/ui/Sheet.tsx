import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { t } from "@/i18n";
import { useModal } from "./use-modal";

interface SheetProps {
	open: boolean;
	onClose: () => void;
	title: string;
	children: ReactNode;
}

/**
 * Bottom sheet on phones, centred dialog on larger screens. Esc and backdrop close it.
 * Rendered into <body>, so a blurred or transformed parent can't trap it.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
	const titleId = useId();
	const panelRef = useRef<HTMLDivElement>(null);

	useModal(open, onClose, panelRef);

	return createPortal(
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-50 grid grid-cols-1 items-end sm:place-items-center sm:p-6">
					<motion.button
						type="button"
						aria-label={t("Close")}
						tabIndex={-1}
						className="absolute inset-0 bg-black/40"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={onClose}
					/>
					<motion.div
						ref={panelRef}
						role="dialog"
						aria-modal="true"
						aria-labelledby={titleId}
						tabIndex={-1}
						className="relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-panel bg-surface p-5 pb-safe shadow-float outline-none sm:max-w-lg sm:rounded-panel sm:pb-6"
						initial={{ y: "100%" }}
						animate={{ y: 0 }}
						exit={{ y: "100%" }}
						transition={{ type: "spring", stiffness: 420, damping: 38 }}
					>
						<div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/15 sm:hidden" />
						{/* Stays at the top while the sheet scrolls, so Close is always in reach. */}
						<div className="sticky -top-5 z-10 -mx-5 mb-4 flex items-center justify-between gap-3 bg-surface px-5 py-1">
							<h2
								id={titleId}
								className="text-[1.35rem] font-semibold tracking-[-0.01em]"
							>
								{title}
							</h2>
							<button
								type="button"
								onClick={onClose}
								aria-label={t("Close")}
								className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-surface-2"
							>
								<X className="size-5" />
							</button>
						</div>
						{children}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
