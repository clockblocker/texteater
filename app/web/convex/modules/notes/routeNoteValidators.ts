import { v } from "convex/values";
import {
	familyValidator,
	kindValidator,
	supportedTargetLanguageValidator,
} from "../../model/coreValidators";
import {
	presentedAttestationValidator,
	presentedLemmaValidator,
	presentedSurfaceValidator,
} from "../../model/presentedDumling";
import { formationsValidator } from "./breakdown";
import {
	projectedConceptChipValidator,
	surfaceAnchorStripValidator,
	surfaceSourceContextItemValidator,
} from "./conceptChips";
import { projectedGuideCueValidator } from "./guideProjection";
import { expletiveSlotValidator } from "./readingExpletive";
import { readingFrameValidator } from "./readingFrame";
import { reflexiveSlotValidator } from "./readingReflexive";
import { participialAdjectiveValidator } from "./relations";
import { occurrenceSourceFields } from "./sourceContext";

const attestationTargetValidator = v.object({
	kind: v.literal("Attestation"),
	attestationId: v.id("attestations"),
});

const lemmaTargetValidator = v.object({
	kind: v.literal("Lemma"),
	lemmaId: v.id("lemmas"),
});

const surfaceTargetValidator = v.object({
	kind: v.literal("Surface"),
	language: supportedTargetLanguageValidator,
	normalizedSurface: v.string(),
});

const readingTargetValidator = v.object({
	kind: v.literal("Reading"),
	readingId: v.id("readings"),
});

const grammaticalDrillDownValidator = v.object({
	canonicalForm: v.string(),
	emojiDescription: v.string(),
	target: readingTargetValidator,
});

const attestationRouteNoteValidator = v.object({
	kind: v.literal("Attestation"),
	target: attestationTargetValidator,
	source: v.object(occurrenceSourceFields),
	presented: presentedAttestationValidator,
	surfaceTarget: surfaceTargetValidator,
	expletiveDrillDown: v.optional(grammaticalDrillDownValidator),
	auxiliaryDrillDowns: v.optional(v.array(grammaticalDrillDownValidator)),
	guides: v.optional(v.array(projectedGuideCueValidator)),
	concepts: v.optional(v.array(projectedConceptChipValidator)),
	reading: v.object({
		/** A Foreign Reading has none (ADR 0045). */
		emojiDescription: v.optional(v.string()),
		/** The Reading's Reflexive Slot, for its Citation (ADR 0052). */
		reflexive: reflexiveSlotValidator,
		/** The Reading's Expletive Slot, for its Citation (`es geben`, `(es) fehlen`). */
		expletive: v.optional(expletiveSlotValidator),
		/** The Reading's Valency Frame, for its Surface's slotted line (#1293). */
		valency: readingFrameValidator,
		target: readingTargetValidator,
	}),
});

const surfaceRouteConnectionValidator = v.object({
	surfaceId: v.id("surfaces"),
	normalizedSurface: v.string(),
	canonicalForm: v.string(),
	family: familyValidator,
	kind: kindValidator,
	target: surfaceTargetValidator,
});

const surfaceRouteNoteValidator = v.object({
	kind: v.literal("Surface"),
	target: surfaceTargetValidator,
	analyses: v.array(
		v.object({
			analysisKey: v.id("surfaces"),
			surfaceId: v.id("surfaces"),
			lemmaId: v.id("lemmas"),
			presented: presentedSurfaceValidator,
			lemmaTarget: lemmaTargetValidator,
			concepts: v.optional(v.array(projectedConceptChipValidator)),
		}),
	),
	anchorStrip: v.optional(surfaceAnchorStripValidator),
	sourceContexts: v.optional(v.array(surfaceSourceContextItemValidator)),
	/**
	 * The Reading the Deck that dealt this Note leads to, with its reflexive
	 * marker and accumulated patterns. Null when no Reading is in context.
	 */
	activeReading: v.union(
		v.null(),
		v.object({
			readingId: v.id("readings"),
			lemmaId: v.id("lemmas"),
			emojiDescription: v.optional(v.string()),
			reflexive: reflexiveSlotValidator,
			valency: readingFrameValidator,
		}),
	),
	continueCursor: v.string(),
	isDone: v.boolean(),
	guides: v.optional(v.array(projectedGuideCueValidator)),
});

const lemmaRouteConnectionValidator = v.object({
	lemmaId: v.id("lemmas"),
	canonicalForm: v.string(),
	family: familyValidator,
	kind: kindValidator,
	target: lemmaTargetValidator,
});

const lemmaRouteNoteValidator = v.object({
	kind: v.literal("Lemma"),
	target: lemmaTargetValidator,
	presented: presentedLemmaValidator,
	/** A VERB's participial adjectives (ADR 0036); only the first page loads them. */
	participialAdjectives: v.array(participialAdjectiveValidator),
	/** The stored words built on this Lemma (ADR 0050); only the first page loads them. */
	formations: formationsValidator,
	guides: v.optional(v.array(projectedGuideCueValidator)),
	connections: v.object({
		surfaces: v.array(surfaceRouteConnectionValidator),
		readings: v.array(
			v.object({
				readingId: v.id("readings"),
				/** A Foreign Reading has none (ADR 0045). */
				emojiDescription: v.optional(v.string()),
				/** The Reading's Reflexive Slot, for its Citation (ADR 0052). */
				reflexive: reflexiveSlotValidator,
				/** The Reading's Expletive Slot, for its Citation (`es geben`, `(es) fehlen`). */
				expletive: v.optional(expletiveSlotValidator),
				target: readingTargetValidator,
			}),
		),
		sameWrittenForm: v.array(lemmaRouteConnectionValidator),
		continueCursor: v.string(),
		isDone: v.boolean(),
	}),
});

export const routeNoteValidator = v.union(
	attestationRouteNoteValidator,
	surfaceRouteNoteValidator,
	lemmaRouteNoteValidator,
);
