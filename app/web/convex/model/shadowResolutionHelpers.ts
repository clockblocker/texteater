import { isRecord } from "common-utils";
import type * as Dumling from "dumling/types";
import { directRelationsFor, isCoreHomographRisk } from "dumrel";
import type * as Dumrel from "dumrel/types";
import {
	foldedCanonicalForm,
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import { isScrollLanguage } from "../../shared/supported-target-language";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { loadRootFamilyFormations } from "../modules/notes/breakdown";
import { extractOneLineGloss } from "../modules/notes/knowledgeGloss";
import {
	findCanonicalLemmaByKey,
	findCanonicalReadingByKey,
} from "./dumdictTransaction";
import { findAccumulatedKnowledge } from "./knowledgeCoverage";
import { lemmaTableFields, lemmaValue } from "./occurrenceAttestations";
import { loadOwnerKnowledge, replaceTargetsAtPaths } from "./pendingLinks";
import {
	isResolvedPendingRecord,
	parsePendingShadowDescriptor,
	parseStoredShadowDescriptor,
	shadowIsCompatible,
	shadowKeyFor,
	warnMalformedStoredRow,
} from "./shadows";

const MAX_EXISTING_LEMMAS = 10;
const MAX_READINGS_PER_LEMMA = 10;
const MAX_ROOT_EXAMPLE_WORDS = 12;

function locatorFromRecord(
	value: unknown,
	language: Dumling.Language,
): {
	sourceReadingKey: string;
	relation: Dumrel.DirectSemanticRelation;
	targetPendingId: string;
} | null {
	if (value === null || typeof value !== "object" || Array.isArray(value)) {
		return null;
	}
	const locator = (value as Record<string, unknown>).locator;
	if (
		locator === null ||
		typeof locator !== "object" ||
		Array.isArray(locator)
	) {
		return null;
	}
	const fields = locator as Record<string, unknown>;
	const allowed = directRelationsFor(language);
	if (
		typeof fields.sourceReadingKey !== "string" ||
		typeof fields.relation !== "string" ||
		!allowed.includes(fields.relation as Dumrel.DirectSemanticRelation) ||
		typeof fields.targetPendingId !== "string"
	) {
		return null;
	}
	return {
		sourceReadingKey: fields.sourceReadingKey,
		relation: fields.relation as Dumrel.DirectSemanticRelation,
		targetPendingId: fields.targetPendingId,
	};
}

function locatorKey(
	locator: NonNullable<ReturnType<typeof locatorFromRecord>>,
) {
	return JSON.stringify([
		locator.sourceReadingKey,
		locator.relation,
		locator.targetPendingId,
	]);
}

/** The exact pending reference a Shadow Note offered, if it still refers to that Shadow. */
export async function loadPendingSelection(
	ctx: MutationCtx,
	args: { shadowId: Id<"shadows">; locatorKey: string },
) {
	const [pending, shadow] = await Promise.all([
		ctx.db
			.query("pendingSemanticRelations")
			.withIndex("by_locator_key", (q) =>
				q.eq("locatorKey", args.locatorKey),
			)
			.unique(),
		ctx.db.get(args.shadowId),
	]);
	if (shadow === null) return null;
	const locator = locatorFromRecord(pending?.record, shadow.language);
	if (
		pending === null ||
		isResolvedPendingRecord(pending.record) ||
		pending.shadowId !== args.shadowId ||
		locator === null ||
		locatorKey(locator) !== args.locatorKey
	) {
		return null;
	}
	const pendingDescriptor = parsePendingShadowDescriptor(pending.record);
	if (!pendingDescriptor.ok) {
		warnMalformedStoredRow(
			"pendingSemanticRelations",
			pending._id,
			pendingDescriptor.error,
		);
		return null;
	}
	const shadowDescriptor = parseStoredShadowDescriptor(shadow);
	if (!shadowDescriptor.ok) {
		warnMalformedStoredRow("shadows", shadow._id, shadowDescriptor.error);
		return null;
	}
	return shadowIsCompatible(shadow, pendingDescriptor.value) &&
		shadowIsCompatible(shadow, shadowDescriptor.value)
		? { locator, language: shadow.language }
		: null;
}

/**
 * Explicitly binds an owner Reading's Shadow-referencing pieces matching
 * `shadowId` to a chosen stored `lemma` with `autoBound: false` so a
 * subsequent homograph split will never retract the deliberate binding.
 */
export async function bindExplicitShadowLink(
	ctx: MutationCtx,
	input: {
		readonly ownerReadingId: Id<"readings">;
		readonly shadowId: Id<"shadows">;
		readonly lemma: Dumling.Lemma;
	},
): Promise<boolean> {
	const reading = await ctx.db.get(input.ownerReadingId);
	if (!reading) return false;
	const [loaded, ownerRefs] = await Promise.all([
		loadOwnerKnowledge(ctx, reading.readingKey),
		ctx.db
			.query("structuralShadowReferences")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", reading.readingKey),
			)
			.collect(),
	]);
	if (!loaded) return false;
	const matchingRefs = ownerRefs.filter(
		(ref) => ref.shadowId === input.shadowId,
	);
	if (matchingRefs.length === 0) return false;
	const replaced = replaceTargetsAtPaths(
		loaded.knowledge,
		matchingRefs.map((ref) => ({ aspect: ref.aspect, path: ref.path })),
		input.lemma,
	);
	if (!replaced.changed) return false;
	const nextSourceKey = replaced.sourceChanged
		? lemmaIdentityKey(input.lemma)
		: loaded.accumulatedSourceLemmaKey;
	const now = Date.now();
	await Promise.all([
		ctx.db.patch(loaded.entryId, {
			record: { ...loaded.record, knowledge: replaced.nextKnowledge },
		}),
		loaded.accumulatedId !== null
			? ctx.db.patch(loaded.accumulatedId, {
					knowledge: replaced.nextKnowledge,
					...(replaced.sourceChanged
						? { sourceLemmaKey: nextSourceKey }
						: {}),
					updatedAt: now,
				})
			: Promise.resolve(),
		...matchingRefs.map((ref) =>
			ctx.db.patch(ref._id, { autoBound: false }),
		),
	]);
	return true;
}

