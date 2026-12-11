import { createHash } from "node:crypto";
import { canonicalJson } from "common-utils";
import { authoredGuides } from "dumcorpus/guides";
import {
	allMorphemeCatalogEntries,
	authoredComponent,
	authoredMembers,
	closedRoute,
	deriveGrammaticalComponent,
	dutchAbbreviations,
	dutchClitics,
	dutchFusions,
	germanAbbreviations,
	germanAdpositionEntry,
	germanClitics,
	germanFusions,
	selectGrammaticalAlternatives,
} from "dumcorpus/inventories";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	type AuthoredCatalogMorpheme,
	type AuthoredGrammaticalAlternative,
	type AuthoredShorthandKind,
	closedRouteKey,
	type GuideMorphemeBandRow,
	morphemeCatalogKey,
	normalizeFusionForm,
	normalizeMorphemeCanonicalForm,
	normalizeShorthandForm,
} from "../shared/authored-catalog";
import type {
	CompiledAuthoredGuide,
	GuideTriggerRow,
} from "../shared/guide-types";
import {
	definiteArticleComponentKey,
	SUBJECT_EXPLETIVE_ES_COMPONENT_KEY,
} from "../shared/languages/de";
import {
	foldedCanonicalForm,
	lemmaIdentityKey,
	readingIdentityKey,
} from "./linguisticIdentity";

type AuthoredCatalogReadingRow = {
	readonly readingKey: string;
	readonly lemmaKey: string;
	readonly language: string;
	readonly shadowDescriptorKey: string;
	readonly isArticle: boolean;
	readonly reading: unknown;
	readonly lemma: unknown;
	readonly knowledge: unknown;
	readonly functionalFacets?: unknown;
	readonly usageTip?: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	readonly seeGuideId?: string;
};

type AuthoredCatalogFusionRow = {
	readonly language: string;
	readonly form: string;
	readonly components: readonly string[];
	readonly oneLiner: string;
};

type AuthoredCatalogComponentRow = {
	readonly componentKey: string;
	readonly language: string;
	readonly reading: unknown;
	readonly surface: unknown;
};

type AuthoredCatalogAlternativeRow = {
	readonly lemmaKey: string;
	readonly language: string;
	readonly alternatives: readonly AuthoredGrammaticalAlternative[];
};

type AuthoredCatalogShorthandRow = {
	readonly language: string;
	readonly normalizedForm: string;
	readonly form: string;
	readonly kind: AuthoredShorthandKind;
	readonly expansions: readonly string[];
};

export type AuthoredCatalogSnapshot = {
	readonly contentHash: string;
	readonly closedRoutes: readonly string[];
	readonly readings: readonly AuthoredCatalogReadingRow[];
	readonly morphemes: readonly AuthoredCatalogMorpheme[];
	readonly fusions: readonly AuthoredCatalogFusionRow[];
	readonly shorthands: readonly AuthoredCatalogShorthandRow[];
	readonly components: readonly AuthoredCatalogComponentRow[];
	readonly alternatives: readonly AuthoredCatalogAlternativeRow[];
	readonly guides: readonly CompiledAuthoredGuide[];
	readonly guideTriggers: readonly GuideTriggerRow[];
	readonly guideMorphemeBands: readonly GuideMorphemeBandRow[];
};

const DEFINITE_ARTICLE_FORMS = new Set([
	"der",
	"die",
	"das",
	"dem",
	"den",
	"des",
]);

function readingNumber(reading: Dumling.Reading): string | null | undefined {
	return (reading.lemma.coreFeatures as { number?: string | null }).number;
}

