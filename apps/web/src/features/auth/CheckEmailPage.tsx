import { Link } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { MaybeAlert } from "@/components/form/Alert";
import { buttonClass } from "@/components/ui/Button";
import { t } from "@/i18n";
import { authClient } from "@/lib/auth-client";
import { AuthLayout } from "./AuthLayout";

export function CheckEmailPage({ email }: { email?: string }) {
	const [sent, setSent] = useState(false);

	async function resend() {
		if (!email) return;
		await authClient.sendVerificationEmail({
			email,
			callbackURL: "/onboarding",
		});
		setSent(true);
	}

	return (
		<AuthLayout
			title={t("Check your inbox")}
			intro={
				<>
					{t("We sent a confirmation link to")}{" "}
					<strong className="text-ink">{email ?? t("your email")}</strong>.{" "}
					{t("Open it on this device to finish setting up.")}
				</>
			}
			footer={
				<Link
					to="/signin"
					className="font-semibold text-accent underline-offset-4 hover:underline"
				>
					{t("Back to sign in")}
				</Link>
			}
		>
			<motion.div
				initial={{ scale: 0.7, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				transition={{ type: "spring", stiffness: 260, damping: 33 }}
				className="mx-auto grid size-20 place-items-center rounded-full bg-accent-soft text-accent"
			>
				<MailCheck className="size-9" aria-hidden="true" />
			</motion.div>
			<div className="mt-8 space-y-4">
				<MaybeAlert
					tone="success"
					message={
						sent ? t("Sent again. It can take a minute to arrive.") : null
					}
				/>
				{email && !sent && (
					<button
						type="button"
						onClick={resend}
						className={buttonClass(
							"ghost",
							"lg",
							"w-full bg-accent-soft text-accent hover:bg-accent-soft/70",
						)}
					>
						{t("Send the link again")}
					</button>
				)}
				{import.meta.env.DEV && (
					<a
						href="http://localhost:8604"
						target="_blank"
						rel="noreferrer"
						className={buttonClass("ink", "lg", "w-full")}
					>
						{t("Open the dev inbox (Mailpit)")}
					</a>
				)}
			</div>
		</AuthLayout>
	);
}
