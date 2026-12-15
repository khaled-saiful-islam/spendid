import {
	CATEGORY_ICONS,
	CATEGORY_TINTS,
	type Category,
	type CategoryIconName,
	CategoryInputSchema,
	type CategoryKind,
	type CategoryTint,
} from "@spendid/shared";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { Field } from "@/components/form/Field";
import { SubmitButton } from "@/components/form/SubmitButton";
import { CategoryIcon } from "@/components/money/CategoryIcon";
import { buttonClass } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { ApiError } from "@/lib/http";
import { moneyApi, refreshMoney } from "@/lib/money-api";
import { subscriptionsQuery } from "@/lib/subscriptions-api";
import { IconPicker, KindPicker, TintPicker } from "./CategoryPickers";

const CATEGORIES_KEY = ["categories"];

function oneOf<T extends string>(list: readonly T[], value: string, or: T): T {
	return (list as readonly string[]).includes(value) ? (value as T) : or;
}

function messageOf(err: unknown): string {
	return err instanceof ApiError
		? err.message
		: t("Couldn't save that. Try again.");
}

interface CategorySheetProps {
	open: boolean;
	onClose: () => void;
	/** The person's own category to edit; nothing to add a new one. */
	category?: Category | null;
	/** Runs with the saved category, e.g. to pick it on an expense. */
	onSaved?: (category: Category) => void;
}

/** Add or change one of the person's own categories. */
export function CategorySheet({
	open,
	onClose,
	category,
	onSaved,
}: CategorySheetProps) {
	return (
		<Sheet
			open={open}
			onClose={onClose}
			title={category ? t("Edit category") : t("New category")}
		>
			{open && (
				<CategoryForm
					key={category?.id ?? "new"}
					category={category ?? null}
					onDone={(saved) => {
						if (saved) onSaved?.(saved);
						onClose();
					}}
				/>
			)}
		</Sheet>
	);
}

function CategoryForm({
	category,
	onDone,
}: {
	category: Category | null;
	onDone: (saved: Category | null) => void;
}) {
	const queryClient = useQueryClient();
	const [name, setName] = useState(category?.name ?? "");
	const [icon, setIcon] = useState<CategoryIconName>(
		oneOf(CATEGORY_ICONS, category?.icon ?? "", "Shapes"),
	);
	const [tint, setTint] = useState<CategoryTint>(
		oneOf(CATEGORY_TINTS, category?.tint ?? "", "blue"),
	);
	const [kind, setKind] = useState<CategoryKind>(category?.kind ?? "want");
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const confirmRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (confirming)
			confirmRef.current?.scrollIntoView({
				behavior: "smooth",
				block: "nearest",
			});
	}, [confirming]);

	async function submit(e: FormEvent) {
		e.preventDefault();
		// The sheet can open from inside another form (an expense); React events cross portals.
		e.stopPropagation();
		const parsed = CategoryInputSchema.safeParse({ name, icon, tint, kind });
		if (!parsed.success)
			return setError(t(parsed.error.issues[0]?.message ?? "Check the name."));
		setPending(true);
		setError(null);
		try {
			const saved = category
				? await moneyApi.updateCategory(category.id, parsed.data)
				: await moneyApi.createCategory(parsed.data);
			await queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
			toast(category ? t("Category saved") : t("Category added"));
			onDone(saved);
		} catch (err) {
			setError(messageOf(err));
		} finally {
			setPending(false);
		}
	}

	async function remove() {
		if (!category) return;
		setPending(true);
		setError(null);
		try {
			await moneyApi.deleteCategory(category.id);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY }),
				// Its subscriptions moved to Other on the server.
				queryClient.invalidateQueries({
					queryKey: subscriptionsQuery.queryKey,
				}),
				refreshMoney(queryClient),
			]);
			toast(t("Category deleted"));
			onDone(null);
		} catch (err) {
			setError(messageOf(err));
			setConfirming(false);
		} finally {
			setPending(false);
		}
	}

	return (
		<form onSubmit={submit} className="space-y-6" noValidate>
			<div className="flex items-center gap-3 rounded-panel bg-surface-2 p-3">
				<CategoryIcon icon={icon} tint={tint} size="lg" />
				<span className="min-w-0 flex-1 truncate text-[1.05rem] font-semibold">
					{name.trim() || t("Your category")}
				</span>
			</div>

			<Field
				label={t("Name")}
				value={name}
				onChange={(e) => setName(e.target.value)}
				maxLength={30}
				autoComplete="off"
				placeholder={t("e.g. Pet care")}
				required
			/>
			<TintPicker value={tint} onChange={setTint} />
			<IconPicker value={icon} tint={tint} onChange={setIcon} />
			<KindPicker value={kind} onChange={setKind} />

			<div className="space-y-3">
				<MaybeAlert tone="error" message={error} />
				<SubmitButton pending={pending} pendingLabel={t("Saving…")}>
					{category ? t("Save changes") : t("Add category")}
				</SubmitButton>
				{category && !confirming && (
					<button
						type="button"
						onClick={() => setConfirming(true)}
						className={buttonClass("ghost", "md", "w-full text-over")}
					>
						<Trash2 className="size-4" aria-hidden="true" />
						{t("Delete category")}
					</button>
				)}
				{category && confirming && (
					<div
						ref={confirmRef}
						role="alertdialog"
						aria-label={t("Delete category")}
						className="rounded-panel bg-over/8 p-4"
					>
						<p className="font-semibold">
							{t("Delete {name}?", { name: category.name })}
						</p>
						<p className="mt-0.5 text-[0.9rem] text-ink-soft">
							{t("Its expenses and bills move to Other. Its budget goes too.")}
						</p>
						<div className="mt-3 grid grid-cols-2 gap-2">
							<button
								type="button"
								onClick={() => setConfirming(false)}
								className={buttonClass("ghost", "md", "bg-surface")}
							>
								{t("Keep it")}
							</button>
							<button
								type="button"
								onClick={() => void remove()}
								disabled={pending}
								className="inline-flex h-11 items-center justify-center rounded-full bg-over px-5 text-[0.95rem] font-semibold text-white transition-transform active:scale-[0.97] disabled:opacity-50"
							>
								{t("Delete")}
							</button>
						</div>
					</div>
				)}
			</div>
		</form>
	);
}
