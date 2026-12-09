import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import {
	countVisitorReadingEncounters,
	extractOneLineGloss,
	extractPragmaticSummary,
	toPragmaticBadges,
} from "../notes/knowledgeGloss";
import { unitReadingEmojiDescription } from "../notes/unitReadingFamilies";
import { loadAuthoredFacetEntries } from "./facetedLens";
import type { MatrixLensView } from "./types";

export type MatrixLensId = "pronominaladverbien" | "de-posture-motion";

const PRONOMINAL_SERIES: readonly {
	readonly key: string;
	readonly label: string;
	readonly sublabel: string;
}[] = [
	{ key: "da", label: "da(r)-", sublabel: "Demonstrative" },
	{ key: "hier", label: "hier-", sublabel: "Proximal · Formal" },
	{ key: "wo-interrogative", label: "wo(r)-?", sublabel: "Question" },
	{ key: "wo-relative", label: "wo(r)-", sublabel: "Relative" },
	{ key: "einander", label: "-einander", sublabel: "Reciprocal" },
];

const POSTURE_MOTION_BASES: readonly {
	readonly key: string;
	readonly label: string;
	readonly sublabel: string;
}[] = [
	{ key: "stellen", label: "stellen", sublabel: "place upright (+Acc)" },
	{ key: "stehen", label: "stehen", sublabel: "stand (state)" },
	{ key: "legen", label: "legen", sublabel: "lay flat (+Acc)" },
	{ key: "liegen", label: "liegen", sublabel: "lie flat (state)" },
	{ key: "sitzen", label: "sitzen", sublabel: "sit (state)" },
];

const POSTURE_PREFIXES: readonly {
	readonly prefix: string;
	readonly label: string;
	readonly hint: string;
}[] = [
	{ prefix: "", label: "∅ (base)", hint: "simple verb" },
	{ prefix: "ab", label: "ab-", hint: "off / away / down" },
	{ prefix: "an", label: "an-", hint: "at / on / start" },
	{ prefix: "auf", label: "auf-", hint: "up / open / onto" },
	{ prefix: "aus", label: "aus-", hint: "out / off / complete" },
	{ prefix: "be", label: "be-", hint: "transit. / supply" },
	{ prefix: "ein", label: "ein-", hint: "into / set up" },
	{ prefix: "ent", label: "ent-", hint: "away / emerge" },
	{ prefix: "er", label: "er-", hint: "achieve / result" },
	{ prefix: "fest", label: "fest-", hint: "fixed / determine" },
	{ prefix: "her", label: "her-", hint: "toward / produce" },
	{ prefix: "hin", label: "hin-", hint: "away / down" },
	{ prefix: "nach", label: "nach-", hint: "after / follow" },
	{ prefix: "über", label: "über-", hint: "over / transfer" },
	{ prefix: "um", label: "um-", hint: "around / rearrange" },
	{ prefix: "unter", label: "unter-", hint: "under / subject" },
	{ prefix: "ver", label: "ver-", hint: "shift / misplace" },
	{ prefix: "vor", label: "vor-", hint: "before / introduce" },
	{ prefix: "weg", label: "weg-", hint: "away" },
	{ prefix: "zu", label: "zu-", hint: "to / deliver / belong" },
	{ prefix: "zurück", label: "zurück-", hint: "back" },
	{ prefix: "zusammen", label: "zusammen-", hint: "together" },
];

