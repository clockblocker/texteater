import { isRecord } from "common-utils";
import { v } from "convex/values";
import { attitudeValues, registerValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { internalMutation, internalQuery } from "./_generated/server";
import {
	loadOccurrenceKnowledge,
	publishAccumulatedContribution,
} from "./model/knowledgeAccumulation";
import { translationLanguageValidator } from "./model/validators";

/**
 * Translation accumulation (ADR 0047): a Reading's translations grow click
 * by click. `begin` hands the run its occurrence and the Reading's stored
 * translations; `publish` adds what the run found missing to the Reading's
 * note, through the dictionary. Nothing else is recorded: the note is the consumer.
 */

export const begin = internalQuery({
	args: {
		attestationId: v.id("attestations"),
		languages: v.array(translationLanguageValidator),
	},
	returns: v.union(
		v.null(),
		v.object({
			readingId: v.id("readings"),
			reading: v.any(),
			encounter: v.any(),
			attestation: v.any(),
			translations: v.any(),
			definition: v.optional(v.string()),
			register: v.optional(v.string()),
			attitude: v.optional(v.string()),
		}),
	),
	handler: async (ctx, args) => {
		const loaded = await loadOccurrenceKnowledge(ctx, args.attestationId);
		if (!loaded) return null;
		const { occurrence, knowledge } = loaded;
		const stored =
			isRecord(knowledge) && isRecord(knowledge.translations)
				? knowledge.translations
				: {};
		// A language with nothing stored is Knowledge Production's to fill.
		const translations = Object.fromEntries(
			args.languages.flatMap((language) => {
				const held = stored[language];
				return Array.isArray(held) &&
					held.length > 0 &&
					held.every(isTranslation)
					? [[language, held]]
					: [];
			}),
		);
		if (Object.keys(translations).length === 0) return null;
		const definition =
			isRecord(knowledge) &&
			typeof knowledge.definition === "string" &&
			knowledge.definition.trim() !== ""
				? knowledge.definition.trim()
				: undefined;
		const register =
			isRecord(knowledge) && isRegister(knowledge.register)
				? knowledge.register
				: undefined;
		const attitude =
			isRecord(knowledge) && isAttitude(knowledge.attitude)
				? knowledge.attitude
				: undefined;
		return {
			readingId: occurrence.reading._id,
			reading: occurrence.publicReading,
			encounter: occurrence.encounter,
			attestation: occurrence.publicAttestation,
			translations,
			...(definition !== undefined ? { definition } : {}),
			...(register !== undefined ? { register } : {}),
			...(attitude !== undefined ? { attitude } : {}),
		};
	},
});

const isRegister = (value: unknown): value is Dumrel.Register =>
	typeof value === "string" &&
	registerValues.some((known) => known === value);

const isAttitude = (value: unknown): value is Dumrel.Attitude =>
	typeof value === "string" &&
	attitudeValues.some((known) => known === value);

/** A stored Translation: its pieces, each with its text (ADR 0055). */
function isTranslation(value: unknown): boolean {
	return (
		Array.isArray(value) &&
		value.length > 0 &&
		value.every(
			(piece) => isRecord(piece) && typeof piece.text === "string",
		)
	);
}

/**
 * Adds the translations a run found missing. Only translation Contributes
 * come in, and Dumdict plans them against the state this transaction reads,
 * keeping `accumulatedKnowledge` in step without secondary writes.
 */
export const publish = internalMutation({
	args: {
		readingId: v.id("readings"),
		reading: v.any(),
		changes: v.array(v.any()),
	},
	returns: v.union(
		v.object({ status: v.literal("Committed") }),
		v.object({ status: v.literal("Rejected"), message: v.string() }),
	),
	handler: (ctx, args) =>
		publishAccumulatedContribution(ctx, {
			readingId: args.readingId,
			reading: args.reading,
			changes: args.changes,
			aspect: "translations",
			requireNonEmpty: true,
			invalidChangesMessage:
				"Translation accumulation publishes translation Contributes only.",
			rejectedMessage: "The translations could not be planned.",
		}),
});
