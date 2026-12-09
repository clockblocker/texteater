import { CodexView } from "@/views/codex-view";
import { GuideSheetView } from "@/views/guide-sheet-view";
import { ResolutionStepNoteView } from "@/views/resolution-note-view";
import { RouteNoteView } from "@/views/route-note-view";
import { ScrollView } from "@/views/scroll-view";
import { ShadowNoteView } from "@/views/shadow-note-view";
import { UnitReadingNoteView } from "@/views/unit-reading-note-view";
import {
	activeAnalysisKeyOf,
	activeReadingIdOf,
	clickedSegmentIndexOf,
	unitRouteOf,
	type WorkspaceSubject,
	workspaceSubjectKey,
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
		case "Reading":
			return (
				<UnitReadingNoteView
					key={target.readingId}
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
		case "ResolutionStep":
			return (
				<ResolutionStepNoteView
					key={`${target.requestId}:${target.stepKind}`}
					target={target}
					presentation={presentation}
					unitRoute={
						"presentationContext" in subject
							? unitRouteOf(subject.presentationContext)
							: undefined
					}
				/>
			);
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
