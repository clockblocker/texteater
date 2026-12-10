import type { GuideCandidateInput } from "./guide-types";

const GERMAN_TWO_WAY_PREPOSITIONS = new Set([
	"an",
	"auf",
	"hinter",
	"in",
	"neben",
	"über",
	"unter",
	"vor",
	"zwischen",
]);

const GERMAN_PREP_ARTICLE_FUSION_FORMS = new Set([
	"am",
	"ans",
	"aufs",
	"beim",
	"durchs",
	"fürs",
	"hinters",
	"im",
	"ins",
	"übers",
	"ums",
	"unters",
	"vom",
	"vors",
	"zum",
	"zur",
]);

const GERMAN_ERSATZ_VERBS = new Set([
	"dürfen",
	"können",
	"mögen",
	"müssen",
	"sollen",
	"wollen",
	"lassen",
	"hören",
	"sehen",
]);

const GERMAN_AUX_GUIDE_TAGS: Readonly<Record<string, string>> = {
	"werden:💭": "tag:de:aux:werden-wuerde",
	"haben:📌": "tag:de:aux:haben-obligation",
	"sein:📋": "tag:de:aux:sein-modalpassiv",
	"sein:⏳": "tag:de:aux:sein-verlaufsform",
};

function stripEmojiVariation(value: string): string {
	return value.replace(/\uFE0F/gu, "");
}

function hasCorrelatedClause(input: GuideCandidateInput): boolean {
	for (const pattern of input.valency ?? []) {
		if (
			pattern.some(
				(complement) =>
					complement.kind === "Clause" &&
					Boolean(complement.preposition?.canonicalForm),
			)
		) {
			return true;
		}
	}
	return (input.attestation?.valencyEvidence ?? []).some(
		(entry) =>
			entry.complement?.kind === "Clause" &&
			Boolean(entry.complement.preposition?.canonicalForm),
	);
}

/**
 * Isolate-safe German Authored Guide trigger emitter (ADR 0058, #1417).
 * Kept separate from `shared/languages/de.ts` so hot resolution modules that
 * never run guide matching stay zero-byte unaffected.
 */
function germanExtraGuideTriggers(
	input: GuideCandidateInput,
): readonly string[] {
	const tags: string[] = [];
	const { lemma, surface, attestation } = input;

	if (
		lemma?.kind === "ADP" &&
		GERMAN_TWO_WAY_PREPOSITIONS.has(
			lemma.canonicalForm.toLocaleLowerCase("de"),
		)
	) {
		tags.push("tag:de:adp:twoWay");
	}

	for (const aux of attestation?.auxiliaryEvidence ?? []) {
		const key = `${aux.canonicalForm}:${stripEmojiVariation(aux.emojiDescription)}`;
		const tag = GERMAN_AUX_GUIDE_TAGS[key];
		if (tag) tags.push(tag);
	}

	const bag = surface?.inflectionalFeatures;
	if (lemma?.kind === "VERB" && bag?.perfect === "Yes") {
		const words = (surface?.normalizedSurface ?? "")
			.trim()
			.toLocaleLowerCase("de")
			.split(/\s+/u);
		const lastWord = words.at(-1) ?? "";
		if (
			words.length >= 2 &&
			((GERMAN_ERSATZ_VERBS.has(lemma.canonicalForm) &&
				lastWord === lemma.canonicalForm) ||
				(bag.voice === "Cau" && lastWord === "lassen"))
		) {
			tags.push("tag:de:ersatzinfinitiv");
		}
	}

	const fusions = [
		...(attestation?.fusions ?? []),
		...(attestation?.members ?? []).flatMap((m) =>
			m.orthography === "Fused" && m.fusion ? [m.fusion] : [],
		),
	];
	for (const fusion of fusions) {
		const lower = fusion.spelling.toLocaleLowerCase("de");
		if (GERMAN_PREP_ARTICLE_FUSION_FORMS.has(lower)) {
			tags.push("tag:de:fusion:prep-article");
		}
		if (
			fusion.components.some(
				(c) =>
					c.surface === "du" &&
					c.span.toLocaleLowerCase("de") === "e",
			)
		) {
			tags.push("tag:de:fusion:verb-du");
		}
	}

	if (hasCorrelatedClause(input)) {
		tags.push("tag:de:valency:correlated-clause");
	}

	return tags;
}

export const EXTRA_GUIDE_TRIGGERS_BY_LANGUAGE: Readonly<
	Record<string, (input: GuideCandidateInput) => readonly string[]>
> = {
	de: germanExtraGuideTriggers,
};
