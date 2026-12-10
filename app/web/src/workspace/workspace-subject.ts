/**
 * tf-demo's workspace Subjects: a Section showing its Codex, a Scroll, with
 * the occurrence Go to source lands on and its title, or a Note with the
 * Presentation context that opened it. Their keys, and the guard Workspace Persistence reads them
 * back through.
 */
import { isRecord } from "common-utils";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type {
	AttestationNoteTarget,
	ComparativeLensAxis,
	ContrastTarget,
	FacetedLensId,
	GuideTarget,
	LemmaNoteTarget,
	LensTarget,
	MatrixLensId,
	ReadingNoteTarget,
	ScrollTarget,
	SectionTarget,
	ShadowNoteTarget,
	SurfaceNoteTarget,
} from "../../shared/navigation";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";

/**
 * The Cards a running Resolution deals before it commits; its Lemma and
 * Surface are dealt at commit, as stored Notes.
 */
export type ResolutionStepKind = "Reading" | "Attestation";

export type ResolutionStepTarget = {
	readonly kind: "ResolutionStep";
	readonly requestId: string;
	readonly stepKind: ResolutionStepKind;
};

type WorkspaceNoteTarget =
	| ReadingNoteTarget
	| LemmaNoteTarget
	| SurfaceNoteTarget
	| AttestationNoteTarget
	| ShadowNoteTarget
	| ResolutionStepTarget;

export type WorkspaceTarget =
	| SectionTarget
	| ScrollTarget
	| GuideTarget
	| LensTarget
	| ContrastTarget
	| WorkspaceNoteTarget;

type SurfaceNotePresentationContext = {
	/** Selects one of the aggregate Surface Note's analyses for this Presentation. */
	readonly activeAnalysisKey: Id<"surfaces">;
	/** The Reading the Deck leads to, whose frame slots the Surface's line (#1293). */
	readonly activeReadingId?: Id<"readings">;
};

export type AttestationNotePresentationContext = {
	/**
	 * The Segment the click that dealt this Attestation landed on, so its
	 * title emphasises that piece of the unit.
	 */
	readonly clickedSegmentIndex: number;
};

export type LemmaNotePresentationContext = {
	/** The Reading the click that dealt this Lemma resolved to, which its caption marks. */
	readonly activeReadingId: Id<"readings">;
};

export type ReadingNotePresentationContext = {
	/**
	 * The Resolution this Reading was just committed from. While the stored
	 * Note loads, its Presentation keeps showing the resolving Note instead of
	 * a skeleton.
	 */
	readonly resolutionRequestId?: string;
	/** Active Deck Surface for Click-1 Authored Guide evaluation (ADR 0058). */
	readonly activeSurfaceId?: Id<"surfaces">;
	/** Active Deck Attestation for Click-1 Authored Guide evaluation (ADR 0058). */
	readonly activeAttestationId?: Id<"attestations">;
	/** Whether the current click's Deck dealt a Surface or Attestation Tail Card. */
	readonly hasDeckTail?: boolean;
};

type SegmentSelectionResult = FunctionReturnType<
	typeof api.resolutionSessions.selectSegment
>;

/** The route intake stored for a clicked unit, when it stored one. */
export type UnitRoute = Exclude<
	NonNullable<
		Extract<SegmentSelectionResult, { kind: "Resolving" }>["unitRoute"]
	>,
	"Unresolved"
>;

const SEED_SEGMENT_KINDS = new Set([
	"ResolvableText",
	"OpaqueText",
	"Whitespace",
	"Punctuation",
]);

export type ResolvingSeedSegment = {
	readonly kind:
		| "ResolvableText"
		| "OpaqueText"
		| "Whitespace"
		| "Punctuation";
	readonly text: string;
	readonly fusionGroup?: number;
};

/**
 * Lightweight client-side click snapshot captured from the Sentence the
 * Visitor clicked, so Frame 0 of a brand-new Resolution renders the clicked
 * words and SourceQuote immediately before `getResolutionNote` arrives.
 */
export type ResolvingReadingSeed = {
	readonly segments: readonly ResolvingSeedSegment[];
	readonly memberSegmentIndices: readonly number[];
	readonly clickedSegmentIndex: number;
	readonly language: SupportedTargetLanguage;
	readonly scrollId?: string;
	readonly scrollTitle?: string;
};

