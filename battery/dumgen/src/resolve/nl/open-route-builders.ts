/**
 * Dutch open-route Attestation builders for `open-route.ts`: classifies
 * article/verb member roles and builds strict Dumling `nl` Attestation
 * payloads in Dutch base order (nl/ADR-0001..0010).
 */
import {
	isDutchFreeGenderNoun,
	isDutchPluralOnlyNoun,
} from "dumcorpus/inventories";
import { foldCase } from "dumling";
import { type Answer, choiceOf } from "../../segment/ask.js";
import { dutchWordOf } from "../../segment/nl/normalize.js";
import type { DutchRoute } from "../../segment/nl/routes.js";
import type { Segment, Unit } from "../../segment/segmented-sentence.js";
import { dutchMemberFor } from "./closed-class.js";

const articleWords = new Set(["de", "het", "'t", "een", "'n"]);
export const diminutivePattern = /(?:etje|tje|pje|kje|je)s?$/iu;
const responseInterjections = new Set(["ja", "nee", "jawel", "neen"]);

function normalizedArticleWord(seg: Segment | undefined): string | null {
	if (!seg) return null;
	const w = dutchWordOf(seg);
	if (w === "'t") return "het";
	if (w === "'n") return "een";
	return articleWords.has(w) ? w : null;
}

export type NounRoles = {
	readonly articleMemberIndex: number | null;
	readonly headSegmentIndex: number;
};

export function splitNounMembers(
	segments: readonly Segment[],
	unit: Unit,
): NounRoles {
	const firstIdx = unit.segments[0] ?? 0;
	const firstSeg = segments[firstIdx];
	if (
		unit.segments.length >= 2 &&
		firstSeg &&
		articleWords.has(dutchWordOf(firstSeg))
	) {
		return {
			articleMemberIndex: 0,
			headSegmentIndex:
				unit.segments[unit.segments.length - 1] ?? firstIdx,
		};
	}
	return {
		articleMemberIndex: null,
		headSegmentIndex: unit.segments[unit.segments.length - 1] ?? firstIdx,
	};
}

function resolveNounGender(
	canonicalForm: string,
	headText: string,
	artWord: string | null,
	number: "Sing" | "Plur",
	answers: Readonly<Record<string, Answer>>,
): "Com" | "Neut" | { readonly mixed: readonly ["Com", "Neut"] } | null {
	if (isDutchPluralOnlyNoun(canonicalForm)) return null;
	if (isDutchFreeGenderNoun(canonicalForm)) return { mixed: ["Com", "Neut"] };
	if (artWord === "het" && number === "Sing") return "Neut";
	if (artWord === "de" && number === "Sing") return "Com";
	if (diminutivePattern.test(foldCase(canonicalForm, "nl"))) return "Neut";
	if (!("gender" in answers)) return "Com";
	const genderAns = choiceOf(answers, "gender");
	if (genderAns.choice === "Neut") return "Neut";
	if (genderAns.choice !== "PluralOnly") return "Com";
	if (foldCase(canonicalForm, "nl") === foldCase(headText, "nl")) return null;
	const probs = genderAns.probabilities;
	return (probs.Neut ?? 0) > (probs.Com ?? 0) ? "Neut" : "Com";
}

export function buildNounAttestation(
	canonicalForm: string,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): Record<string, unknown> {
	const roles = splitNounMembers(segments, unit);
	const headSeg = segments[roles.headSegmentIndex];
	const headText = headSeg?.text ?? canonicalForm;
	const artSeg =
		roles.articleMemberIndex !== null
			? segments[unit.segments[roles.articleMemberIndex] ?? 0]
			: undefined;
	const artWord = normalizedArticleWord(artSeg);
	const numberAns =
		"number" in answers ? choiceOf(answers, "number").choice : "Sing";
	const number = numberAns === "Plur" ? "Plur" : "Sing";
	const gender = resolveNounGender(
		canonicalForm,
		headText,
		artWord,
		number,
		answers,
	);

	return {
		unitKind: "Attestation",
		members: unit.segments.map((i) => dutchMemberFor(segments, i)),
		realizationCoverage: "Full",
		articleEvidence:
			roles.articleMemberIndex === null
				? null
				: { kind: "Owned", member: roles.articleMemberIndex },
		valencyEvidence: [],
		surface: {
			unitKind: "Surface",
			language: "nl",
			lemma: {
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: foldCase(canonicalForm, "nl"),
				coreFeatures: { gender },
			},
			normalizedSurface: foldCase(headText, "nl"),
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: { number },
		},
	};
}