function buildAlternativesForLemma(
	lemma: Dumling.Lemma<"de">,
): readonly AuthoredGrammaticalAlternative[] {
	if (lemma.family !== "Lexeme") return [];
	if (lemma.kind === "PRON") {
		return (["case", "person", "number"] as const).flatMap((feature) =>
			selectGrammaticalAlternatives({
				source: lemma,
				vary: [feature],
			}).map((reading) => ({
				feature,
				readingKey: readingIdentityKey(reading),
				canonicalForm: reading.lemma.canonicalForm,
				reading,
			})),
		);
	}
	if (lemma.kind === "DET") {
		return (["case", "gender", "number"] as const).flatMap((feature) =>
			selectGrammaticalAlternatives({
				source: lemma,
				vary: feature === "number" ? ["number", "gender"] : [feature],
			})
				.filter(
					(reading) =>
						feature !== "number" ||
						readingNumber(reading) !== lemma.coreFeatures.number,
				)
				.map((reading) => ({
					feature,
					readingKey: readingIdentityKey(reading),
					canonicalForm: reading.lemma.canonicalForm,
					reading,
				})),
		);
	}
	return [];
}

function recordGermanMemberExtras(
	deMember: Extract<
		(typeof authoredMembers)[number],
		{ readonly lemma: Dumling.Lemma<"de"> }
	>,
	lemmaKey: string,
	isArticle: boolean,
	componentByKey: Map<string, AuthoredCatalogComponentRow>,
	seenAlternativeLemmas: Set<string>,
	alternatives: AuthoredCatalogAlternativeRow[],
): void {
	if (isArticle && DEFINITE_ARTICLE_FORMS.has(deMember.lemma.canonicalForm)) {
		const core: Readonly<Record<string, unknown>> =
			deMember.lemma.coreFeatures;
		const componentKey = definiteArticleComponentKey({
			case: String(core.case),
			number: String(core.number),
			gender: typeof core.gender === "string" ? core.gender : null,
		});
		if (!componentByKey.has(componentKey)) {
			const component = authoredComponent(deMember);
			componentByKey.set(componentKey, {
				componentKey,
				language: "de",
				reading: component.reading,
				surface: component.surface,
			});
		}
	}

	if (
		seenAlternativeLemmas.has(lemmaKey) ||
		deMember.lemma.family !== "Lexeme" ||
		(deMember.lemma.kind !== "PRON" && deMember.lemma.kind !== "DET")
	) {
		return;
	}
	seenAlternativeLemmas.add(lemmaKey);
	const lemmaAlts = buildAlternativesForLemma(deMember.lemma);
	if (lemmaAlts.length > 0) {
		alternatives.push({
			lemmaKey,
			language: "de",
			alternatives: lemmaAlts,
		});
	}
}

function buildSubjectExpletiveComponent(): AuthoredCatalogComponentRow | null {
	const subjectExpletive = deriveGrammaticalComponent({
		unitKind: "Surface",
		language: "de",
		lemma: {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "regnen",
			coreFeatures: { hasSepPrefix: null },
		},
		normalizedSurface: "regnet",
		spelling: { kind: "Canonical" },
		surfaceFeatures: null,
		inflectionalFeatures: {
			finite: true,
			expletive: "Subject",
			mood: "Ind",
			tense: "Pres",
			person: "3",
			number: "Sing",
		},
	} as unknown as Dumling.Surface);
	if (!subjectExpletive) return null;
	return {
		componentKey: SUBJECT_EXPLETIVE_ES_COMPONENT_KEY,
		language: "de",
		reading: subjectExpletive.reading,
		surface: subjectExpletive.surface,
	};
}

function deriveAdpositionFacets(
	entry: NonNullable<ReturnType<typeof germanAdpositionEntry>>,
) {
	if (entry.family === "Locution") {
		return {
			kind: "adposition",
			governedCases: [...entry.cases.allowed],
			twoWay: entry.cases.twoWay,
			...(entry.cases.preferred
				? { preferredCase: entry.cases.preferred }
				: {}),
			positions: ["Circum"],
		};
	}
	const positions: string[] = [];
	const cases = new Set<string>();
	let twoWay = false;
	let preferredCase: string | null = null;
	for (const [pos, cfg] of Object.entries(entry.positions)) {
		if (!cfg) continue;
		positions.push(pos);
		for (const c of cfg.allowed) cases.add(c);
		if (cfg.twoWay) twoWay = true;
		if (cfg.preferred) preferredCase = cfg.preferred;
	}
	return {
		kind: "adposition",
		governedCases: [...cases],
		twoWay,
		...(preferredCase ? { preferredCase } : {}),
		positions,
	};
}