export type ResolutionStepPresentationContext = {
	/**
	 * The clicked unit's route, which lays the Reading step out before the
	 * Session's first result arrives.
	 */
	readonly unitRoute?: UnitRoute;
	/**
	 * Client-side click context captured from the clicked Sentence so Frame 0
	 * renders real words and SourceQuote with zero blank-bone flash.
	 */
	readonly initialSeed?: ResolvingReadingSeed;
};

export type NotePresentationContext =
	| SurfaceNotePresentationContext
	| AttestationNotePresentationContext
	| LemmaNotePresentationContext
	| ReadingNotePresentationContext
	| ResolutionStepPresentationContext;

type ContextualSurfaceNoteSubject = {
	readonly kind: "Note";
	readonly target: SurfaceNoteTarget;
	readonly presentationContext?: SurfaceNotePresentationContext;
};

type ContextualAttestationNoteSubject = {
	readonly kind: "Note";
	readonly target: AttestationNoteTarget;
	readonly presentationContext?: AttestationNotePresentationContext;
};

type ContextualLemmaNoteSubject = {
	readonly kind: "Note";
	readonly target: LemmaNoteTarget;
	readonly presentationContext?: LemmaNotePresentationContext;
};

type ContextualReadingNoteSubject = {
	readonly kind: "Note";
	readonly target: ReadingNoteTarget;
	readonly presentationContext?: ReadingNotePresentationContext;
};

type ContextualResolutionStepSubject = {
	readonly kind: "Note";
	readonly target: ResolutionStepTarget;
	readonly presentationContext?: ResolutionStepPresentationContext;
};

type ContextFreeNoteSubject = {
	readonly kind: "Note";
	readonly target: Exclude<
		WorkspaceNoteTarget,
		| SurfaceNoteTarget
		| AttestationNoteTarget
		| LemmaNoteTarget
		| ReadingNoteTarget
		| ResolutionStepTarget
	>;
	readonly presentationContext?: never;
};

/**
 * A Scroll as a workspace Subject: which Scroll, what the Library called it, and
 * for a Cover pushed by Go to source, the occurrence it lands on.
 */
export type ScrollSubjectTarget = ScrollTarget;

export type WorkspaceSubject =
	| { readonly kind: "Section"; readonly target: SectionTarget }
	| { readonly kind: "Scroll"; readonly target: ScrollSubjectTarget }
	| { readonly kind: "Guide"; readonly target: GuideTarget }
	| { readonly kind: "Lens"; readonly target: LensTarget }
	| { readonly kind: "Contrast"; readonly target: ContrastTarget }
	| ContextualSurfaceNoteSubject
	| ContextualAttestationNoteSubject
	| ContextualLemmaNoteSubject
	| ContextualReadingNoteSubject
	| ContextualResolutionStepSubject
	| ContextFreeNoteSubject;

export function workspaceSubjectFor(
	target: SurfaceNoteTarget,
	presentationContext?: SurfaceNotePresentationContext,
): ContextualSurfaceNoteSubject;
export function workspaceSubjectFor(
	target: AttestationNoteTarget,
	presentationContext?: AttestationNotePresentationContext,
): ContextualAttestationNoteSubject;
export function workspaceSubjectFor(
	target: LemmaNoteTarget,
	presentationContext?: LemmaNotePresentationContext,
): ContextualLemmaNoteSubject;
export function workspaceSubjectFor(
	target: ReadingNoteTarget,
	presentationContext?: ReadingNotePresentationContext,
): ContextualReadingNoteSubject;
export function workspaceSubjectFor(
	target: ResolutionStepTarget,
	presentationContext?: ResolutionStepPresentationContext,
): ContextualResolutionStepSubject;
export function workspaceSubjectFor(
	target: Exclude<
		WorkspaceTarget,
		| SurfaceNoteTarget
		| AttestationNoteTarget
		| LemmaNoteTarget
		| ReadingNoteTarget
		| ResolutionStepTarget
	>,
): Exclude<
	WorkspaceSubject,
	| ContextualSurfaceNoteSubject
	| ContextualAttestationNoteSubject
	| ContextualLemmaNoteSubject
	| ContextualReadingNoteSubject
	| ContextualResolutionStepSubject
