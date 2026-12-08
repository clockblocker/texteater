import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
	FieldTitle,
	Skeleton,
	Switch,
	useTheme,
} from "lego";
import { DataControls } from "@/components/data-controls";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { useAudioPreferences } from "@/lib/audio-preferences";
import { useMotionPreference } from "@/lib/motion-preference";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import { api } from "../../convex/_generated/api";
import { KnowledgeSettingsForm } from "./unit-reading-knowledge-settings";

/** The Settings Menu Item's rung: what this browser shows, and local data controls. */
export function SettingsView() {
	const visitorId = useAnonymousVisitorId();
	const settingsQuery = useQuery(
		convexQuery(api.knowledgeSettings.get, { visitorId }),
	);

	return (
		<div className="flex-1 bg-muted/30 pt-4 pb-12 sm:pt-8">
			<div
				className="mx-auto flex w-full flex-col gap-6"
				style={GROUND_COLUMN_STYLE}
			>
				<header>
					<h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
						Settings
					</h1>
				</header>

				<Card>
					<CardHeader>
						<CardTitle>Appearance</CardTitle>
						<CardDescription>
							Choose how Textfresser looks in this browser.
						</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-4">
						<ThemeSettings />
						<MotionSettings />
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Audio</CardTitle>
						<CardDescription>
							Choose how pronunciation audio plays in this
							browser.
						</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-4">
						<AudioSettings />
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Knowledge</CardTitle>
						<CardDescription>
							Choose which knowledge facets appear inside Reading
							Blocks for this browser.
						</CardDescription>
					</CardHeader>
					<CardContent>
						{settingsQuery.isPending ? (
							<div
								className="grid grid-cols-1 gap-3 sm:grid-cols-2"
								role="status"
								aria-label="Loading Knowledge settings"
							>
								{Array.from({ length: 6 }, (_, index) => (
									<Skeleton
										key={index}
										className="h-5 w-36"
									/>
								))}
							</div>
						) : settingsQuery.data ? (
							<KnowledgeSettingsForm
								visitorId={visitorId}
								initialSettings={settingsQuery.data}
							/>
						) : (
							<p
								className="text-sm text-destructive"
								role="alert"
							>
								{visitorErrorMessage(
									settingsQuery.error,
									"Knowledge settings could not be loaded.",
								)}
							</p>
						)}
					</CardContent>
				</Card>

				<DataControls />
			</div>
		</div>
	);
}

function MotionSettings() {
	const { preference, setPreference } = useMotionPreference();

	return (
		<FieldLabel htmlFor="always-play-animations">
			<Field orientation="horizontal">
				<FieldContent>
					<FieldTitle>Always play animations</FieldTitle>
					<FieldDescription>
						Ignore your system’s Reduce Motion preference throughout
						Textfresser.
					</FieldDescription>
				</FieldContent>
				<Switch
					id="always-play-animations"
					checked={preference === "ignore"}
					onCheckedChange={(checked) =>
						setPreference(checked ? "ignore" : "respect")
					}
				/>
			</Field>
		</FieldLabel>
	);
}

function ThemeSettings() {
	const { theme, setTheme } = useTheme();

	return (
		<FieldLabel htmlFor="dark-mode">
			<Field orientation="horizontal">
				<FieldContent>
					<FieldTitle>Dark mode</FieldTitle>
					<FieldDescription>
						Use the dark appearance throughout Textfresser.
					</FieldDescription>
				</FieldContent>
				<Switch
					id="dark-mode"
					checked={theme === "dark"}
					onCheckedChange={(checked) =>
						setTheme(checked ? "dark" : "light")
					}
				/>
			</Field>
		</FieldLabel>
	);
}

function AudioSettings() {
	const { speakOnClick, setSpeakOnClick } = useAudioPreferences();

	return (
		<FieldLabel htmlFor="speak-word-on-click">
			<Field orientation="horizontal">
				<FieldContent>
					<FieldTitle>Speak word on click</FieldTitle>
					<FieldDescription>
						Automatically pronounce a word when its Note opens.
					</FieldDescription>
				</FieldContent>
				<Switch
					id="speak-word-on-click"
					checked={speakOnClick}
					onCheckedChange={setSpeakOnClick}
				/>
			</Field>
		</FieldLabel>
	);
}