export function shadowDescriptorKeyOf(descriptor: {
	readonly language: Dumling.Language;
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
}): string {
	return `${descriptor.language}:${descriptor.family}:${descriptor.kind}:${foldedCanonicalForm(descriptor)}`;
}

export type DictionaryCandidateSummary = {
	lemmaId: Id<"lemmas">;
	lemmaJson: string;
	readings: {
		readingId: Id<"readings">;
		emojiDescription: string;
		gloss?: string;
	}[];
};

export async function loadDictionaryCandidatesForDescriptor(
	ctx: QueryCtx,
	descriptor: {
		readonly language: Dumling.Language;
		readonly family: Doc<"lemmas">["family"];
		readonly kind: Doc<"lemmas">["kind"];
		readonly canonicalForm: string;
	},
): Promise<DictionaryCandidateSummary[]> {
	const rawLemmas = await ctx.db
		.query("lemmas")
		.withIndex("by_shadow_descriptor", (q) =>
			q
				.eq("language", descriptor.language)
				.eq("foldedCanonicalForm", foldedCanonicalForm(descriptor))
				.eq("family", descriptor.family)
				.eq("kind", descriptor.kind),
		)
		.take(MAX_EXISTING_LEMMAS);
	const memberships = await Promise.all(
		rawLemmas.map((lemma) =>
			ctx.db
				.query("dictionaryLemmas")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
				.unique(),
		),
	);
	const storedLemmas = rawLemmas.filter((_, index) =>
		Boolean(memberships[index]),
	);
	return Promise.all(
		storedLemmas.map(async (lemma) => {
			const readings = await ctx.db
				.query("readings")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
				.take(MAX_READINGS_PER_LEMMA);
			const readingSummaries = await Promise.all(
				readings.map(async (reading) => {
					const accumulated = await findAccumulatedKnowledge(
						ctx,
						reading.readingKey,
					);
					const gloss = extractOneLineGloss(accumulated?.knowledge, [
						"en",
						"ru",
					]);
					return {
						readingId: reading._id,
						emojiDescription: reading.emojiDescription ?? "",
						...(gloss ? { gloss } : {}),
					};
				}),
			);
			return {
				lemmaId: lemma._id,
				lemmaJson: JSON.stringify(lemmaValue(lemma)),
				readings: readingSummaries,
			};
		}),
	);
}

/**
 * Loads an optional short context hint from the originating compound or source
 * Reading. Returns `undefined` when the originating Reading has a `Drifted`
 * `Source` (e.g. `verrückt <- verrücken`) so Citation Lookup never invents a
 * ghost drifted sense on the base word (ADR 0050).
 */