>;
export function workspaceSubjectFor(
	target: WorkspaceTarget,
	presentationContext?: NotePresentationContext,
): WorkspaceSubject;
export function workspaceSubjectFor(
	target: WorkspaceTarget,
	presentationContext?: NotePresentationContext,
): WorkspaceSubject {
	if (target.kind === "Section") return { kind: "Section", target };
	if (target.kind === "Scroll") return { kind: "Scroll", target };
	if (target.kind === "Guide") return { kind: "Guide", target };
	if (target.kind === "Lens") return { kind: "Lens", target };
	if (target.kind === "Contrast") return { kind: "Contrast", target };
	if (
		target.kind === "Surface" &&
		presentationContext &&
		"activeAnalysisKey" in presentationContext
	)
		return { kind: "Note", target, presentationContext };
	if (
		target.kind === "Attestation" &&
		presentationContext &&
		"clickedSegmentIndex" in presentationContext
	)
		return { kind: "Note", target, presentationContext };
	if (
		target.kind === "Lemma" &&
		presentationContext &&
		"activeReadingId" in presentationContext &&
		!("activeAnalysisKey" in presentationContext)
	)
		return { kind: "Note", target, presentationContext };
	if (
		target.kind === "Reading" &&
		presentationContext &&
		("resolutionRequestId" in presentationContext ||
			"activeSurfaceId" in presentationContext ||
			"activeAttestationId" in presentationContext ||
			"hasDeckTail" in presentationContext)
	)
		return { kind: "Note", target, presentationContext };
	if (
		target.kind === "ResolutionStep" &&
		presentationContext &&
		("unitRoute" in presentationContext ||
			"initialSeed" in presentationContext)
	)
		return { kind: "Note", target, presentationContext };
	return { kind: "Note", target } as WorkspaceSubject;
}

function lensSubjectKey(target: LensTarget): string {
	switch (target.lensKind) {
		case "faceted":
			return `Lens:faceted:${target.language}:${target.lensId}:${target.facetKey ?? ""}`;
		case "matrix":
			return `Lens:matrix:${target.language}:${target.lensId}`;
		case "comparative":
			return `Lens:comparative:${target.language}:${target.axis}`;
		case "hub":
			return `Lens:hub:${target.language}:${target.canonicalForm}:${target.family ?? ""}:${target.formKind ?? ""}`;
	}
}

export function workspaceSubjectKey(subject: WorkspaceSubject): string {
	const { target } = subject;
	switch (target.kind) {
		case "Section":
			return `Section:${target.sectionId}`;
		case "Scroll":
			return `Scroll:${target.scrollId}`;
		case "Guide":
			return `Guide:${target.guideId}`;
		case "Lens":
			return lensSubjectKey(target);
		case "Contrast":
			return `Contrast:${target.language}:${[...target.readingIds].sort().join(",")}`;
		case "Reading":
			return `Reading:${target.readingId}`;
		case "Lemma":
			return `Lemma:${target.lemmaId}`;
		case "Surface":
			return `Surface:${target.language}:${target.normalizedSurface}`;
		case "Attestation":
			return `Attestation:${target.attestationId}`;
		case "Shadow":
			return `Shadow:${target.shadowId}`;
		case "ResolutionStep":
			return `ResolutionStep:${target.requestId}:${target.stepKind}`;
	}
}

/**
 * Stable React mount key for a workspace Subject. A Reading ResolutionStep
 * and the committed Reading Note that replaces it in the same Deck card slot
 * share `ReadingSlot:${requestId}` so `ReconcileDeck` upgrades in place with
 * zero unmount/remount or animation replay.
 */
export function workspaceSubjectMountKey(subject: WorkspaceSubject): string {
	const { target } = subject;
	if (target.kind === "ResolutionStep" && target.stepKind === "Reading") {
		return `ReadingSlot:${target.requestId}`;
	}
	if (
		target.kind === "Reading" &&
		"presentationContext" in subject &&
		subject.presentationContext &&
		"resolutionRequestId" in subject.presentationContext &&
		subject.presentationContext.resolutionRequestId
	) {
		return `ReadingSlot:${subject.presentationContext.resolutionRequestId}`;
	}
	return workspaceSubjectKey(subject);
}