export function buildAdjAttestation(
	canonicalForm: string,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): Record<string, unknown> {
	const degreeRaw = choiceOf(answers, "degree").choice;
	const degree =
		degreeRaw === "Cmp" || degreeRaw === "Sup" ? degreeRaw : "Pos";
	const attr = choiceOf(answers, "attributive").choice;
	const attrMap: Readonly<
		Record<
			string,
			{
				readonly definite: "Def" | "Ind" | null;
				readonly gender: "Com" | "Neut" | null;
				readonly number: "Sing" | "Plur" | null;
				readonly case: "Par" | null;
			}
		>
	> = {
		AttrDefNeutSing: {
			definite: "Def",
			gender: "Neut",
			number: "Sing",
			case: null,
		},
		AttrIndNeutSing: {
			definite: "Ind",
			gender: "Neut",
			number: "Sing",
			case: null,
		},
		AttrDefComSing: {
			definite: "Def",
			gender: "Com",
			number: "Sing",
			case: null,
		},
		AttrIndComSing: {
			definite: "Ind",
			gender: "Com",
			number: "Sing",
			case: null,
		},
		AttrDefPlur: {
			definite: "Def",
			gender: null,
			number: "Plur",
			case: null,
		},
		AttrIndPlur: {
			definite: "Ind",
			gender: null,
			number: "Plur",
			case: null,
		},
		Predicative: {
			definite: null,
			gender: null,
			number: null,
			case: null,
		},
		Partitive: {
			definite: null,
			gender: null,
			number: null,
			case: "Par",
		},
	};
	const coords = attrMap[attr] ?? {
		definite: null,
		gender: null,
		number: null,
		case: null,
	};
	const surfaceText = unit.segments
		.map((i) => foldCase(segments[i]?.text ?? "", "nl"))
		.join(" ");

	return {
		unitKind: "Attestation",
		members: unit.segments.map((i) => dutchMemberFor(segments, i)),
		realizationCoverage: "Full",
		articleEvidence: null,
		valencyEvidence: [],
		surface: {
			unitKind: "Surface",
			language: "nl",
			lemma: {
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "ADJ",
				canonicalForm: foldCase(canonicalForm, "nl"),
				coreFeatures: { comparable: "Yes" },
			},
			normalizedSurface: surfaceText,
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: { degree, ...coords },
		},
	};
}

type GenericRouteMeta = {
	readonly coreFeatures: Record<string, unknown>;
	readonly inflectionalFeatures?: Record<string, unknown> | null;
	readonly extraAttestation: Record<string, unknown>;
};

const staticRouteMeta: Readonly<Record<string, GenericRouteMeta>> = {
	"Locution/NOUN": {
		coreFeatures: { gender: null },
		extraAttestation: { articleEvidence: null, valencyEvidence: [] },
		inflectionalFeatures: null,
	},
	"Locution/ADJ": {
		coreFeatures: { comparable: null },
		extraAttestation: { valencyEvidence: [] },
		inflectionalFeatures: null,
	},
	"Locution/ADV": {
		coreFeatures: { comparable: null },
		extraAttestation: {},
		inflectionalFeatures: null,
	},
	"Locution/DET": {
		coreFeatures: {},
		extraAttestation: {},
		inflectionalFeatures: null,
	},
	"Locution/PRON": {
		coreFeatures: {},
		extraAttestation: {},
		inflectionalFeatures: null,
	},
	"Lexeme/NUM": {
		coreFeatures: {},
		extraAttestation: { articleEvidence: null },
	},
};

