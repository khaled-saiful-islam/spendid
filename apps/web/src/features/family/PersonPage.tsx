import {
	type FamilyPerson,
	LEVEL_INFO,
	type ShareLevel,
} from "@spendid/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	Eye,
	PauseCircle,
	PlayCircle,
	UserMinus,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonClass } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toast";
import { t as tr } from "@/i18n";
import { cn } from "@/lib/cn";
import {
	familyApi,
	familyQuery,
	previewQuery,
	refreshFamily,
	viewQuery,
} from "@/lib/family-api";
import { ApiError } from "@/lib/http";
import { Avatar, LevelPicker, relationLabel, sinceLabel } from "./parts";
import { SharedViewCard } from "./SharedViewCard";

type Tab = "theirs" | "mine";

function TheirSide({ person }: { person: FamilyPerson }) {
	const { data, isPending, error } = useQuery(viewQuery(person.userId));
	if (isPending)
		return <div className="h-48 animate-pulse rounded-panel bg-surface-2" />;
	if (error || !data)
		return (
			<p className="rounded-panel bg-surface p-5 text-ink-soft shadow-lift">
				{tr("{name} isn't sharing anything with you yet.", {
					name: person.name,
				})}
			</p>
		);
	return <SharedViewCard view={data} ownerId={person.userId} />;
}

function MySide({ person }: { person: FamilyPerson }) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { data: preview } = useQuery(previewQuery(person.userId));
	const current = person.iShare;
	const [level, setLevel] = useState<ShareLevel>(current?.level ?? "totals");
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [leaving, setLeaving] = useState(false);
	const paused = current?.paused ?? false;

	async function save(
		next: { level: ShareLevel; paused: boolean },
		message: string,
	) {
		setPending(true);
		setError(null);
		try {
			await familyApi.share(person.userId, next);
			await refreshFamily(queryClient);
			toast(message);
		} catch (err) {
			setError(
				err instanceof ApiError ? err.message : tr("Couldn't save. Try again."),
			);
		}
		setPending(false);
	}

	async function leave() {
		try {
			await familyApi.leave(person.userId);
			// Leave this page first so it doesn't refetch a view that no longer exists.
			await navigate({ to: "/app/family" });
			await refreshFamily(queryClient);
			toast(
				tr("You left {name}'s circle. Nothing is shared between you now.", {
					name: person.name,
				}),
			);
		} catch (err) {
			toast(
				err instanceof ApiError
					? err.message
					: tr("Couldn't do that. Try again."),
			);
		}
	}

	return (
		<div className="space-y-6">
			<form
				className="space-y-4 rounded-panel bg-surface p-5 shadow-lift"
				onSubmit={(e) => {
					e.preventDefault();
					void save(
						{ level, paused },
						tr("{name} now sees: {level}. We let them know.", {
							name: person.name,
							level: tr(LEVEL_INFO[level].label).toLowerCase(),
						}),
					);
				}}
			>
				<LevelPicker
					legend={tr("What {name} can see", { name: person.name })}
					name="my-level"
					value={level}
					onChange={setLevel}
				/>
				<MaybeAlert tone="error" message={error} />
				<SubmitButton pending={pending} variant="ink">
					{tr("Save what I share")}
				</SubmitButton>
				<button
					type="button"
					disabled={pending}
					onClick={() =>
						void save(
							{ level: current?.level ?? level, paused: !paused },
							paused
								? tr("Sharing with {name} is back on.", { name: person.name })
								: tr("Sharing with {name} is paused.", { name: person.name }),
						)
					}
					className={buttonClass(
						"ghost",
						"lg",
						"w-full bg-accent-soft text-accent hover:bg-accent-soft/70",
					)}
				>
					{paused ? (
						<PlayCircle className="size-5" aria-hidden="true" />
					) : (
						<PauseCircle className="size-5" aria-hidden="true" />
					)}
					{paused ? tr("Turn sharing back on") : tr("Pause sharing")}
				</button>
			</form>

			<section aria-labelledby="preview-heading" className="space-y-2.5">
				<h3
					id="preview-heading"
					className="flex items-center gap-2 px-1 text-[1.2rem] leading-tight font-semibold tracking-[-0.01em]"
				>
					<Eye className="size-5 shrink-0 text-accent" aria-hidden="true" />
					{tr("Exactly what {name} sees", { name: person.name })}
				</h3>
				{preview ? (
					<SharedViewCard view={preview} ownerId={null} />
				) : (
					<div className="h-40 animate-pulse rounded-panel bg-surface-2" />
				)}
			</section>

			<button
				type="button"
				onClick={() => setLeaving(true)}
				className="inline-flex items-center gap-2 font-semibold text-over underline-offset-4 hover:underline"
			>
				<UserMinus className="size-5" aria-hidden="true" />{" "}
				{tr("Stop sharing and leave each other's circle")}
			</button>
			<Sheet
				open={leaving}
				onClose={() => setLeaving(false)}
				title={tr("Leave {name}'s circle?", { name: person.name })}
			>
				<div className="space-y-4">
					<p className="text-ink-soft">
						{tr(
							"Neither of you will see anything of the other any more, and shared jars between you stop. Your own money stays exactly as it is. We'll let {name} know.",
							{ name: person.name },
						)}
					</p>
					<button
						type="button"
						onClick={() => void leave()}
						className="h-14 w-full rounded-full bg-over font-semibold text-white"
					>
						{tr("Leave circle")}
					</button>
				</div>
			</Sheet>
		</div>
	);
}

