import { isRecord } from "common-utils";
import { v } from "convex/values";
import { isCoreHomographRisk } from "dumrel";
import { parseUnitAs } from "../server/operationalParsing";
import { isSupportedTargetLanguage } from "../shared/supported-target-language";
import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { requireSignedInOrAnonymous } from "./model/actor";
import { convexAuthoredCatalogPort } from "./model/authoredCatalog";
import {
	completeAuthoredComponentKnowledge,
	createDumdictTransaction,
	DICTIONARY_REVISION,
	findReadingRowByKey,
} from "./model/dumdictTransaction";
import {
	coverageEvidenceFields,
	findAccumulatedKnowledge,
} from "./model/knowledgeCoverage";
import { scheduleKnowledgeGeneration } from "./model/knowledgeScheduling";
import { lemmaValue, readingValue } from "./model/occurrenceAttestations";
import { moveLinksToStoredLemma } from "./model/pendingLinks";
import {
	bindExplicitShadowLink,
	ensureDictionaryLemmaAndReading,
	loadDictionaryCandidatesForDescriptor,
	loadPendingSelection,
	prepareTierBRootResolution,
	prepareTierCLexemeResolution,
	resolveShadowInputDescriptor,
	shadowDescriptorKeyOf,
} from "./model/shadowResolutionHelpers";
import { replaceAccumulatedKnowledge } from "./model/shadows";

export { bindExplicitShadowLink };

const shadowCleanupResultValidator = v.union(
	v.object({ status: v.literal("applied"), message: v.string() }),
	v.object({ status: v.literal("conflict"), message: v.string() }),
	v.object({
		status: v.literal("rejected"),
		code: v.string(),
		message: v.string(),
	}),
);

/**
 * Resolves one pending Shadow reference a Shadow Note offered, planning and
 * committing the relation cleanup in this transaction.
 */
export const cleanupPendingRelation = mutation({
	args: { shadowId: v.id("shadows"), locatorKey: v.string() },
	returns: shadowCleanupResultValidator,
	handler: async (ctx, args) => {
		await requireSignedInOrAnonymous(ctx);
		const selection = await loadPendingSelection(ctx, args);
		if (!selection)
			return {
				status: "conflict" as const,
				message: "The exact pending Shadow reference no longer exists.",
			};
		if (!isSupportedTargetLanguage(selection.language))
			return {
				status: "rejected" as const,
				code: "UNSUPPORTED_LANGUAGE",
				message: `Shadow cleanup is not enabled for language "${selection.language}".`,
			};
		const result = await createDumdictTransaction(ctx, {
			language: selection.language,
		}).cleanupRelations({
			baseRevision: DICTIONARY_REVISION,
			resolutions: [{ locator: selection.locator }],
		});
		if (result.status === "committed")
			return { status: "applied" as const, message: result.message };
		return result.status === "conflict"
			? {
					status: "conflict" as const,
					message: result.message ?? "Shadow cleanup conflicted.",
				}
			: {
					status: "rejected" as const,
					code: result.code,
					message: result.message ?? "Shadow cleanup was rejected.",
				};
	},
});

const candidateSummaryValidator = v.object({
	lemmaId: v.id("lemmas"),
	lemmaJson: v.string(),
	readings: v.array(
		v.object({
			readingId: v.id("readings"),
			emojiDescription: v.string(),
			gloss: v.optional(v.string()),
		}),
	),
});

const preparedShadowResolutionValidator = v.union(
	v.null(),
	v.object({
		tier: v.literal("TierA"),
		language: v.string(),
		canonicalForm: v.string(),
		family: v.string(),
		kind: v.string(),
		shadowId: v.optional(v.id("shadows")),
	}),
	v.object({
		tier: v.literal("AlreadyResolved"),
		lemmaId: v.id("lemmas"),
		readingId: v.optional(v.id("readings")),
		readingCount: v.number(),
	}),
	v.object({
		tier: v.literal("AlreadyResolvedRoot"),
		lemmaId: v.id("lemmas"),
		readingId: v.id("readings"),
	}),
	v.object({
		tier: v.literal("AuthoredReading"),
		readingKey: v.string(),
		shadowId: v.optional(v.id("shadows")),
	}),
	v.object({
		tier: v.literal("TierB"),
		language: v.string(),
		canonicalForm: v.string(),
		shadowId: v.optional(v.id("shadows")),
		exampleWords: v.array(v.string()),
		existingReadings: v.array(
			v.object({
				emojiDescription: v.string(),
				gloss: v.optional(v.string()),
			}),
		),
	}),
	v.object({
		tier: v.literal("TierC"),
		language: v.string(),
		family: v.union(
			v.literal("Lexeme"),
			v.literal("Locution"),
			v.literal("Saying"),
		),
		kind: v.string(),
		canonicalForm: v.string(),
		shadowId: v.optional(v.id("shadows")),
		contextReadingId: v.optional(v.id("readings")),
		contextHint: v.optional(v.string()),
		forceNewSense: v.boolean(),
		existingCandidates: v.array(candidateSummaryValidator),
	}),
);