export function isWorkspaceSubject(value: unknown): value is WorkspaceSubject {
	if (!isRecord(value) || !isRecord(value.target)) return false;
	const target = value.target;
	if (value.kind === "Section" && target.kind === "Section") {
		return (
			typeof target.sectionId === "string" &&
			isOptionalString(target.title) &&
			value.presentationContext === undefined
		);
	}
	if (value.kind === "Scroll" && target.kind === "Scroll") {
		return (
			typeof target.scrollId === "string" &&
			isOptionalString(target.focusAttestationId) &&
			isOptionalString(target.title) &&
			value.presentationContext === undefined
		);
	}
	if (value.kind === "Guide" && target.kind === "Guide") {
		return (
			typeof target.guideId === "string" &&
			target.guideId.length > 0 &&
			isOptionalString(target.title) &&
			value.presentationContext === undefined
		);
	}
	if (value.kind === "Lens" && target.kind === "Lens") {
		return value.presentationContext === undefined && isLensTarget(target);
	}
	if (value.kind === "Contrast" && target.kind === "Contrast") {
		return (
			value.presentationContext === undefined &&
			isSupportedTargetLanguage(target.language) &&
			Array.isArray(target.readingIds) &&
			target.readingIds.length >= 2 &&
			target.readingIds.length <= 4 &&
			target.readingIds.every(
				(id) => typeof id === "string" && id.length > 0,
			)
		);
	}
	if (value.kind !== "Note") return false;
	switch (target.kind) {
		case "Reading":
			return (
				typeof target.readingId === "string" &&
				isReadingNotePresentationContext(value.presentationContext)
			);
		case "Lemma":
			return (
				typeof target.lemmaId === "string" &&
				isLemmaNotePresentationContext(value.presentationContext)
			);
		case "Surface":
			return (
				isSupportedTargetLanguage(target.language) &&
				typeof target.normalizedSurface === "string" &&
				isSurfaceNotePresentationContext(value.presentationContext)
			);
		case "Attestation":
			return (
				typeof target.attestationId === "string" &&
				isAttestationNotePresentationContext(value.presentationContext)
			);
		case "Shadow":
			return (
				typeof target.shadowId === "string" &&
				value.presentationContext === undefined
			);
		case "ResolutionStep":
			return (
				typeof target.requestId === "string" &&
				isResolutionStepKind(target.stepKind) &&
				isResolutionStepPresentationContext(value.presentationContext)
			);
		default:
			return false;
	}
}

function isReadingNotePresentationContext(
	value: unknown,
): value is ReadingNotePresentationContext | undefined {
	return (
		value === undefined ||
		(isRecord(value) &&
			isOptionalString(value.resolutionRequestId) &&
			isOptionalString(value.activeSurfaceId) &&
			isOptionalString(value.activeAttestationId) &&
			(value.hasDeckTail === undefined ||
				typeof value.hasDeckTail === "boolean"))
	);
}

function isAttestationNotePresentationContext(
	value: unknown,
): value is AttestationNotePresentationContext | undefined {
	return (
		value === undefined ||
		(isRecord(value) &&
			typeof value.clickedSegmentIndex === "number" &&
			Number.isSafeInteger(value.clickedSegmentIndex))
	);
}

function isLemmaNotePresentationContext(
	value: unknown,
): value is LemmaNotePresentationContext | undefined {
	return (
		value === undefined ||
		(isRecord(value) && typeof value.activeReadingId === "string")
	);
}

function isSurfaceNotePresentationContext(
	value: unknown,
): value is SurfaceNotePresentationContext | undefined {
	return (
		value === undefined ||
		(isRecord(value) &&
			typeof value.activeAnalysisKey === "string" &&
			isOptionalString(value.activeReadingId))
	);
}

function isUnitRoute(value: unknown): value is UnitRoute {
	return (
		isRecord(value) &&
		isSupportedTargetLanguage(value.language) &&
		typeof value.family === "string" &&
		typeof value.kind === "string"
	);
}

function isResolvingSeedSegment(value: unknown): value is ResolvingSeedSegment {
	return (
		isRecord(value) &&
		typeof value.kind === "string" &&
		SEED_SEGMENT_KINDS.has(value.kind) &&
		typeof value.text === "string" &&
		(value.fusionGroup === undefined ||
			(typeof value.fusionGroup === "number" &&
				Number.isSafeInteger(value.fusionGroup)))
	);
}

