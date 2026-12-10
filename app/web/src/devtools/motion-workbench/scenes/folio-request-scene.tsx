import { RegistryProvider } from "@effect/atom-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import type { Id } from "../../../../convex/_generated/dataModel";
import { anonymousVisitorIdAtom } from "../../../hooks/anonymous-visitor-atoms";
import {
	FolioRequest,
	FolioRescueChip,
	type FolioView,
} from "../../../views/folio-request";
import type { MotionSceneDefinition, MotionSceneProps } from "../types";

const SAMPLE_PROSE = {
	ltr: [
		"Nach dem langen Regen lag der Bahnhof ungewöhnlich still im späten Nachmittagslicht.",
		"Sie stellte den Koffer neben die hölzerne Bank und sah hinüber zum Kiosk, wo noch ein warmes Licht brannte.",
	],
	rtl: [
		"אחרי הגשם הארוך עמדה התחנה שקטה במיוחד באור אחר הצהריים המאוחר.",
		"היא הניחה את המזוודה ליד הספסל מעץ והביטה אל הקיוסק שממול.",
	],
} as const;

function makeMockConvexClient(onMutation?: () => void): ConvexReactClient {
	const client: Pick<ConvexReactClient, "mutation"> = {
		mutation: async () => {
			onMutation?.();
			return null;
		},
	};
	return client as ConvexReactClient;
}

function WorkbenchProviders({
	children,
	onMutation,
}: {
	readonly children: React.ReactNode;
	readonly onMutation?: () => void;
}) {
	const queryClient = useMemo(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: { retry: false, queryFn: async () => undefined },
				},
			}),
		[],
	);
	const convexClient = useMemo(
		() => makeMockConvexClient(onMutation),
		[onMutation],
	);
	const initialValues = useMemo(
		() => [[anonymousVisitorIdAtom, "motion-workbench-visitor"]] as const,
		[],
	);

	return (
		<RegistryProvider initialValues={initialValues}>
			<QueryClientProvider client={queryClient}>
				<ConvexProvider client={convexClient}>
					{children}
				</ConvexProvider>
			</QueryClientProvider>
		</RegistryProvider>
	);
}

function FolioLifecycleCanvas({
	activeStep,
	dir,
	onStepChange,
}: MotionSceneProps) {
	const [awakened, setAwakened] = useState(false);

	// Reset awakened prose highlight when rewinding back to idle.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- resets transient prose highlight when workbench rewinds the scene to idle
	useEffect(() => {
		if (activeStep === "idle") {
			setAwakened(false);
		}
	}, [activeStep]);

	const state: FolioView["state"] =
		activeStep === "running"
			? "Processing"
			: activeStep === "awaken-retire"
				? "Processed"
				: "Unprocessed";

	const folio: FolioView = useMemo(
		() => ({
			folioId: "motion-folio-1" as Id<"folios">,
			start: 0,
			end: 2,
			state,
		}),
		[state],
	);

	const sentences = SAMPLE_PROSE[dir];
	const lang = dir === "rtl" ? "he" : "de";

	return (
		<WorkbenchProviders
			onMutation={() => {
				if (activeStep === "idle") onStepChange("running");
			}}
		>
			<div
				data-slot="text-reader"
				data-motion-stage="folio-request"
				dir={dir}
				lang={lang}
				className="w-full max-w-[38rem] px-6 py-5"
			>
				<FolioRequest
					folio={folio}
					onAwakened={() => setAwakened(true)}
				/>
				<div
					data-motion-anchor="prose"
					data-folio-awakened={awakened || undefined}
					className="space-y-3 rounded-lg px-3 py-1 font-serif text-[1.125rem] leading-[1.7] text-ink"
				>
					{sentences.map((line) => (
						<p key={line}>{line}</p>
					))}
				</div>
			</div>
		</WorkbenchProviders>
	);
}