/**
 * Classifies an on-demand Shadow / Root / Compound-escape-hatch lookup into its
 * exact resolution tier (Tier A `$0` Hub redirect, Authored `$0` closed-class
 * materialization, idempotent `$0` Reuse, Tier B Root explanation, or Tier C
 * Lexeme Citation Lookup) before any rate limit or model call runs (ADR 0050,
 * ADR 0051).
 */
export const prepareShadowResolution = internalQuery({
	args: {
		shadowId: v.optional(v.id("shadows")),
		lemmaId: v.optional(v.id("lemmas")),
		rootDescriptor: v.optional(
			v.object({
				language: v.string(),
				canonicalForm: v.string(),
			}),
		),
		contextReadingId: v.optional(v.id("readings")),
		forceNewSense: v.optional(v.boolean()),
	},
	returns: preparedShadowResolutionValidator,
	handler: async (ctx, args) => {
		const resolved = await resolveShadowInputDescriptor(ctx, args);
		if (!resolved) return null;

		const catalog = convexAuthoredCatalogPort(ctx);
		if (resolved.family === "Morpheme" && resolved.kind !== "Root") {
			const authored = await catalog.morphemeByKindAndForm(
				resolved.language,
				resolved.kind,
				resolved.canonicalForm,
			);
			return {
				tier: "TierA" as const,
				language: resolved.language,
				canonicalForm:
					authored?.canonicalForm ?? resolved.canonicalForm,
				family: resolved.family,
				kind: resolved.kind,
				...(resolved.resolvedShadowId
					? { shadowId: resolved.resolvedShadowId }
					: {}),
			};
		}

		const forceNewSense = args.forceNewSense === true;
		const isLexicalFamily =
			resolved.family === "Lexeme" ||
			resolved.family === "Locution" ||
			resolved.family === "Saying";
		if (
			!forceNewSense &&
			isLexicalFamily &&
			catalog.authoredReadingsByShadowDescriptor
		) {
			const authoredMatches =
				await catalog.authoredReadingsByShadowDescriptor(
					shadowDescriptorKeyOf(resolved),
				);
			if (authoredMatches.length === 1 && authoredMatches[0]) {
				return {
					tier: "AuthoredReading" as const,
					readingKey: authoredMatches[0].readingKey,
					...(resolved.resolvedShadowId
						? { shadowId: resolved.resolvedShadowId }
						: {}),
				};
			}
		}

		const existingCandidates = await loadDictionaryCandidatesForDescriptor(
			ctx,
			resolved,
		);
		if (resolved.family === "Morpheme" && resolved.kind === "Root") {
			return prepareTierBRootResolution(
				ctx,
				resolved,
				existingCandidates,
				forceNewSense,
			);
		}
		if (!isLexicalFamily) return null;
		return prepareTierCLexemeResolution(
			ctx,
			{ ...resolved, family: resolved.family },
			existingCandidates,
			args.contextReadingId,
			forceNewSense,
		);
	},
});

/**
 * Materializes a closed-class Authored Catalog Reading matched by Shadow
 * descriptor (`$0`), updating pending breakdown links with zero fake
 * Attestations or Visitor Encounters (ADR 0021, ADR 0050).
 */
export const commitAuthoredShadowReading = internalMutation({
	args: {
		readingKey: v.string(),
		shadowId: v.optional(v.id("shadows")),
		contextReadingId: v.optional(v.id("readings")),
	},
	returns: v.union(
		v.null(),
		v.object({
			readingId: v.id("readings"),
			lemmaId: v.id("lemmas"),
		}),
	),
	handler: async (ctx, args) => {
		const existing = await findReadingRowByKey(ctx, args.readingKey);
		if (existing) {
			const parsedExisting = parseUnitAs(
				lemmaValue(existing.lemma),
				"Lemma",
			);
			await completeAuthoredComponentKnowledge(
				ctx,
				readingValue(existing.canonical, existing.lemma),
			);
			await moveLinksToStoredLemma(ctx, parsedExisting);
			if (args.contextReadingId && args.shadowId) {
				await bindExplicitShadowLink(ctx, {
					ownerReadingId: args.contextReadingId,
					shadowId: args.shadowId,
					lemma: parsedExisting,
				});
			}
			return {
				readingId: existing.canonical._id,
				lemmaId: existing.lemma._id,
			};
		}

		const catalog = convexAuthoredCatalogPort(ctx);
		const authored = catalog.authoredReadingByKey
			? await catalog.authoredReadingByKey(args.readingKey)
			: null;
		if (
			!authored ||
			!isRecord(authored.lemma) ||
			!isRecord(authored.reading)
		) {
			return null;
		}
		const parsedLemma = parseUnitAs(authored.lemma, "Lemma");
		const emojiDescription =
			typeof authored.reading.emojiDescription === "string"
				? authored.reading.emojiDescription
				: undefined;
		const { lemma, reading } = await ensureDictionaryLemmaAndReading(ctx, {
			parsedLemma,
			emojiDescription,
		});
		await completeAuthoredComponentKnowledge(ctx, authored.reading);
		await moveLinksToStoredLemma(ctx, parsedLemma);
		if (args.contextReadingId && args.shadowId) {
			await bindExplicitShadowLink(ctx, {
				ownerReadingId: args.contextReadingId,
				shadowId: args.shadowId,
				lemma: parsedLemma,
			});
		}
		return {
			readingId: reading._id,
			lemmaId: lemma._id,
		};
	},
});

