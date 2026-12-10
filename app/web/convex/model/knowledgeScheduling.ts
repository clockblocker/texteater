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
		attestationId?: Id<"attestations">;
		contextHint?: string;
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
			input.attestationId
				? ctx.db.get(input.attestationId)
				: Promise.resolve(null),
			ctx.db.get(input.readingId),
		]);
		if (
			!storedReading ||
			(input.attestationId !== undefined &&
				(!attestation || attestation.readingId !== input.readingId))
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
	const missing = missingKnowledge(accumulated, {
		translationLanguages,
		hasAttestation: input.attestationId !== undefined,
	});
	if (nothingMissing(missing)) return;
	await demandKnowledgeAttempt(ctx, {
		attemptKey: input.attemptKey,
		visitorId: input.visitorId,
		readingId: input.readingId,
		...(input.attestationId !== undefined
			? { attestationId: input.attestationId }
			: {}),
		...(input.contextHint !== undefined
			? { contextHint: input.contextHint }
			: {}),
		inspect: inspectRequestId !== undefined,
		ownerReadingKey,
		translationLanguages,
	});
}