/** Curated high-frequency German posture/motion matrix cells for dimmed gap previews. */
const CURATED_POSTURE_GAPS: Readonly<Record<string, string>> = {
	stellen: "put upright",
	stehen: "stand",
	legen: "lay down",
	liegen: "lie",
	sitzen: "sit",
	abstellen: "park / turn off",
	abstehen: "stick out",
	ablegen: "take off / pass exam",
	anstellen: "hire / queue",
	anstehen: "line up / be pending",
	anlegen: "invest / put on",
	anliegen: "fit closely / matter",
	aufstellen: "set up / propose",
	aufstehen: "get up / stand up",
	auflegen: "hang up / put on",
	aufliegen: "rest on",
	aufsitzen: "mount / fall for",
	ausstellen: "exhibit / issue",
	ausstehen: "endure / be owed",
	auslegen: "interpret / lay out",
	ausliegen: "be on display",
	bestellen: "order",
	bestehen: "exist / pass / insist",
	belegen: "prove / occupy / top",
	besitzen: "own / possess",
	einstellen: "adjust / hire / stop",
	einstehen: "vouch for",
	einlegen: "insert / pickle",
	entstehen: "arise / emerge",
	erstellen: "create / compile",
	erlegen: "bag / hunt down",
	erliegen: "succumb to",
	feststellen: "notice / determine",
	feststehen: "be certain",
	festlegen: "fix / define",
	festsitzen: "be stuck",
	herstellen: "manufacture / produce",
	hinstellen: "place / portray",
	hinlegen: "lay down / lie down",
	nachstellen: "adjust / stalk",
	nachstehen: "be inferior to",
	nachlegen: "add more",
	überstehen: "survive / get through",
	überlegen: "think over / superior",
	umstellen: "rearrange / surround",
	umlegen: "wrap / kill / allocate",
	unterstellen: "insinuate / store under",
	unterliegen: "be subject to / lose",
	verstellen: "adjust / disguise",
	verstehen: "understand",
	verlegen: "misplace / publish",
	vorstellen: "introduce / imagine",
	vorstehen: "protrude / preside",
	vorlegen: "present / submit",
	vorliegen: "be available / exist",
	vorsitzen: "chair / preside",
	wegstellen: "put away",
	weglegen: "put aside",
	zustellen: "deliver / block",
	zustehen: "be entitled to",
	zulegen: "gain / get oneself",
	zurückstellen: "postpone / reset",
	zurückstehen: "stand back",
	zurücklegen: "cover distance / save",
	zurückliegen: "lie in the past",
	zusammenstellen: "compile / assemble",
	zusammenstehen: "stand together",
	zusammenlegen: "pool / fold",
	zusammensitzen: "sit together",
};

function buildPronominalChip(input: {
	readonly entry: Awaited<
		ReturnType<typeof loadAuthoredFacetEntries>
	>[number];
	readonly readingIdByKey: ReadonlyMap<string, Id<"readings">>;
	readonly encounters: ReadonlyMap<Id<"readings">, number>;
	readonly preferredLangs: readonly Dumrel.TranslationLanguage[];
}) {
	const { entry } = input;
	const readingId = input.readingIdByKey.get(entry.readingKey);
	const encounterCount = readingId
		? (input.encounters.get(readingId) ?? 0)
		: 0;
	const pragmatics = extractPragmaticSummary(entry.knowledge);
	const gloss = extractOneLineGloss(entry.knowledge, input.preferredLangs);
	return {
		chipKey: entry.readingKey,
		readingKey: entry.readingKey,
		...(readingId ? { readingId } : {}),
		displayForm: entry.canonicalForm,
		canonicalForm: entry.canonicalForm,
		...(entry.emojiDescription
			? { emojiDescription: entry.emojiDescription }
			: {}),
		...(gloss ? { gloss } : {}),
		senseCount: 1,
		encounterCount,
		isEncountered: encounterCount > 0,
		isAuthored: true,
		pragmatics: toPragmaticBadges(pragmatics),
	};
}

function buildPostureStoredChip(input: {
	readonly lemma: Doc<"lemmas">;
	readonly prefix: string;
	readonly form: string;
	readonly readingsByLemmaId: ReadonlyMap<Id<"lemmas">, Doc<"readings">[]>;
	readonly encounters: ReadonlyMap<Id<"readings">, number>;
	readonly knowledgeByKey: ReadonlyMap<string, unknown>;
	readonly preferredLangs: readonly Dumrel.TranslationLanguage[];
}) {
	const { lemma, prefix, form } = input;
	const readings = input.readingsByLemmaId.get(lemma._id) ?? [];
	const sortedReadings = [...readings].sort(
		(a, b) =>
			(input.encounters.get(b._id) ?? 0) -
			(input.encounters.get(a._id) ?? 0),
	);
	const primary = sortedReadings[0];
	const totalEnc = readings.reduce(
		(sum, r) => sum + (input.encounters.get(r._id) ?? 0),
		0,
	);
	const knowledge = primary
		? input.knowledgeByKey.get(primary.readingKey)
		: undefined;
	const pragmatics = extractPragmaticSummary(knowledge);
	const gloss =
		extractOneLineGloss(knowledge, input.preferredLangs) ??
		CURATED_POSTURE_GAPS[form];
	const sep = prefix.length > 0 ? verbSeparability(lemma) : undefined;
	return {
		chipKey: lemma.lemmaKey,
		...(primary
			? {
					readingKey: primary.readingKey,
					readingId: primary._id,
					emojiDescription: unitReadingEmojiDescription(primary),
				}
			: {}),
		lemmaId: lemma._id,
		displayForm: formatVerbDisplay(lemma),
		canonicalForm: lemma.canonicalForm,
		...(gloss ? { gloss } : {}),
		...(sep ? { separability: sep } : {}),
		senseCount: Math.max(readings.length, 1),
		encounterCount: totalEnc,
		isEncountered: totalEnc > 0,
		isAuthored: false,
		pragmatics: toPragmaticBadges(pragmatics),
	};
}