function deriveFunctionalFacets(
	member: (typeof authoredMembers)[number],
): unknown {
	if (member.functionalFacets !== undefined) return member.functionalFacets;
	if (member.lemma.language !== "de" || member.lemma.kind !== "ADP") {
		return undefined;
	}
	const entry = germanAdpositionEntry(member.lemma);
	return entry ? deriveAdpositionFacets(entry) : undefined;
}

function toGuideMorphemeBandRow(
	entry: AuthoredCatalogMorpheme,
	sense: AuthoredCatalogMorpheme["senses"][number],
	senseIndex: number,
	cue: NonNullable<
		AuthoredCatalogMorpheme["senses"][number]["formalCues"]
	>[number],
	band:
		| NonNullable<CompiledAuthoredGuide["accumulatorBands"]>[number]
		| undefined,
	order: number,
): GuideMorphemeBandRow {
	const slotVisibility =
		cue.slotVisibility ??
		(entry.catalogTier === "compound"
			? "earned"
			: (band?.visibility ?? "earned"));
	const filterPos = cue.formationFilter?.pos ?? sense.derivedPos;
	return {
		guideId: cue.guideId,
		bandId: cue.bandId,
		language: entry.language,
		morphemeKey: entry.morphemeKey,
		canonicalForm: entry.canonicalForm,
		kind: entry.kind,
		senseIndex,
		certainty: cue.certainty,
		slotVisibility,
		catalogTier: entry.catalogTier,
		glossEn: sense.gloss.en,
		glossRu: sense.gloss.ru,
		...(cue.label ? { labelEn: cue.label.en, labelRu: cue.label.ru } : {}),
		...(cue.condition
			? { conditionEn: cue.condition.en, conditionRu: cue.condition.ru }
			: {}),
		...(filterPos ? { filterPos } : {}),
		...(cue.formationFilter?.separability
			? { filterSeparability: cue.formationFilter.separability }
			: {}),
		order,
	};
}

function buildGuideMorphemeBands(
	guides: readonly CompiledAuthoredGuide[],
	morphemes: readonly AuthoredCatalogMorpheme[],
): GuideMorphemeBandRow[] {
	const guideBandMap = new Map<
		string,
		NonNullable<CompiledAuthoredGuide["accumulatorBands"]>[number]
	>();
	for (const guide of guides) {
		for (const band of guide.accumulatorBands ?? []) {
			guideBandMap.set(`${guide.id}#${band.id}`, band);
		}
	}
	const rows: GuideMorphemeBandRow[] = [];
	for (const entry of morphemes) {
		for (const [senseIndex, sense] of entry.senses.entries()) {
			for (const cue of sense.formalCues ?? []) {
				const band = guideBandMap.get(`${cue.guideId}#${cue.bandId}`);
				rows.push(
					toGuideMorphemeBandRow(
						entry,
						sense,
						senseIndex,
						cue,
						band,
						rows.length,
					),
				);
			}
		}
	}
	return rows;
}

let cachedSnapshot: AuthoredCatalogSnapshot | undefined;

/**
 * Builds the deterministic, hash-stamped snapshot of `dumcorpus/inventories`
 * used to seed the Convex `authoredCatalog*` tables and back the in-memory
 * `AuthoredCatalogPort` adapter. Node/test-only: never import from a V8
 * Convex isolate.
 */
