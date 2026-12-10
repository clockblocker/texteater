import { dutchMorphemePolicy, germanMorphemePolicy } from "dumcorpus/runtime";
import type * as Dumling from "dumling/types";
import { isCoreHomographRisk, propagateMorphemes } from "dumrel";
import type * as Dumrel from "dumrel/types";
import {
	foldedCanonicalForm,
	lemmaIdentityKey,
} from "../../../server/linguisticIdentity";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { convexAuthoredCatalogPort } from "../../model/authoredCatalog";
import { prefetchMorphemeSources } from "../../model/breakdownParts";
import { shadowKeyFor } from "../../model/shadows";
import { asKnowledge } from "./breakdownFormations";
import {
	type BreakdownTarget,
	type BreakdownView,
	type LoadBreakdownViewOptions,
	pickAuthoredMorphemeDisplay,
} from "./breakdownTypes";
import {
	extractLemmaGender,
	extractOneLineGloss,
	hasVisitorEncounteredReadings,
} from "./knowledgeGloss";
import { memoized } from "./noteHelpers";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

export {
	type FormationItemView,
	type FormationsView,
	formationsValidator,
	type LoadFormationsOptions,
	loadFormations,
	MAX_FORMATION_REFERENCES,
} from "./breakdownFormations";
export {
	loadRootFamilyFormations,
	MAX_ROOT_HOP_DEPTH,
	MAX_ROOT_HOP1_SEEDS,
	MAX_ROOT_TOTAL_FORMATIONS,
	type RootFamilyResult,
} from "./breakdownRootFamily";
export {
	type BreakdownView,
	breakdownViewValidator,
	type LoadBreakdownViewOptions,
} from "./breakdownTypes";

/** Readings of one part's Lemma the walk looks through for a Breakdown. */
const MAX_PART_READINGS = 20;