async function loadPronominalAdverbsMatrix(
	ctx: QueryCtx,
	language: string,
	visitorId: string,
	explanationLanguage: Dumrel.TranslationLanguage,
) {
	const entries = await loadAuthoredFacetEntries(
		ctx,
		language,
		"pronominalAdverb",
	);
	const readingDocs = await Promise.all(
		entries.map((entry) =>
			ctx.db
				.query("readings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", entry.readingKey),
				)
				.unique(),
		),
	);
	const readingIdByKey = new Map<string, Id<"readings">>();
	for (const doc of readingDocs) {
		if (doc) readingIdByKey.set(doc.readingKey, doc._id);
	}
	const encounters = await countVisitorReadingEncounters(ctx, visitorId, [
		...readingIdByKey.values(),
	]);
	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];

	const prepSet = new Set<string>();
	const cellMap = new Map<string, typeof entries>();
	for (const entry of entries) {
		const prep =
			typeof entry.facets.preposition === "string"
				? entry.facets.preposition
				: "";
		const series =
			typeof entry.facets.series === "string" ? entry.facets.series : "";
		if (!prep || !series) continue;
		prepSet.add(prep);
		const key = `${prep}\0${series}`;
		const list = cellMap.get(key);
		if (list) list.push(entry);
		else cellMap.set(key, [entry]);
	}

	const prepositions = [...prepSet].sort((a, b) => a.localeCompare(b, "de"));
	let encounteredCount = 0;
	let totalCount = 0;

	const rows = prepositions.map((prep) => ({
		rowKey: prep,
		label: prep,
		cells: PRONOMINAL_SERIES.map((series) => {
			const items = cellMap.get(`${prep}\0${series.key}`) ?? [];
			const chips = items.map((entry) => {
				const chip = buildPronominalChip({
					entry,
					readingIdByKey,
					encounters,
					preferredLangs,
				});
				totalCount += 1;
				if (chip.isEncountered) encounteredCount += 1;
				return chip;
			});
			return { columnKey: series.key, chips };
		}),
	}));

	return {
		lensId: "pronominaladverbien" as const,
		title: "Pronominaladverbien (da- / hier- / wo-)",
		subtitle:
			"19 German prepositions crossed with demonstrative, formal, question, relative, and reciprocal stems.",
		explanationLanguage,
		columnHeaders: PRONOMINAL_SERIES.map((series) => ({
			key: series.key,
			label: series.label,
			sublabel: series.sublabel,
		})),
		rows,
		encounteredCount,
		totalCount,
	};
}

function verbSeparability(lemma: Doc<"lemmas">): "Sep" | "Insep" | undefined {
	if (!isRecord(lemma.coreFeatures)) return undefined;
	const prefix = lemma.coreFeatures.hasSepPrefix;
	if (typeof prefix === "string" && prefix.length > 0) return "Sep";
	return "Insep";
}

function formatVerbDisplay(lemma: Doc<"lemmas">): string {
	if (isRecord(lemma.coreFeatures)) {
		const sep = lemma.coreFeatures.hasSepPrefix;
		if (
			typeof sep === "string" &&
			sep.length > 0 &&
			lemma.canonicalForm.toLowerCase().startsWith(sep.toLowerCase())
		) {
			return `${lemma.canonicalForm.slice(0, sep.length)}·${lemma.canonicalForm.slice(sep.length)}`;
		}
	}
	return lemma.canonicalForm;
}