function FolioEdgeStatesCanvas({
	activeStep,
	dir,
	onStepChange,
}: MotionSceneProps) {
	const state: FolioView["state"] =
		activeStep === "failed"
			? "Failed"
			: activeStep === "retrying"
				? "Processing"
				: "Unprocessed";

	const folio: FolioView = useMemo(
		() => ({
			folioId: "motion-folio-edge" as Id<"folios">,
			start: 0,
			end: 2,
			state,
		}),
		[state],
	);

	const sentences = SAMPLE_PROSE[dir];
	const lang = dir === "rtl" ? "he" : "de";

	return (
		<WorkbenchProviders
			onMutation={() => {
				if (activeStep === "failed") onStepChange("retrying");
			}}
		>
			<div
				data-slot="text-reader"
				data-motion-stage="folio-request-edges"
				dir={dir}
				lang={lang}
				className="relative w-full max-w-[38rem] px-6 py-5"
			>
				<FolioRequest folio={folio} nudged={activeStep === "nudged"} />
				<div
					data-motion-anchor="prose"
					className="space-y-3 rounded-lg px-3 py-1 pb-12 font-serif text-[1.125rem] leading-[1.7] text-ink"
				>
					{sentences.map((line) => (
						<p key={line}>{line}</p>
					))}
				</div>
				{activeStep === "rescue" ? (
					<FolioRescueChip
						folio={folio}
						onDismiss={() => onStepChange("nudged")}
					/>
				) : null}
			</div>
		</WorkbenchProviders>
	);
}

export const folioRequestScene: MotionSceneDefinition = {
	id: "folio-request",
	title: "Folio / Passage Request Lifecycle",
	description:
		"Full activation lifecycle: idle -> running (travelling rail sheen) -> awakened (emerald check + rail fill + prose settle) -> retired hairline.",
	viewport: { width: 720, height: 340 },
	stageSelector: '[data-motion-stage="folio-request"]',
	watchSelectors: [
		'[data-slot="folio-request"]',
		'[data-slot="folio-controls"]',
		'[data-slot="folio-pill"]',
		'[data-slot="folio-rail"]',
		'[data-slot="folio-rail-sheen"]',
		'[data-slot="folio-rail-fill"]',
		'[data-motion-anchor="prose"]',
	],
	anchorSelectors: ['[data-motion-anchor="prose"]'],
	allowPopSelectors: ['[data-slot="folio-rail-sheen"]'],
	steps: [
		{
			id: "idle",
			label: "Idle",
			description: "Resting editorial divider above unprocessed prose.",
			captureMs: [60],
			settleMs: 140,
		},
		{
			id: "running",
			label: "Running",
			description: "Spinner swap + travelling ink sheen across the rail.",
			captureMs: [80, 420],
			settleMs: 560,
		},
		{
			id: "awaken-retire",
			label: "Awaken → Retire",
			description:
				"Emerald confirmation beat followed by 950ms retirement into a calm hairline.",
			captureMs: [60, 260, 620, 965, 1025, 1110, 1280],
			settleMs: 1360,
		},
	],
	Component: FolioLifecycleCanvas,
};

export const folioRequestEdgesScene: MotionSceneDefinition = {
	id: "folio-request-edges",
	title: "Folio / Passage Edge States",
	description:
		"Nudge feedback on tapping visible prose, failure error + accessible retry, and floating mid-passage rescue chip.",
	viewport: { width: 720, height: 360 },
	stageSelector: '[data-motion-stage="folio-request-edges"]',
	watchSelectors: [
		'[data-slot="folio-request"]',
		'[data-slot="folio-pill"]',
		'[data-slot="folio-rail"]',
		'[data-slot="folio-error"]',
		'[data-slot="folio-rescue-chip"]',
		'[data-motion-anchor="prose"]',
	],
	anchorSelectors: ['[data-motion-anchor="prose"]'],
	allowPopSelectors: [
		'[data-slot="folio-error"]',
		'[data-slot="folio-rescue-chip"]',
	],
	steps: [
		{
			id: "nudged",
			label: "Nudged",
			description:
				"Gentle pill pulse when tapping unprocessed prose with divider in view.",
			captureMs: [80, 320],
			settleMs: 380,
		},
		{
			id: "failed",
			label: "Failed",
			description: "Inline error arrival + Try again pill.",
			captureMs: [40, 240],
			settleMs: 320,
		},
		{
			id: "retrying",
			label: "Retrying",
			description: "Recovering from failed back into running.",
			captureMs: [120],
			settleMs: 260,
		},
		{
			id: "rescue",
			label: "Rescue Chip",
			description:
				"Floating capsule when tapping prose with top divider scrolled off-screen.",
			captureMs: [40, 240],
			settleMs: 320,
		},
	],
	Component: FolioEdgeStatesCanvas,
};