function createBreakdownTargetResolver(
	ctx: QueryCtx,
	options: {
		readonly ownerKind: string;
		readonly visitorId?: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
	},
) {
	const catalog = convexAuthoredCatalogPort(ctx);
	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		options.explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];

	const lemmaByKey = memoized((lemmaKey: string) =>
		ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
			.unique(),
	);
	const shadowByKey = memoized((shadowKey: string) =>
		ctx.db
			.query("shadows")
			.withIndex("by_shadow_key", (q) => q.eq("shadowKey", shadowKey))
			.unique(),
	);
	const readingsByLemmaId = memoized((lemmaId: Id<"lemmas">) =>
		ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemmaId))
			.take(2),
	);
	const knowledgeByReadingKey = memoized((readingKey: string) =>
		ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", readingKey),
			)
			.unique(),
	);
	const authoredMorphemeByKey = memoized((compoundKey: string) => {
		const firstSep = compoundKey.indexOf(":");
		const secondSep = compoundKey.indexOf(":", firstSep + 1);
		const language = compoundKey.slice(0, firstSep);
		const kind = compoundKey.slice(firstSep + 1, secondSep);
		const canonicalForm = compoundKey.slice(secondSep + 1);
		return catalog.morphemeByKindAndForm(language, kind, canonicalForm);
	});
	const dictionaryLemmasForDescriptor = memoized(
		async (descriptorKey: string): Promise<readonly Doc<"lemmas">[]> => {
			const parsed = JSON.parse(descriptorKey) as {
				language: Dumling.Language;
				folded: string;
				family: Dumling.Family;
				kind: Dumling.Kind;
			};
			const candidates = await ctx.db
				.query("lemmas")
				.withIndex("by_shadow_descriptor", (q) =>
					q
						.eq("language", parsed.language)
						.eq("foldedCanonicalForm", parsed.folded)
						.eq("family", parsed.family)
						.eq("kind", parsed.kind),
				)
				.take(4);
			if (candidates.length === 0) return [];
			const memberships = await Promise.all(
				candidates.map((lemma) =>
					ctx.db
						.query("dictionaryLemmas")
						.withIndex("by_lemma_id", (q) =>
							q.eq("lemmaId", lemma._id),
						)
						.unique(),
				),
			);
			return candidates.filter((_lemma, idx) =>
				Boolean(memberships[idx]),
			);
		},
	);
	const encounteredReading = memoized(async (readingId: Id<"readings">) => {
		if (!options.visitorId) return false;
		const hit = await hasVisitorEncounteredReadings(
			ctx,
			options.visitorId,
			[readingId],
		);
		return hit.has(readingId);
	});

	const storedLemma = (target: Dumrel.LinkTarget) =>
		"unitKind" in target
			? lemmaByKey(lemmaIdentityKey(target))
			: Promise.resolve(null);

	function descriptorCacheKey(target: Dumrel.LinkTarget): string {
		return JSON.stringify({
			language: target.language,
			folded: foldedCanonicalForm(target),
			family: target.family,
			kind: target.kind,
		});
	}

	async function resolveSingleReadingLexeme(
		lemma: Doc<"lemmas">,
		only: Doc<"readings">,
		route: { canonicalForm: string; family: string; kind: string },
		gender: string | undefined,
	): Promise<BreakdownTarget> {
		const [knowRow, isEnc] = await Promise.all([
			knowledgeByReadingKey(only.readingKey),
			encounteredReading(only._id),
		]);
		const gloss = extractOneLineGloss(knowRow?.knowledge, preferredLangs);
		const emoji = unitReadingEmojiDescription(only);
		return {
			...route,
			canonicalForm: lemma.canonicalForm,
			state: "Resolved",
			...(gloss ? { gloss } : {}),
			...(emoji ? { emojiDescription: emoji } : {}),
			...(gender ? { gender } : {}),
			...(options.visitorId !== undefined
				? { isEncountered: isEnc }
				: {}),
			link: {
				kind: "Reading",
				readingId: only._id,
				lemmaId: lemma._id,
			},
		};
	}

	async function resolveStoredLexeme(
		lemma: Doc<"lemmas">,
		route: { canonicalForm: string; family: string; kind: string },
	): Promise<BreakdownTarget> {
		const readings = await readingsByLemmaId(lemma._id);
		const gender = extractLemmaGender(lemma.coreFeatures);
		if (readings.length === 1 && readings[0]) {
			return resolveSingleReadingLexeme(
				lemma,
				readings[0],
				route,
				gender,
			);
		}
		const lead = readings[0];
		const leadKnow = lead
			? await knowledgeByReadingKey(lead.readingKey)
			: null;
		const encFlags =
			lead && options.visitorId
				? await Promise.all(
						readings.map((r) => encounteredReading(r._id)),
					)
				: [];
		const gloss = leadKnow
			? extractOneLineGloss(leadKnow.knowledge, preferredLangs)
			: undefined;
		return {
			...route,
			canonicalForm: lemma.canonicalForm,
			state: "Resolved",
			...(gloss ? { gloss } : {}),
			...(gender ? { gender } : {}),
			...(options.visitorId !== undefined
				? { isEncountered: encFlags.some(Boolean) }
				: {}),
			link: { kind: "Lemma", lemmaId: lemma._id },
		};
	}

	function buildMorphemeHubLink(
		language: string,
		canonicalForm: string,
		formKind: string,
		shadow: Doc<"shadows"> | null,
		fallbackLemma: Doc<"lemmas"> | null,
	): BreakdownTarget["link"] {
		if (isSupportedTargetLanguage(language)) {
			return {
				kind: "Lens",
				lensKind: "hub",
				language,
				canonicalForm,
				family: "Morpheme",
				formKind,
				...(shadow ? { shadowId: shadow._id } : {}),
			};
		}
		if (fallbackLemma) return { kind: "Lemma", lemmaId: fallbackLemma._id };
		return shadow ? { kind: "Shadow", shadowId: shadow._id } : null;
	}

	function buildTierAMorphemeMeta(
		authored: NonNullable<
			Awaited<ReturnType<typeof authoredMorphemeByKey>>
		>,
		display: ReturnType<typeof pickAuthoredMorphemeDisplay> | undefined,
	): NonNullable<BreakdownTarget["morphemeMeta"]> {
		return {
			...(authored.separability
				? { separability: authored.separability }
				: {}),
			...(display?.derivedPos ? { derivedPos: display.derivedPos } : {}),
			...(display?.derivedGender
				? { derivedGender: display.derivedGender }
				: {}),
			...(authored.seeGuideId ? { seeGuideId: authored.seeGuideId } : {}),
			showFormations: authored.showFormations,
		};
	}

	async function resolveTierAMorpheme(
		target: Dumrel.LinkTarget,
		route: { canonicalForm: string; family: string; kind: string },
		shadow: Doc<"shadows"> | null,
	): Promise<BreakdownTarget> {
		const authored = await authoredMorphemeByKey(
			`${target.language}:${target.kind}:${target.canonicalForm}`,
		);
		const canonicalForm = authored?.canonicalForm ?? target.canonicalForm;
		const display = authored
			? pickAuthoredMorphemeDisplay(
					authored,
					options.explanationLanguage,
					options.ownerKind,
				)
			: undefined;
		return {
			...route,
			canonicalForm,
			state: authored ? "Authored" : "Unmet",
			...(display ? { gloss: display.gloss } : {}),
			...(authored
				? { morphemeMeta: buildTierAMorphemeMeta(authored, display) }
				: {}),
			link: buildMorphemeHubLink(
				target.language,
				canonicalForm,
				target.kind,
				shadow,
				null,
			),
		};
	}

	async function resolveTierBRoot(
		target: Dumrel.LinkTarget,
		route: { canonicalForm: string; family: string; kind: string },
		shadow: Doc<"shadows"> | null,
	): Promise<BreakdownTarget> {
		const rootLemma =
			(await storedLemma(target)) ??
			(
				await dictionaryLemmasForDescriptor(descriptorCacheKey(target))
			)[0] ??
			null;
		const leadRootReading = rootLemma
			? (await readingsByLemmaId(rootLemma._id))[0]
			: undefined;
		const leadRootKnow = leadRootReading
			? await knowledgeByReadingKey(leadRootReading.readingKey)
			: null;
		const gloss = leadRootKnow
			? extractOneLineGloss(leadRootKnow.knowledge, preferredLangs)
			: undefined;
		const emoji = leadRootReading
			? unitReadingEmojiDescription(leadRootReading)
			: undefined;
		const hasStoredRootExplanation = Boolean(leadRootReading && gloss);
		return {
			...route,
			state: hasStoredRootExplanation ? "Resolved" : "Unmet",
			...(gloss ? { gloss } : {}),
			...(emoji ? { emojiDescription: emoji } : {}),
			morphemeMeta: {
				hasStoredRootExplanation,
				showFormations: true,
			},
			link: buildMorphemeHubLink(
				target.language,
				target.canonicalForm,
				"Root",
				shadow,
				rootLemma,
			),
		};
	}

	async function resolveTierCLexeme(
		target: Dumrel.LinkTarget,
		route: { canonicalForm: string; family: string; kind: string },
		shadow: Doc<"shadows"> | null,
	): Promise<BreakdownTarget> {
		const exactLemma = await storedLemma(target);
		if (exactLemma) return resolveStoredLexeme(exactLemma, route);
		const candidates = await dictionaryLemmasForDescriptor(
			descriptorCacheKey(target),
		);
		const homographRisk = isCoreHomographRisk({
			language: target.language,
			family: target.family,
			kind: target.kind,
			canonicalForm: target.canonicalForm,
		});
		if (candidates.length === 1 && candidates[0] && !homographRisk) {
			return resolveStoredLexeme(candidates[0], route);
		}
		const shadowLink = shadow
			? ({ kind: "Shadow", shadowId: shadow._id } as const)
			: null;
		if (candidates.length >= 1) {
			return {
				...route,
				state: "Ambiguous",
				candidateCount: candidates.length,
				link: shadowLink,
			};
		}
		return { ...route, state: "Unmet", link: shadowLink };
	}

	/**
	 * Resolves a Breakdown piece target across the 3-tier lifecycle (ADR 0050,
	 * ADR 0051, ADR 0059):
	 * - Tier A (non-Root Morpheme): Authored catalog -> Hub-Spoke Lens (`$0`).
	 * - Tier B (`Morpheme/Root`): Unified Root Hub (`$0`), annotated when a
	 *   stored `Morpheme/Root` Reading exists.
	 * - Tier C (Lexeme / Locution): Direct 1-Reading link or multi-Reading Lemma
	 *   link when stored; `Ambiguous` or `Unmet` Shadow otherwise.
	 */
	async function resolveTarget(
		target: Dumrel.LinkTarget,
	): Promise<BreakdownTarget> {
		const route = {
			canonicalForm: target.canonicalForm,
			family: target.family,
			kind: target.kind,
		};
		const shadow = await shadowByKey(
			shadowKeyFor({ ...route, language: target.language }),
		);
		if (target.family === "Morpheme" && target.kind !== "Root") {
			return resolveTierAMorpheme(target, route, shadow);
		}
		if (target.family === "Morpheme" && target.kind === "Root") {
			return resolveTierBRoot(target, route, shadow);
		}
		return resolveTierCLexeme(target, route, shadow);
	}

	/**
	 * Every stored Reading of a part's Lemma that holds a Breakdown or Source.
	 * Never walks an unbound homograph-risk Shadow (Bug #9), while still
	 * walking unambiguous single-Lemma non-homograph Shadows cleanly.
	 */
	async function loadPartSources(
		target: Dumrel.LinkTarget,
	): Promise<readonly Dumrel.MorphemeSources[]> {
		let lemma = await storedLemma(target);
		if (!lemma) {
			if (
				isCoreHomographRisk({
					language: target.language,
					family: target.family,
					kind: target.kind,
					canonicalForm: target.canonicalForm,
				})
			) {
				return [];
			}
			const candidates = await dictionaryLemmasForDescriptor(
				descriptorCacheKey(target),
			);
			if (candidates.length === 1 && candidates[0]) {
				lemma = candidates[0];
			}
		}
		if (!lemma) return [];
		const readings = await ctx.db
			.query("readings")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
			.take(MAX_PART_READINGS);
		const rows = await Promise.all(
			readings.map((reading) =>
				knowledgeByReadingKey(reading.readingKey),
			),
		);
		const found: Dumrel.MorphemeSources[] = [];
		for (const row of rows) {
			const knowledge = asKnowledge(row?.knowledge);
			if (knowledge.breakdown || knowledge.source)
				found.push({
					breakdown: knowledge.breakdown,
					source: knowledge.source,
				});
		}
		return found;
	}

	return { resolveTarget, loadPartSources };
}