function isResolvingReadingSeed(value: unknown): value is ResolvingReadingSeed {
	return (
		isRecord(value) &&
		Array.isArray(value.segments) &&
		value.segments.every(isResolvingSeedSegment) &&
		Array.isArray(value.memberSegmentIndices) &&
		value.memberSegmentIndices.every(
			(index) => typeof index === "number" && Number.isSafeInteger(index),
		) &&
		typeof value.clickedSegmentIndex === "number" &&
		Number.isSafeInteger(value.clickedSegmentIndex) &&
		isSupportedTargetLanguage(value.language) &&
		isOptionalString(value.scrollId) &&
		isOptionalString(value.scrollTitle)
	);
}

function isResolutionStepPresentationContext(
	value: unknown,
): value is ResolutionStepPresentationContext | undefined {
	return (
		value === undefined ||
		(isRecord(value) &&
			(value.unitRoute === undefined || isUnitRoute(value.unitRoute)) &&
			(value.initialSeed === undefined ||
				isResolvingReadingSeed(value.initialSeed)))
	);
}

function isResolutionStepKind(value: unknown): value is ResolutionStepKind {
	return value === "Reading" || value === "Attestation";
}

export function unitRouteOf(
	context: NotePresentationContext | undefined,
): UnitRoute | undefined {
	return context && "unitRoute" in context ? context.unitRoute : undefined;
}

export function initialSeedOf(
	context: NotePresentationContext | undefined,
): ResolvingReadingSeed | undefined {
	return context && "initialSeed" in context
		? context.initialSeed
		: undefined;
}

export function clickedSegmentIndexOf(
	context: NotePresentationContext | undefined,
): number | undefined {
	return context && "clickedSegmentIndex" in context
		? context.clickedSegmentIndex
		: undefined;
}

export function activeReadingIdOf(
	context: NotePresentationContext | undefined,
): Id<"readings"> | undefined {
	return context && "activeReadingId" in context
		? context.activeReadingId
		: undefined;
}

export function activeAnalysisKeyOf(
	context: NotePresentationContext | undefined,
): Id<"surfaces"> | undefined {
	return context && "activeAnalysisKey" in context
		? context.activeAnalysisKey
		: undefined;
}

export function activeSurfaceIdOf(
	context: NotePresentationContext | undefined,
): Id<"surfaces"> | undefined {
	return context && "activeSurfaceId" in context
		? context.activeSurfaceId
		: undefined;
}

export function activeAttestationIdOf(
	context: NotePresentationContext | undefined,
): Id<"attestations"> | undefined {
	return context && "activeAttestationId" in context
		? context.activeAttestationId
		: undefined;
}

function isOptionalString(value: unknown): boolean {
	return value === undefined || typeof value === "string";
}

const FACETED_LENS_IDS: ReadonlySet<string> = new Set<FacetedLensId>([
	"konnektoren",
	"modalpartikeln",
	"adpositions",
	"wh-adverbs",
	"government",
]);

const MATRIX_LENS_IDS: ReadonlySet<string> = new Set<MatrixLensId>([
	"pronominaladverbien",
	"de-posture-motion",
]);

const COMPARATIVE_LENS_AXES: ReadonlySet<string> = new Set<ComparativeLensAxis>(
	["causativeOf", "converse", "antonym"],
);

function isLensTarget(target: Record<string, unknown>): boolean {
	if (!isSupportedTargetLanguage(target.language)) return false;
	switch (target.lensKind) {
		case "faceted":
			return (
				typeof target.lensId === "string" &&
				FACETED_LENS_IDS.has(target.lensId) &&
				isOptionalString(target.facetKey)
			);
		case "matrix":
			return (
				typeof target.lensId === "string" &&
				MATRIX_LENS_IDS.has(target.lensId)
			);
		case "comparative":
			return (
				typeof target.axis === "string" &&
				COMPARATIVE_LENS_AXES.has(target.axis)
			);
		case "hub":
			return (
				typeof target.canonicalForm === "string" &&
				target.canonicalForm.length > 0 &&
				isOptionalString(target.family) &&
				isOptionalString(target.formKind) &&
				isOptionalString(target.shadowId)
			);
		default:
			return false;
	}
}