/** One person: what they share with me, and what I share with them (with a live preview). */
export function PersonPage({ userId }: { userId: string }) {
	const { data } = useQuery(familyQuery);
	const [tab, setTab] = useState<Tab>("theirs");
	if (!data)
		return <div className="h-64 animate-pulse rounded-panel bg-surface-2" />;
	const person = data.people.find((p) => p.userId === userId);
	if (!person)
		return (
			<div className="space-y-4">
				<p className="text-ink-soft">
					{tr("This person isn't in your circle any more.")}
				</p>
				<Link to="/app/family" className={buttonClass("ink", "md")}>
					{tr("Back to Family")}
				</Link>
			</div>
		);

	return (
		<div className="space-y-6">
			<Link
				to="/app/family"
				className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 font-medium text-accent hover:bg-accent-soft"
			>
				<ArrowLeft className="size-5" aria-hidden="true" /> {tr("Family")}
			</Link>
			<PageHeader
				lead={<Avatar name={person.name} seed={person.userId} size="md" />}
				title={person.name}
				sub={tr("Your {relation}, in your circle since {date}", {
					relation: relationLabel(person.relation).toLowerCase(),
					date: sinceLabel(person.since),
				})}
			/>
			<div
				role="tablist"
				aria-label={tr("Sharing")}
				className="relative grid grid-cols-2 rounded-full bg-surface p-1 shadow-lift"
			>
				{(["theirs", "mine"] as const).map((t) => (
					<button
						key={t}
						type="button"
						role="tab"
						aria-selected={tab === t}
						onClick={() => setTab(t)}
						className={cn(
							"relative z-10 min-h-11 rounded-full px-3 py-2 font-semibold transition-colors",
							tab === t ? "text-plum-50 dark:text-plum-900" : "text-ink-soft",
						)}
					>
						{tab === t && (
							<motion.span
								layoutId="person-tab"
								className="absolute inset-0 -z-10 rounded-full bg-plum-900 dark:bg-plum-50"
								transition={{ type: "spring", stiffness: 420, damping: 41 }}
							/>
						)}
						{t === "theirs"
							? tr("{name} shares", { name: person.name })
							: tr("You share")}
					</button>
				))}
			</div>
			<div role="tabpanel">
				{tab === "theirs" ? (
					<TheirSide person={person} />
				) : (
					<MySide key={person.iShare?.updatedAt ?? "none"} person={person} />
				)}
			</div>
		</div>
	);
}