/**
 * Commits an explicitly requested Tier B `Morpheme/Root` explanation from the
 * Root Hub (`Explain root`), persisting its `Morpheme/Root` Lemma, Reading, and
 * Knowledge (`status: "Full"`), and flipping pending Root links non-shadow
 * (ADR 0051, ADR 0059).
 */
export const commitResolvedMorphemeRoot = internalMutation({
	args: {
		lemmaJson: v.string(),
		emojiDescription: v.string(),
		definition: v.optional(v.string()),
		translations: v.optional(
			v.object({
				en: v.array(v.string()),
				ru: v.array(v.string()),
			}),
		),
	},
	returns: v.object({
		readingId: v.id("readings"),
		lemmaId: v.id("lemmas"),
	}),
	handler: async (ctx, args) => {
		const parsedLemma = parseUnitAs(JSON.parse(args.lemmaJson), "Lemma");
		const { lemma, reading, entry } = await ensureDictionaryLemmaAndReading(
			ctx,
			{
				parsedLemma,
				emojiDescription: args.emojiDescription,
			},
		);
		if (args.definition !== undefined && args.translations !== undefined) {
			const existingRecord = isRecord(entry.record) ? entry.record : {};
			const existingKnowledge = isRecord(existingRecord.knowledge)
				? existingRecord.knowledge
				: {};
			const knowledge = {
				...existingKnowledge,
				definition: args.definition,
				translations: {
					en: [...args.translations.en],
					ru: [...args.translations.ru],
				},
			};
			const existingAccumulated = await findAccumulatedKnowledge(
				ctx,
				reading.readingKey,
			);
			await Promise.all([
				ctx.db.patch(entry._id, {
					record: { ...existingRecord, knowledge },
				}),
				replaceAccumulatedKnowledge(
					ctx,
					reading.readingKey,
					knowledge,
					{
						existing: existingAccumulated,
						status: "Full",
						coverage: coverageEvidenceFields(
							existingAccumulated,
							knowledge,
							[],
						),
					},
				),
			]);
		}
		await moveLinksToStoredLemma(ctx, parsedLemma);
		return {
			readingId: reading._id,
			lemmaId: lemma._id,
		};
	},
});

/**
 * Commits an on-demand Tier C Citation Lookup (`Lexeme` / `Locution` / `Saying`)
 * with ZERO fake `attestations` and ZERO fake `visitorEncounters`, moves safe
 * pending links, explicitly binds compound/homograph links with `autoBound: false`
 * when requested, and schedules Citation-mode Knowledge Production (ADR 0050).
 */
export const commitResolvedLexemeShadow = internalMutation({
	args: {
		visitorId: v.string(),
		lemmaJson: v.string(),
		emojiDescription: v.string(),
		shadowId: v.optional(v.id("shadows")),
		contextReadingId: v.optional(v.id("readings")),
		contextHint: v.optional(v.string()),
		explicitBind: v.optional(v.boolean()),
	},
	returns: v.object({
		readingId: v.id("readings"),
		lemmaId: v.id("lemmas"),
		readingCount: v.number(),
	}),
	handler: async (ctx, args) => {
		const parsedLemma = parseUnitAs(JSON.parse(args.lemmaJson), "Lemma");
		const { lemma, reading } = await ensureDictionaryLemmaAndReading(ctx, {
			parsedLemma,
			emojiDescription: args.emojiDescription,
		});
		await moveLinksToStoredLemma(ctx, parsedLemma);

		const shouldExplicitlyBind =
			args.contextReadingId !== undefined &&
			args.shadowId !== undefined &&
			(args.explicitBind === true ||
				isCoreHomographRisk({
					language: parsedLemma.language,
					family: parsedLemma.family,
					kind: parsedLemma.kind,
					canonicalForm: parsedLemma.canonicalForm,
				}));
		if (shouldExplicitlyBind && args.contextReadingId && args.shadowId) {
			await bindExplicitShadowLink(ctx, {
				ownerReadingId: args.contextReadingId,
				shadowId: args.shadowId,
				lemma: parsedLemma,
			});
		}

		await scheduleKnowledgeGeneration(ctx, {
			attemptKey: `citation:${reading._id}`,
			visitorId: args.visitorId,
			readingId: reading._id,
			...(args.contextHint !== undefined
				? { contextHint: args.contextHint }
				: {}),
			known: {
				reading,
				lemma,
				inspectRequestId: undefined,
			},
		});

		const lemmaReadings = await ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
			.take(10);
		return {
			readingId: reading._id,
			lemmaId: lemma._id,
			readingCount: lemmaReadings.length,
		};
	},
});