function propnRouteMeta(
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): GenericRouteMeta {
	const roles = splitNounMembers(segments, unit);
	const num =
		"number" in answers && choiceOf(answers, "number").choice === "Plur"
			? "Plur"
			: "Sing";
	const artSeg =
		roles.articleMemberIndex !== null
			? segments[unit.segments[roles.articleMemberIndex] ?? 0]
			: undefined;
	const artWord = normalizedArticleWord(artSeg);
	const coreGender =
		num === "Sing" && artWord === "de"
			? "Com"
			: num === "Sing" && artWord === "het"
				? "Neut"
				: null;
	return {
		coreFeatures: {
			article: roles.articleMemberIndex !== null ? "Definite" : null,
			gender: coreGender,
		},
		inflectionalFeatures: { gender: null, number: num },
		extraAttestation: {
			articleEvidence:
				roles.articleMemberIndex === null
					? null
					: { kind: "Owned", member: roles.articleMemberIndex },
		},
	};
}

function genericRouteMeta(
	route: DutchRoute,
	canonicalForm: string,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): GenericRouteMeta {
	const key = `${route.family}/${route.kind}`;
	const preset = staticRouteMeta[key];
	if (preset) return preset;
	if (route.family === "Foreign") {
		const src =
			"sourceLang" in answers
				? choiceOf(answers, "sourceLang").choice
				: "en";
		return { coreFeatures: { sourceLang: src }, extraAttestation: {} };
	}
	if (key === "Lexeme/INTJ") {
		return {
			coreFeatures: {
				partType: responseInterjections.has(
					foldCase(canonicalForm, "nl"),
				)
					? "Res"
					: null,
			},
			extraAttestation: {},
		};
	}
	if (key === "Lexeme/ADV") {
		const comp =
			"comparable" in answers &&
			choiceOf(answers, "comparable").choice === "Comparable";
		return {
			coreFeatures: { comparable: comp ? "Yes" : null },
			inflectionalFeatures: comp ? { degree: "Pos" } : null,
			extraAttestation: {},
		};
	}
	if (key === "Lexeme/PROPN") return propnRouteMeta(segments, unit, answers);
	return { coreFeatures: {}, extraAttestation: {} };
}

function buildGenericSurfaceText(
	route: DutchRoute,
	canonicalForm: string,
	segments: readonly Segment[],
	unit: Unit,
): string {
	if (route.family === "Foreign") return canonicalForm;
	if (route.family === "Saying") {
		return unit.segments
			.map((i) => segments[i]?.text ?? "")
			.join(" ")
			.trim();
	}
	if (route.family === "Lexeme" && route.kind === "PROPN") {
		const roles = splitNounMembers(segments, unit);
		return unit.segments
			.filter((_, idx) => idx !== roles.articleMemberIndex)
			.map((i) => segments[i]?.text ?? "")
			.join(" ");
	}
	return unit.segments
		.map((i) => foldCase(segments[i]?.text ?? "", "nl"))
		.join(" ");
}

export function buildGenericAttestation(
	route: DutchRoute,
	canonicalForm: string,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): Record<string, unknown> {
	const members = unit.segments.map((i) => dutchMemberFor(segments, i));
	const { coreFeatures, inflectionalFeatures, extraAttestation } =
		genericRouteMeta(route, canonicalForm, segments, unit, answers);
	const normalizedCanonical =
		route.kind === "PROPN" ||
		route.family === "Foreign" ||
		route.family === "Saying"
			? canonicalForm
			: foldCase(canonicalForm, "nl");

	const lemma: Record<string, unknown> = {
		unitKind: "Lemma",
		language: "nl",
		family: route.family,
		kind: route.kind,
		canonicalForm: normalizedCanonical,
		coreFeatures,
	};

	const surface: Record<string, unknown> = {
		unitKind: "Surface",
		language: "nl",
		lemma,
		normalizedSurface: buildGenericSurfaceText(
			route,
			normalizedCanonical,
			segments,
			unit,
		),
		spelling: { kind: "Canonical" },
		surfaceFeatures: null,
		...(inflectionalFeatures !== undefined ? { inflectionalFeatures } : {}),
	};

	return {
		unitKind: "Attestation",
		members,
		realizationCoverage: "Full",
		...extraAttestation,
		surface,
	};
}
