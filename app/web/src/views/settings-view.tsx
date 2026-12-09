import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { Button, Skeleton, Switch, useTheme } from "lego";
import { type ReactNode, useId, useState } from "react";
import { clearClientCachesOnSignOut } from "@/components/app-provider";
import { DataControls } from "@/components/data-controls";
import { authenticatedActorIdAtom } from "@/hooks/anonymous-visitor-atoms";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { useAudioPreferences } from "@/lib/audio-preferences";
import { authClient } from "@/lib/auth-client";
import { useMotionPreference } from "@/lib/motion-preference";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import { ReaderTypographyControls } from "@/workspace/reader-typography-popover";
import { api } from "../../convex/_generated/api";
import { KnowledgeSettingsForm } from "./unit-reading-knowledge-settings";

function SettingsSection({
	title,
	description,
	children,
}: {
	readonly title: string;
	readonly description?: string;
	readonly children: ReactNode;
}) {
	const headingId = useId();
	return (
		<section
			aria-labelledby={headingId}
			className="flex flex-col gap-4 border-t border-hairline pt-6"
		>
			<div>
				<h2
					id={headingId}
					className="text-[0.6875rem] leading-none font-semibold tracking-[0.08em] text-ink-faint uppercase select-none"
				>
					{title}
				</h2>
				{description ? (
					<p className="mt-1.5 text-sm leading-relaxed text-ink-muted text-pretty">
						{description}
					</p>
				) : null}
			</div>
			{children}
		</section>
	);
}

function SettingsToggleRow({
	id,
	title,
	description,
	checked,
	onCheckedChange,
}: {
	readonly id: string;
	readonly title: string;
	readonly description: string;
	readonly checked: boolean;
	readonly onCheckedChange: (checked: boolean) => void;
}) {
	return (
		<label
			htmlFor={id}
			className="flex cursor-pointer items-start justify-between gap-4 py-0.5 select-none"
		>
			<span className="flex min-w-0 flex-1 flex-col gap-0.5">
				<span className="text-sm leading-snug font-medium text-ink">
					{title}
				</span>
				<span className="text-xs leading-relaxed text-ink-muted text-pretty">
					{description}
				</span>
			</span>
			<Switch
				id={id}
				checked={checked}
				onCheckedChange={onCheckedChange}
				className="mt-0.5 shrink-0"
			/>
		</label>
	);
}

function AccountSettingsSection() {
	const userQuery = useQuery(convexQuery(api.users.current, {}));
	const setAuthenticatedActorId = useAtomSet(authenticatedActorIdAtom);
	const [signingOut, setSigningOut] = useState(false);

	const user = userQuery.data;
	if (!user) return null;

	async function handleSignOut() {
		setSigningOut(true);
		try {
			await authClient.signOut();
		} finally {
			setAuthenticatedActorId(null);
			await clearClientCachesOnSignOut();
			setSigningOut(false);
		}
	}

	return (
		<SettingsSection
			title="Account"
			description={`Signed in${user.email ? ` as ${user.email}` : ""}.`}
		>
			<div className="flex items-center justify-between gap-4">
				<div className="min-w-0">
					{user.name ? (
						<p className="truncate text-sm font-medium text-ink">
							{user.name}
						</p>
					) : null}
					{user.email ? (
						<p className="truncate text-xs text-ink-muted">
							{user.email}
						</p>
					) : null}
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={signingOut}
					onClick={() => void handleSignOut()}
				>
					{signingOut ? "Signing out…" : "Sign out"}
				</Button>
			</div>
		</SettingsSection>
	);
}

/** The Settings Menu Item's rung: what this browser shows, and local data controls. */
export function SettingsView() {
	const visitorId = useAnonymousVisitorId();
	const settingsQuery = useQuery(
		convexQuery(api.knowledgeSettings.get, { visitorId }),
	);

	return (
		<div className="flex-1 bg-paper pt-4 pb-[calc(4rem+var(--safe-area-bottom,0px))] text-ink sm:pt-10">
			<div
				className="mx-auto flex w-full flex-col gap-8"
				style={GROUND_COLUMN_STYLE}
			>
				<header>
					<h1 className="text-[1.625rem] leading-[1.15] font-semibold tracking-[-0.025em] text-ink text-balance sm:text-[1.75rem]">
						Settings
					</h1>
				</header>

				<AccountSettingsSection />

				<SettingsSection
					title="Appearance"
					description="Theme, reading typography, and motion in this browser."
				>
					<div className="max-w-sm">
						<ReaderTypographyControls />
					</div>
					<div className="flex flex-col gap-3.5 border-t border-hairline pt-4">
						<SystemThemeSettings />
						<MotionSettings />
					</div>
				</SettingsSection>

				<SettingsSection
					title="Audio"
					description="Choose how pronunciation audio plays in this browser."
				>
					<AudioSettings />
				</SettingsSection>

				<SettingsSection
					title="Knowledge"
					description="Choose which knowledge facets appear inside Reading Blocks for this browser."
				>
					{settingsQuery.isPending ? (
						<div
							className="grid grid-cols-1 gap-3 sm:grid-cols-2"
							role="status"
							aria-label="Loading Knowledge settings"
						>
							{Array.from({ length: 4 }, (_, index) => (
								<Skeleton key={index} className="h-5 w-36" />
							))}
						</div>
					) : settingsQuery.data ? (
						<KnowledgeSettingsForm
							visitorId={visitorId}
							initialSettings={settingsQuery.data}
						/>
					) : (
						<p className="text-sm text-destructive" role="alert">
							{visitorErrorMessage(
								settingsQuery.error,
								"Knowledge settings could not be loaded.",
							)}
						</p>
					)}
				</SettingsSection>

				<DataControls />
			</div>
		</div>
	);
}

function SystemThemeSettings() {
	const { theme, resolvedTheme, setTheme } = useTheme();

	return (
		<SettingsToggleRow
			id="match-system-appearance"
			title="Match system appearance"
			description="Follow your device’s light and dark setting using your preferred light and dark themes."
			checked={theme === "system"}
			onCheckedChange={(checked) =>
				setTheme(checked ? "system" : resolvedTheme)
			}
		/>
	);
}

function MotionSettings() {
	const { preference, setPreference } = useMotionPreference();

	return (
		<SettingsToggleRow
			id="always-play-animations"
			title="Always play animations"
			description="Ignore your system’s Reduce Motion preference throughout Textfresser."
			checked={preference === "ignore"}
			onCheckedChange={(checked) =>
				setPreference(checked ? "ignore" : "respect")
			}
		/>
	);
}

function AudioSettings() {
	const { speakOnClick, setSpeakOnClick } = useAudioPreferences();

	return (
		<SettingsToggleRow
			id="speak-word-on-click"
			title="Speak word on click"
			description="Automatically pronounce a word when its Note opens."
			checked={speakOnClick}
			onCheckedChange={setSpeakOnClick}
		/>
	);
}