/** A shown morpheme as the view carries it: its Kind, `Merge`, `Chunk` or `Filler`. */
function shownKindAndTarget(piece: Dumrel.ShownMorpheme): {
	readonly kind: string;
	readonly target: Dumrel.LinkTarget | undefined;
	readonly parts?: readonly Dumrel.LinkTarget[];
} {
	switch (piece.kind) {
		case "Morpheme":
			return { kind: piece.target.kind, target: piece.target };
		case "Merge":
			return { kind: "Merge", target: undefined, parts: piece.parts };
		case "Unsplit":
			return { kind: "Chunk", target: piece.target };
		case "Filler":
			return { kind: "Filler", target: undefined };
	}
}

const MORPHEME_POLICIES: Readonly<
	Record<SupportedTargetLanguage, Dumrel.MorphemePolicy>
> = {
	de: germanMorphemePolicy,
	nl: dutchMorphemePolicy,
};

/**
 * A Reading's Breakdown for its Note, or undefined when it has none to show.
 * The morphemes are Dumrel's propagation under the language's policy (ADR 0051).
 */
export async function loadBreakdownView(
	ctx: QueryCtx,
	reading: Dumling.Reading<SupportedTargetLanguage>,
	knowledge: Dumrel.ReadingKnowledge,
	options?: LoadBreakdownViewOptions,
): Promise<BreakdownView | undefined> {
	const stored = knowledge.breakdown?.constituents;
	const policy = MORPHEME_POLICIES[reading.lemma.language];
	const { resolveTarget, loadPartSources } = createBreakdownTargetResolver(
		ctx,
		{
			ownerKind: reading.lemma.kind,
			visitorId: options?.visitorId,
			explanationLanguage: options?.explanationLanguage ?? "en",
		},
	);

	const loadConstituents = async () =>
		stored
			? Promise.all(
					stored.map(async (piece) => {
						if ("parts" in piece && Array.isArray(piece.parts)) {
							return {
								letters: piece.letters,
								parts: await Promise.all(
									piece.parts.map(resolveTarget),
								),
							};
						}
						return "target" in piece && piece.target
							? {
									letters: piece.letters,
									target: await resolveTarget(piece.target),
								}
							: { letters: piece.letters };
					}),
				)
			: undefined;

	const loadMorphemes = async (): Promise<BreakdownView["morphemes"]> => {
		if (!policy) return undefined;
		const owner = {
			breakdown: knowledge.breakdown,
			source: knowledge.source,
		};
		const lookup = await prefetchMorphemeSources(owner, loadPartSources);
		const shown = propagateMorphemes(
			{ reading, knowledge: owner },
			lookup,
			policy,
		);
		if (!shown) return undefined;
		return Promise.all(
			shown.map(async (piece) => {
				const { kind, target, parts } = shownKindAndTarget(piece);
				const resolvedParts = parts
					? await Promise.all(parts.map(resolveTarget))
					: undefined;
				return {
					letters: piece.letters,
					kind,
					target: target ? await resolveTarget(target) : null,
					...(resolvedParts ? { parts: resolvedParts } : {}),
				};
			}),
		);
	};

	const [constituents, morphemes] = await Promise.all([
		loadConstituents(),
		loadMorphemes(),
	]);
	if (!constituents && !morphemes) return undefined;
	return {
		...(constituents ? { constituents } : {}),
		...(morphemes ? { morphemes } : {}),
	};
}
