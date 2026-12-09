import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { assertIdentifier } from "../../server/identifiers";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { loadKnowledgeSettings } from "../knowledgeSettings";
import { projectReadingValue } from "../modules/notes/projections";
import { completeAuthoredComponentKnowledge } from "./dumdictTransaction";
import { inspectRequestIdFor } from "./inspection";
import { demandKnowledgeAttempt } from "./knowledgeAttempts";
import {
	findAccumulatedKnowledge,
	missingKnowledge,
	nothingMissing,
} from "./knowledgeCoverage";

/**
 * Demands a Knowledge attempt for whatever an occurrence's Reading still
 * lacks. It lives outside the `knowledgeGeneration` registration module so
 * the click path doesn't bundle the publication machinery.
 */
export async function scheduleKnowledgeGeneration(
	ctx: MutationCtx,
	input: {
		attemptKey: string;
		visitorId: string;
		readingId: Id<"readings">;
		attestationId: Id<"attestations">;
		inspect?: boolean;
		known?: {
			readonly reading: Doc<"readings">;
			readonly lemma: Doc<"lemmas">;
			readonly inspectRequestId?: string;
			readonly translationLanguages?: readonly Dumrel.TranslationLanguage[];
		};
	},
): Promise<void> {
	assertIdentifier(input.attemptKey, "attemptKey");
	assertIdentifier(input.visitorId, "visitorId");
	let reading: Doc<"readings">;
	let lemma: Doc<"lemmas">;
	if (input.known) {
		if (input.known.reading._id !== input.readingId) {
			throw new Error(
				"Knowledge generation requires the exact saved occurrence.",
			);
		}
		reading = input.known.reading;
		lemma = input.known.lemma;
	} else {
		const [attestation, storedReading] = await Promise.all([
			ctx.db.get(input.attestationId),
			ctx.db.get(input.readingId),
		]);
		if (
			!attestation ||
			!storedReading ||
			attestation.readingId !== input.readingId
		) {
			throw new Error(
				"Knowledge generation requires the exact saved occurrence.",
			);
		}
		const storedLemma = await ctx.db.get(storedReading.lemmaId);
		if (!storedLemma) {
			throw new Error(
				"Knowledge generation requires the exact saved occurrence.",
			);
		}
		reading = storedReading;
		lemma = storedLemma;
	}
	const ownerReadingKey = reading.readingKey;
	const inspectRequestId =
		input.known && "inspectRequestId" in input.known
			? input.known.inspectRequestId
			: await inspectRequestIdFor(ctx, input.attemptKey, input.inspect);
	// An exact authored Reading publishes its reviewed Knowledge with no
	// model call (ADR 0021); Dumgen would answer it with a Catalog Miss.
	await completeAuthoredComponentKnowledge(
		ctx,
		projectReadingValue(reading, lemma),
		inspectRequestId ? { inspectRequestId } : undefined,
	);
	const [accumulated, translationLanguages] = await Promise.all([
		findAccumulatedKnowledge(ctx, ownerReadingKey),
		input.known?.translationLanguages !== undefined
			? Promise.resolve(input.known.translationLanguages)
			: loadKnowledgeSettings(ctx, input.visitorId).then((settings) =>
					translationLanguageValues.filter(
						(language) => settings.translations[language],
					),
				),
	]);
	const missing = missingKnowledge(accumulated, { translationLanguages });
	if (nothingMissing(missing)) return;
	await demandKnowledgeAttempt(ctx, {
		attemptKey: input.attemptKey,
		visitorId: input.visitorId,
		readingId: input.readingId,
		attestationId: input.attestationId,
		inspect: inspectRequestId !== undefined,
		ownerReadingKey,
		translationLanguages,
	});
}

/**
 * Ensures Knowledge generation for a Reading opened by an actor, reusing either
 * the actor's own encountered Attestation or (for unencountered global Readings
 * reached via Relations/Lenses, ADR 0059) any stored Attestation on that Reading.
 */
export async function ensureReadingKnowledgeForActor(
	ctx: MutationCtx,
	input: {
		readonly actorId: string;
		readonly readingId: Id<"readings">;
		readonly attestationId?: Id<"attestations">;
	},
): Promise<boolean> {
	const reading = await ctx.db.get(input.readingId);
	if (!reading) return false;
	let resolvedAttestationId = input.attestationId;
	let attemptScope: string;
	if (resolvedAttestationId) {
		const [attestation, encounter] = await Promise.all([
			ctx.db.get(resolvedAttestationId),
			ctx.db
				.query("visitorEncounters")
				.withIndex("by_visitor_id_and_attestation_id", (q) =>
					q
						.eq("visitorId", input.actorId)
						.eq("attestationId", resolvedAttestationId),
				)
				.first(),
		]);
		if (
			!attestation ||
			attestation.readingId !== input.readingId ||
			!encounter
		) {
			return false;
		}
		attemptScope = encounter._id;
	} else {
		const globalAttestation = await ctx.db
			.query("attestations")
			.withIndex("by_reading_id", (q) =>
				q.eq("readingId", input.readingId),
			)
			.first();
		if (!globalAttestation) return false;
		resolvedAttestationId = globalAttestation._id;
		attemptScope = `global:${input.readingId}`;
	}
	const [lemma, settings] = await Promise.all([
		ctx.db.get(reading.lemmaId),
		loadKnowledgeSettings(ctx, input.actorId),
	]);
	if (!lemma) return false;
	const languages = translationLanguageValues.filter(
		(language) => settings.translations[language],
	);
	await scheduleKnowledgeGeneration(ctx, {
		attemptKey: `coverage:${attemptScope}:${languages.join(",") || "none"}`,
		visitorId: input.actorId,
		readingId: input.readingId,
		attestationId: resolvedAttestationId,
		known: {
			reading,
			lemma,
			translationLanguages: languages,
			inspectRequestId: undefined,
		},
	});
	return true;
}