async function loadPostureMotionMatrix(
	ctx: QueryCtx,
	language: string,
	visitorId: string,
	explanationLanguage: Dumrel.TranslationLanguage,
	showUnmetGaps: boolean,
) {
	const candidateForms: string[] = [];
	for (const { prefix } of POSTURE_PREFIXES) {
		for (const base of POSTURE_MOTION_BASES) {
			candidateForms.push(`${prefix}${base.key}`);
		}
	}

	const lemmaGroups = await Promise.all(
		candidateForms.map((form) =>
			ctx.db
				.query("lemmas")
				.withIndex("by_shadow_descriptor", (q) =>
					q
						.eq("language", language as "de")
						.eq("foldedCanonicalForm", form.toLocaleLowerCase("de"))
						.eq("family", "Lexeme")
						.eq("kind", "VERB"),
				)
				.take(4),
		),
	);

	const lemmasByForm = new Map<string, Doc<"lemmas">[]>();
	const allLemmas: Doc<"lemmas">[] = [];
	for (const [index, form] of candidateForms.entries()) {
		const found = lemmaGroups[index] ?? [];
		if (found.length > 0) {
			lemmasByForm.set(form, found);
			allLemmas.push(...found);
		}
	}

	const readingsPerLemma = await Promise.all(
		allLemmas.map((lemma) =>
			ctx.db
				.query("readings")
				.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemma._id))
				.take(12),
		),
	);
	const readingsByLemmaId = new Map<Id<"lemmas">, Doc<"readings">[]>();
	const allReadings: Doc<"readings">[] = [];
	for (const [index, lemma] of allLemmas.entries()) {
		const list = readingsPerLemma[index] ?? [];
		readingsByLemmaId.set(lemma._id, list);
		allReadings.push(...list);
	}

	const [encounters, knowledgeRows] = await Promise.all([
		countVisitorReadingEncounters(
			ctx,
			visitorId,
			allReadings.map((r) => r._id),
		),
		Promise.all(
			allReadings.map((r) =>
				ctx.db
					.query("accumulatedKnowledge")
					.withIndex("by_owner_reading_key", (q) =>
						q.eq("ownerReadingKey", r.readingKey),
					)
					.unique(),
			),
		),
	]);
	const knowledgeByKey = new Map<string, unknown>();
	for (const [index, reading] of allReadings.entries()) {
		knowledgeByKey.set(reading.readingKey, knowledgeRows[index]?.knowledge);
	}

	const preferredLangs: readonly Dumrel.TranslationLanguage[] =
		explanationLanguage === "ru" ? ["ru", "en"] : ["en", "ru"];

	let encounteredCount = 0;
	let totalCount = 0;
	const rows = [];

	for (const { prefix, label, hint } of POSTURE_PREFIXES) {
		let rowHasContent = false;
		const cells = POSTURE_MOTION_BASES.map((base) => {
			const form = `${prefix}${base.key}`;
			const storedLemmas = lemmasByForm.get(form) ?? [];
			if (storedLemmas.length > 0) {
				rowHasContent = true;
				const chips = storedLemmas.map((lemma) => {
					const chip = buildPostureStoredChip({
						lemma,
						prefix,
						form,
						readingsByLemmaId,
						encounters,
						knowledgeByKey,
						preferredLangs,
					});
					totalCount += 1;
					if (chip.isEncountered) encounteredCount += 1;
					return chip;
				});
				return { columnKey: base.key, chips };
			}
			const gapGloss = CURATED_POSTURE_GAPS[form];
			if (showUnmetGaps && gapGloss) {
				rowHasContent = true;
				totalCount += 1;
				return {
					columnKey: base.key,
					chips: [
						{
							chipKey: `gap:${form}`,
							displayForm:
								prefix.length > 0 &&
								!["be", "ent", "er", "ver"].includes(prefix)
									? `${prefix}·${base.key}`
									: form,
							canonicalForm: form,
							gloss: gapGloss,
							senseCount: 0,
							encounterCount: 0,
							isEncountered: false,
							isAuthored: false,
							pragmatics: {},
						},
					],
				};
			}
			return { columnKey: base.key, chips: [] };
		});
		if (rowHasContent) {
			rows.push({
				rowKey: prefix || "_base",
				label,
				sublabel: hint,
				cells,
			});
		}
	}

	return {
		lensId: "de-posture-motion" as const,
		title: "Posture & Motion Verb Matrix",
		subtitle:
			"German prefixes crossed with stellen / stehen / legen / liegen / sitzen — splitting separable vs inseparable verbs into dual chips.",
		explanationLanguage,
		columnHeaders: POSTURE_MOTION_BASES.map((base) => ({
			key: base.key,
			label: base.label,
			sublabel: base.sublabel,
		})),
		rows,
		encounteredCount,
		totalCount,
	};
}

export async function loadMatrixLens(
	ctx: QueryCtx,
	input: {
		readonly language: string;
		readonly lensId: MatrixLensId;
		readonly visitorId: string;
		readonly explanationLanguage: Dumrel.TranslationLanguage;
		readonly showUnmetGaps?: boolean;
	},
): Promise<MatrixLensView> {
	if (input.lensId === "pronominaladverbien") {
		return loadPronominalAdverbsMatrix(
			ctx,
			input.language,
			input.visitorId,
			input.explanationLanguage,
		);
	}
	return loadPostureMotionMatrix(
		ctx,
		input.language,
		input.visitorId,
		input.explanationLanguage,
		input.showUnmetGaps ?? true,
	);
}
