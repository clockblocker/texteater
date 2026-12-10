import { CodexView } from "@/views/codex-view";
import { GuideSheetView } from "@/views/guide-sheet-view";
import { ContrastSheetView } from "@/views/lenses/contrast-sheet-view";
import { LensSheetView } from "@/views/lenses/lens-sheet-view";
import { ResolutionStepNoteView } from "@/views/resolution-note-view";
import { RouteNoteView } from "@/views/route-note-view";
import { ScrollView } from "@/views/scroll-view";
import { ShadowNoteView } from "@/views/shadow-note-view";
import { UnitReadingNoteView } from "@/views/unit-reading-note-view";
import {
	activeAnalysisKeyOf,
	activeReadingIdOf,
	clickedSegmentIndexOf,
	initialSeedOf,
	unitRouteOf,
	type WorkspaceSubject,
	workspaceSubjectKey,
	workspaceSubjectMountKey,
} from "@/workspace/workspace-subject";

/** Maps one workspace Subject to the view that presents it, as a Card or a Sheet. */
export function renderApplicationSubject(
	subject: WorkspaceSubject,
	presentation: "Card" | "Sheet",
) {
	const { target } = subject;
	switch (target.kind) {
		case "Section":
			return <CodexView key={target.sectionId} target={target} />;
		case "Scroll":
			return <ScrollView key={target.scrollId} target={target} />;
		case "Guide":
			return (
				<GuideSheetView
					key={target.guideId}
					target={target}
					presentation={presentation}
				/>
			);
		case "Lens":
			return (
				<LensSheetView
					key={workspaceSubjectKey(subject)}
					target={target}
					presentation={presentation}
				/>
			);
		case "Contrast":
			return (
				<ContrastSheetView
					key={workspaceSubjectKey(subject)}
					target={target}
					presentation={presentation}
				/>
			);
		case "Reading":
			return (
				<UnitReadingNoteView
					key={workspaceSubjectMountKey(subject)}
					target={target}
					presentation={presentation}
					{...readingContextProps(subject)}
				/>
			);
		case "Lemma":
		case "Surface":
		case "Attestation":
			return (
				<RouteNoteView
					key={workspaceSubjectKey(subject)}
					target={target}
					presentation={presentation}
					activeAnalysisKey={
						target.kind === "Surface" &&
						"presentationContext" in subject
							? activeAnalysisKeyOf(subject.presentationContext)
							: undefined
					}
					clickedSegmentIndex={
						target.kind === "Attestation" &&
						"presentationContext" in subject
							? clickedSegmentIndexOf(subject.presentationContext)
							: undefined
					}
					activeReadingId={
						(target.kind === "Lemma" ||
							target.kind === "Surface") &&
						"presentationContext" in subject
							? activeReadingIdOf(subject.presentationContext)
							: undefined
					}
				/>
			);
		case "Shadow":
			return (
				<ShadowNoteView
					key={target.shadowId}
					target={target}
					presentation={presentation}
				/>
			);
		case "ResolutionStep": {
			const unitRoute =
				"presentationContext" in subject
					? unitRouteOf(subject.presentationContext)
					: undefined;
			const initialSeed =
				"presentationContext" in subject
					? initialSeedOf(subject.presentationContext)
					: undefined;
			if (target.stepKind === "Reading") {
				return (
					<UnitReadingNoteView
						key={workspaceSubjectMountKey(subject)}
						target={{ ...target, stepKind: "Reading" }}
						presentation={presentation}
						unitRoute={unitRoute}
						initialSeed={initialSeed}
					/>
				);
			}
			return (
				<ResolutionStepNoteView
					key={`${target.requestId}:${target.stepKind}`}
					target={target}
					presentation={presentation}
					unitRoute={unitRoute}
					initialSeed={initialSeed}
				/>
			);
		}
	}
}

function readingContextProps(subject: WorkspaceSubject) {
	if (!("presentationContext" in subject) || !subject.presentationContext) {
		return {};
	}
	const ctx = subject.presentationContext;
	return {
		resolutionRequestId:
			"resolutionRequestId" in ctx ? ctx.resolutionRequestId : undefined,
		activeSurfaceId:
			"activeSurfaceId" in ctx ? ctx.activeSurfaceId : undefined,
		activeAttestationId:
			"activeAttestationId" in ctx ? ctx.activeAttestationId : undefined,
		hasDeckTail: "hasDeckTail" in ctx ? ctx.hasDeckTail : undefined,
	};
}

function fallbackGuideLabel(guideId: string): string {
	const slug = guideId.includes("/")
		? (guideId.split("/").at(-1) ?? guideId)
		: guideId;
	const clean = slug.replace(/^cat-/, "").replaceAll("-", " ").trim();
	if (!clean) return "Guide";
	return clean[0] ? `${clean[0].toUpperCase()}${clean.slice(1)}` : "Guide";
}

function lensLabel(
	target: Extract<WorkspaceSubject, { readonly kind: "Lens" }>["target"],
): string {
	switch (target.lensKind) {
		case "hub":
			return `${target.canonicalForm} family`;
		case "matrix":
			return target.lensId === "pronominaladverbien"
				? "da-/wo- Matrix"
				: "Verb Matrix";
		case "comparative":
			return target.axis === "causativeOf"
				? "Causative ↔ Base"
				: target.axis === "converse"
					? "Converses"
					: "Antonyms";
		case "faceted":
			return target.lensId === "government"
				? "Valency & Government"
				: target.lensId;
	}
}

/**
 * What a Subject is called where the workspace names it: its aria-labels and
 * the Pane bar's trail. A Scroll goes by what the Library called it.
 */
export function subjectLabel(subject: WorkspaceSubject): string {
	const { target } = subject;
	switch (target.kind) {
		case "Section":
			return target.title ?? "Section";
		case "Scroll":
			return target.title ?? "Text";
		case "Guide":
			return target.title ?? fallbackGuideLabel(target.guideId);
		case "Lens":
			return lensLabel(target);
		case "Contrast":
			return "Compare";
		case "Reading":
			return "Reading";
		case "Lemma":
			return "Lemma";
		case "Surface":
			return target.normalizedSurface || "Surface";
		case "Attestation":
			return "Attestation";
		case "Shadow":
			return "Shadow";
		case "ResolutionStep":
			return target.stepKind;
	}
}