export function buildAuthoredCatalogSnapshot(): AuthoredCatalogSnapshot {
	if (cachedSnapshot) return cachedSnapshot;

	const readings: AuthoredCatalogReadingRow[] = [];
	const closedRouteSet = new Set<string>();
	const componentByKey = new Map<string, AuthoredCatalogComponentRow>();
	const seenAlternativeLemmas = new Set<string>();
	const alternatives: AuthoredCatalogAlternativeRow[] = [];

	for (const member of authoredMembers) {
		const readingKey = readingIdentityKey(member.reading);
		const lemmaKey = lemmaIdentityKey(member.lemma);
		const isArticle =
			member.lemma.kind === "DET" &&
			"pronType" in member.lemma.coreFeatures &&
			member.lemma.coreFeatures.pronType === "Art";

		const functionalFacets = deriveFunctionalFacets(member);
		const shadowDescriptorKey = `${member.lemma.language}:${member.lemma.family}:${member.lemma.kind}:${foldedCanonicalForm(member.lemma)}`;
		readings.push({
			readingKey,
			lemmaKey,
			language: member.lemma.language,
			shadowDescriptorKey,
			isArticle,
			reading: member.reading,
			lemma: member.lemma,
			knowledge: member.knowledge,
			...(functionalFacets !== undefined ? { functionalFacets } : {}),
			...(member.usageTip ? { usageTip: member.usageTip } : {}),
			...(member.seeGuideId ? { seeGuideId: member.seeGuideId } : {}),
		});

		const route = {
			language: member.lemma.language,
			family: member.lemma.family,
			kind: member.lemma.kind,
		};
		if (closedRoute(route)) closedRouteSet.add(closedRouteKey(route));

		if (member.lemma.language === "de") {
			recordGermanMemberExtras(
				member as Extract<
					typeof member,
					{ readonly lemma: Dumling.Lemma<"de"> }
				>,
				lemmaKey,
				isArticle,
				componentByKey,
				seenAlternativeLemmas,
				alternatives,
			);
		}
	}

	const subjectExpletive = buildSubjectExpletiveComponent();
	if (subjectExpletive) {
		componentByKey.set(subjectExpletive.componentKey, subjectExpletive);
	}

	const fusions: AuthoredCatalogFusionRow[] = [
		...germanFusions.map((entry) => ({
			language: "de",
			form: normalizeFusionForm("de", entry.form),
			components: entry.components.map(({ surface }) => surface),
			oneLiner: entry.oneLiner,
		})),
		...Object.entries(dutchFusions).map(([form, entry]) => ({
			language: "nl",
			form: normalizeFusionForm("nl", form),
			components: entry.components.map(({ surface }) => surface),
			oneLiner: entry.explanation,
		})),
	];

	const shorthandByKey = new Map<string, AuthoredCatalogShorthandRow>();
	const addShorthand = (
		language: string,
		form: string,
		kind: AuthoredShorthandKind,
		surface: string | readonly string[],
	) => {
		const normalizedForm = normalizeShorthandForm(language, form);
		const key = `${language}:${normalizedForm}`;
		if (shorthandByKey.has(key)) return;
		shorthandByKey.set(key, {
			language,
			normalizedForm,
			form,
			kind,
			expansions: typeof surface === "string" ? [surface] : [...surface],
		});
	};
	for (const entry of germanClitics) {
		addShorthand("de", entry.clitic, "Clitic", entry.surface);
	}
	for (const entry of germanAbbreviations) {
		addShorthand("de", entry.text, "Abbreviation", entry.surface);
		if (entry.dotOptional && entry.text.endsWith(".")) {
			addShorthand(
				"de",
				entry.text.slice(0, -1),
				"Abbreviation",
				entry.surface,
			);
		}
	}
	for (const [clitic, surfaces] of Object.entries(dutchClitics)) {
		addShorthand("nl", clitic, "Clitic", surfaces);
	}
	for (const [abbr, expansion] of Object.entries(dutchAbbreviations)) {
		addShorthand("nl", abbr, "Abbreviation", expansion);
	}
	const shorthands = [...shorthandByKey.values()].sort((a, b) =>
		`${a.language}:${a.normalizedForm}`.localeCompare(
			`${b.language}:${b.normalizedForm}`,
		),
	);

	const guides: CompiledAuthoredGuide[] = [...authoredGuides].sort((a, b) =>
		a.id.localeCompare(b.id),
	);
	const guideTriggers: GuideTriggerRow[] = guides.flatMap((guide) =>
		guide.anchors.map((anchor) => ({
			triggerKey: anchor.triggerKey,
			guideId: guide.id,
			language: guide.language,
			noteScopes: anchor.noteScopes,
			...(anchor.surfaceOnFront ? { surfaceOnFront: true } : {}),
			...(anchor.priority !== undefined
				? { priority: anchor.priority }
				: {}),
			...(anchor.where !== undefined ? { where: anchor.where } : {}),
		})),
	);

	const closedRoutes = [...closedRouteSet].sort();
	const components = [...componentByKey.values()].sort((a, b) =>
		a.componentKey.localeCompare(b.componentKey),
	);
	const morphemes: AuthoredCatalogMorpheme[] = allMorphemeCatalogEntries
		.map((entry) => {
			const canonicalForm = normalizeMorphemeCanonicalForm(
				entry.canonicalForm,
			);
			return {
				morphemeKey: morphemeCatalogKey(
					entry.language,
					entry.kind,
					canonicalForm,
				),
				language: entry.language,
				canonicalForm,
				kind: entry.kind,
				...(entry.separability
					? { separability: entry.separability }
					: {}),
				catalogTier: entry.catalogTier,
				showFormations: entry.showFormations,
				glossEn: entry.gloss.en,
				glossRu: entry.gloss.ru,
				coreFunctionEn: entry.coreFunction.en,
				coreFunctionRu: entry.coreFunction.ru,
				senses: entry.senses.map((sense) => ({
					...(sense.label ? { label: { ...sense.label } } : {}),
					gloss: { ...sense.gloss },
					coreFunction: { ...sense.coreFunction },
					...(sense.derivedPos
						? { derivedPos: sense.derivedPos }
						: {}),
					...(sense.derivedGender
						? { derivedGender: sense.derivedGender }
						: {}),
					...(sense.readingHint
						? { readingHint: { ...sense.readingHint } }
						: {}),
					...(sense.formalCues && sense.formalCues.length > 0
						? {
								formalCues: sense.formalCues.map((cue) => ({
									guideId: cue.guideId,
									bandId: cue.bandId,
									certainty: cue.certainty,
									...(cue.label
										? { label: { ...cue.label } }
										: {}),
									...(cue.condition
										? { condition: { ...cue.condition } }
										: {}),
									...(cue.slotVisibility
										? {
												slotVisibility:
													cue.slotVisibility,
											}
										: {}),
									...(cue.formationFilter
										? {
												formationFilter: {
													...cue.formationFilter,
												},
											}
										: {}),
								})),
							}
						: {}),
					examples: [...sense.examples],
				})),
				...(entry.allomorphs && entry.allomorphs.length > 0
					? {
							allomorphs: entry.allomorphs.map(
								normalizeMorphemeCanonicalForm,
							),
						}
					: {}),
				...(entry.parts && entry.parts.length > 0
					? {
							parts: entry.parts.map((part) => ({
								kind: part.kind,
								canonicalForm: normalizeMorphemeCanonicalForm(
									part.canonicalForm,
								),
							})),
						}
					: {}),
				examples: [...entry.examples],
				...(entry.seeGuideId ? { seeGuideId: entry.seeGuideId } : {}),
			};
		})
		.sort((a, b) => a.morphemeKey.localeCompare(b.morphemeKey));
	const guideMorphemeBands = buildGuideMorphemeBands(guides, morphemes);
	const payload = {
		closedRoutes,
		readings,
		morphemes,
		fusions,
		shorthands,
		components,
		alternatives,
		guides,
		guideTriggers,
		guideMorphemeBands,
	};
	const contentHash = createHash("sha256")
		.update(canonicalJson(payload))
		.digest("hex");

	cachedSnapshot = { contentHash, ...payload };
	return cachedSnapshot;
}