export async function loadContextHintForReading(
	ctx: QueryCtx,
	contextReadingId: Id<"readings"> | undefined,
): Promise<string | undefined> {
	if (!contextReadingId) return undefined;
	const reading = await ctx.db.get(contextReadingId);
	if (!reading) return undefined;
	const [lemma, accumulated] = await Promise.all([
		ctx.db.get(reading.lemmaId),
		findAccumulatedKnowledge(ctx, reading.readingKey),
	]);
	if (!lemma) return undefined;
	const knowledge = isRecord(accumulated?.knowledge)
		? accumulated.knowledge
		: undefined;
	const source = isRecord(knowledge?.source) ? knowledge.source : undefined;
	if (source?.meaning === "Drifted") return undefined;
	return `constituent of ${lemma.canonicalForm}`;
}

export type ResolvedShadowInput = {
	readonly language: Dumling.Language;
	readonly family: Doc<"lemmas">["family"];
	readonly kind: Doc<"lemmas">["kind"];
	readonly canonicalForm: string;
	readonly resolvedShadowId: Id<"shadows"> | undefined;
};

async function findShadowIdForDescriptor(
	ctx: QueryCtx,
	descriptor: {
		readonly language: Dumling.Language;
		readonly family: Doc<"lemmas">["family"];
		readonly kind: Doc<"lemmas">["kind"];
		readonly canonicalForm: string;
	},
): Promise<Id<"shadows"> | undefined> {
	const matching = await ctx.db
		.query("shadows")
		.withIndex("by_shadow_key", (q) =>
			q.eq("shadowKey", shadowKeyFor(descriptor)),
		)
		.unique();
	return matching?._id;
}

export async function resolveShadowInputDescriptor(
	ctx: QueryCtx,
	args: {
		readonly shadowId?: Id<"shadows">;
		readonly lemmaId?: Id<"lemmas">;
		readonly rootDescriptor?: {
			readonly language: string;
			readonly canonicalForm: string;
		};
	},
): Promise<ResolvedShadowInput | null> {
	if (args.shadowId) {
		const shadow = await ctx.db.get(args.shadowId);
		if (!shadow) return null;
		const parsed = parseStoredShadowDescriptor(shadow);
		if (!parsed.ok) return null;
		return { ...parsed.value, resolvedShadowId: args.shadowId };
	}
	if (args.lemmaId) {
		const lemma = await ctx.db.get(args.lemmaId);
		if (!lemma) return null;
		const descriptor = {
			language: lemma.language,
			family: lemma.family,
			kind: lemma.kind,
			canonicalForm: lemma.canonicalForm,
		};
		return {
			...descriptor,
			resolvedShadowId: await findShadowIdForDescriptor(ctx, descriptor),
		};
	}
	if (args.rootDescriptor) {
		if (!isScrollLanguage(args.rootDescriptor.language)) return null;
		const canonicalForm = args.rootDescriptor.canonicalForm.trim();
		if (canonicalForm.length === 0) return null;
		const descriptor = {
			language: args.rootDescriptor.language,
			family: "Morpheme" as const,
			kind: "Root" as const,
			canonicalForm,
		};
		return {
			...descriptor,
			resolvedShadowId: await findShadowIdForDescriptor(ctx, descriptor),
		};
	}
	return null;
}

export type ResolvedLexicalShadowInput = {
	readonly language: Dumling.Language;
	readonly family: "Lexeme" | "Locution" | "Saying";
	readonly kind: Doc<"lemmas">["kind"];
	readonly canonicalForm: string;
	readonly resolvedShadowId: Id<"shadows"> | undefined;
};

export async function prepareTierBRootResolution(
	ctx: QueryCtx,
	input: ResolvedShadowInput,
	existingCandidates: readonly DictionaryCandidateSummary[],
	forceNewSense: boolean,
) {
	const firstStored = existingCandidates[0];
	const firstReading = firstStored?.readings[0];
	if (!forceNewSense && firstStored && firstReading) {
		return {
			tier: "AlreadyResolvedRoot" as const,
			lemmaId: firstStored.lemmaId,
			readingId: firstReading.readingId,
		};
	}
	const rootFamily = await loadRootFamilyFormations(
		ctx,
		{ language: input.language, canonicalForm: input.canonicalForm },
		{},
	);
	const exampleWords: string[] = [];
	const seenWords = new Set<string>();
	const pushWord = (form: string) => {
		if (
			exampleWords.length >= MAX_ROOT_EXAMPLE_WORDS ||
			seenWords.has(form)
		)
			return;
		seenWords.add(form);
		exampleWords.push(form);
	};
	for (const base of rootFamily.baseLexemes) pushWord(base.canonicalForm);
	for (const group of rootFamily.formations) {
		for (const formation of group.formations) {
			pushWord(formation.canonicalForm);
		}
	}
	return {
		tier: "TierB" as const,
		language: input.language,
		canonicalForm: input.canonicalForm,
		...(input.resolvedShadowId ? { shadowId: input.resolvedShadowId } : {}),
		exampleWords,
		existingReadings: existingCandidates.flatMap((candidate) =>
			candidate.readings.map(({ emojiDescription, gloss }) => ({
				emojiDescription,
				...(gloss ? { gloss } : {}),
			})),
		),
	};
}

export async function prepareTierCLexemeResolution(
	ctx: QueryCtx,
	input: ResolvedLexicalShadowInput,
	existingCandidates: DictionaryCandidateSummary[],
	contextReadingId: Id<"readings"> | undefined,
	forceNewSense: boolean,
) {
	const homographRisk = isCoreHomographRisk(input);
	const only = existingCandidates.length === 1 ? existingCandidates[0] : null;
	if (!forceNewSense && !homographRisk && only && only.readings.length > 0) {
		return {
			tier: "AlreadyResolved" as const,
			lemmaId: only.lemmaId,
			...(only.readings.length === 1 && only.readings[0]
				? { readingId: only.readings[0].readingId }
				: {}),
			readingCount: only.readings.length,
		};
	}
	const contextHint = await loadContextHintForReading(ctx, contextReadingId);
	return {
		tier: "TierC" as const,
		language: input.language,
		family: input.family,
		kind: input.kind,
		canonicalForm: input.canonicalForm,
		...(input.resolvedShadowId ? { shadowId: input.resolvedShadowId } : {}),
		...(contextReadingId ? { contextReadingId } : {}),
		...(contextHint !== undefined ? { contextHint } : {}),
		forceNewSense,
		existingCandidates,
	};
}

export async function ensureDictionaryLemmaAndReading(
	ctx: MutationCtx,
	input: {
		readonly parsedLemma: Dumling.Lemma;
		readonly emojiDescription: string | undefined;
	},
): Promise<{
	readonly lemma: Doc<"lemmas">;
	readonly reading: Doc<"readings">;
	readonly entry: Doc<"readingEntries">;
}> {
	const lemmaKey = lemmaIdentityKey(input.parsedLemma);
	let canonicalLemma = await findCanonicalLemmaByKey(ctx, lemmaKey);
	if (!canonicalLemma) {
		const lemmaId = await ctx.db.insert(
			"lemmas",
			lemmaTableFields(input.parsedLemma, lemmaKey),
		);
		await ctx.db.insert("dictionaryLemmas", { lemmaId });
		canonicalLemma = await ctx.db.get(lemmaId);
	} else {
		const existingLemmaId = canonicalLemma._id;
		const membership = await ctx.db
			.query("dictionaryLemmas")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", existingLemmaId))
			.unique();
		if (!membership) {
			await ctx.db.insert("dictionaryLemmas", {
				lemmaId: existingLemmaId,
			});
		}
	}
	if (!canonicalLemma) throw new Error("Failed to store canonical Lemma.");

	const readingKey = readingIdentityKey({
		unitKind: "Reading",
		lemma: input.parsedLemma,
		...(input.emojiDescription !== undefined
			? { emojiDescription: input.emojiDescription }
			: {}),
	});
	let canonicalReading = await findCanonicalReadingByKey(ctx, readingKey);
	if (!canonicalReading) {
		const readingId = await ctx.db.insert("readings", {
			readingKey,
			lemmaId: canonicalLemma._id,
			...(input.emojiDescription !== undefined
				? { emojiDescription: input.emojiDescription }
				: {}),
		});
		canonicalReading = await ctx.db.get(readingId);
	}
	if (!canonicalReading)
		throw new Error("Failed to store canonical Reading.");

	let entry = await ctx.db
		.query("readingEntries")
		.withIndex("by_reading_id", (q) =>
			q.eq("readingId", canonicalReading._id),
		)
		.unique();
	if (!entry) {
		const entryId = await ctx.db.insert("readingEntries", {
			readingId: canonicalReading._id,
			record: { attestedTranslations: [], notes: "" },
		});
		entry = await ctx.db.get(entryId);
	}
	if (!entry) throw new Error("Failed to store Reading entry.");
	return { lemma: canonicalLemma, reading: canonicalReading, entry };
}
