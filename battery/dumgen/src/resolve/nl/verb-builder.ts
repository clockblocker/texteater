/**
 * Dutch VERB member classification and Attestation construction for
 * `open-route.ts` (nl/ADR-0001, nl/ADR-0002, nl/ADR-0007, nl/ADR-0009):
 * classifies expletive `het`/`'t`, reflexives, auxiliaries (red & green order),
 * separable particles, and governed prepositions, then builds Dutch base-order
 * Surfaces (`opbel`, `bel op`, `wordt gelezen`, `het regent`).
 */
import {
	dutchCorePrepositions,
	dutchFiniteAuxiliaries,
	dutchInseparablePrefixes,
	dutchReflexiveForms,
	dutchSeparableParticles,
} from "dumcorpus/inventories";
import { foldCase } from "dumling";
import { type Answer, choiceOf } from "../../segment/ask.js";
import {
	dutchWordOf,
	normalizeDutchApostrophe,
} from "../../segment/nl/normalize.js";
import type { Segment, Unit } from "../../segment/segmented-sentence.js";
import { dutchMemberFor } from "./closed-class.js";

const articleWords = new Set(["de", "het", "'t", "een", "'n"]);

function isExpletiveToken(seg: Segment): boolean {
	const raw = foldCase(normalizeDutchApostrophe(seg.text), "nl");
	return raw === "het" || raw === "'t";
}

export type VerbRoles = {
	readonly expletiveMemberIndex: number | null;
	readonly reflexiveMemberIndex: number | null;
	readonly particleMemberIndex: number | null;
	readonly prepMemberIndex: number | null;
	readonly auxMemberIndices: readonly number[];
	readonly verbMemberIndices: readonly number[];
};

function classifyParticleOrPrep(
	segments: readonly Segment[],
	unit: Unit,
	mIdx: number,
	segIdx: number,
	w: string,
	hasParticle: boolean,
	hasPrep: boolean,
): "particle" | "prep" | undefined {
	if (!dutchSeparableParticles.has(w) && !dutchCorePrepositions.has(w))
		return undefined;
	const nextUnitSegIdx = unit.segments[mIdx + 1];
	const segAfterThis = segments[segIdx + 2];
	const followedByNp =
		segAfterThis !== undefined &&
		nextUnitSegIdx !== segIdx + 2 &&
		articleWords.has(dutchWordOf(segAfterThis));
	if (followedByNp && dutchCorePrepositions.has(w) && !hasPrep) return "prep";
	if (dutchSeparableParticles.has(w) && !hasParticle) return "particle";
	if (dutchCorePrepositions.has(w) && !hasPrep) return "prep";
	return undefined;
}

export function classifyVerbMembers(
	segments: readonly Segment[],
	unit: Unit,
): VerbRoles {
	let expletiveMemberIndex: number | null = null;
	let reflexiveMemberIndex: number | null = null;
	let particleMemberIndex: number | null = null;
	let prepMemberIndex: number | null = null;
	const auxMemberIndices: number[] = [];
	const verbMemberIndices: number[] = [];
	const multi = unit.segments.length > 1;

	for (const [mIdx, segIdx] of unit.segments.entries()) {
		const seg = segments[segIdx];
		if (!seg) continue;
		const w = dutchWordOf(seg);
		if (multi && expletiveMemberIndex === null && isExpletiveToken(seg)) {
			expletiveMemberIndex = mIdx;
			continue;
		}
		if (
			multi &&
			reflexiveMemberIndex === null &&
			dutchReflexiveForms.forms.has(w)
		) {
			reflexiveMemberIndex = mIdx;
			continue;
		}
		if (multi && dutchFiniteAuxiliaries.has(w)) {
			auxMemberIndices.push(mIdx);
			continue;
		}
		if (multi) {
			const role = classifyParticleOrPrep(
				segments,
				unit,
				mIdx,
				segIdx,
				w,
				particleMemberIndex !== null,
				prepMemberIndex !== null,
			);
			if (role === "particle") {
				particleMemberIndex = mIdx;
				continue;
			}
			if (role === "prep") {
				prepMemberIndex = mIdx;
				continue;
			}
		}
		verbMemberIndices.push(mIdx);
	}
	if (verbMemberIndices.length === 0 && auxMemberIndices.length > 0) {
		const promoted = auxMemberIndices.pop();
		if (promoted !== undefined) verbMemberIndices.push(promoted);
	}
	return {
		expletiveMemberIndex,
		reflexiveMemberIndex,
		particleMemberIndex,
		prepMemberIndex,
		auxMemberIndices,
		verbMemberIndices,
	};
}

/** Unambiguously finite Dutch auxiliary forms (never bare infinitive or participle). */
const strictlyFiniteDutchAux = new Set([
	"heb",
	"hebt",
	"heeft",
	"had",
	"hadden",
	"ben",
	"bent",
	"is",
	"was",
	"waren",
	"word",
	"wordt",
	"werd",
	"werden",
	"zal",
	"zult",
	"zou",
	"zouden",
	"krijg",
	"krijgt",
	"kreeg",
	"kregen",
	"laat",
	"liet",
	"lieten",
]);

function hasFiniteDutchAux(
	roles: VerbRoles,
	segments: readonly Segment[],
	unit: Unit,
): boolean {
	return roles.auxMemberIndices.some((mIdx) => {
		const seg = segments[unit.segments[mIdx] ?? 0];
		return (
			seg !== undefined && strictlyFiniteDutchAux.has(dutchWordOf(seg))
		);
	});
}

function buildSharedVerbFeatures(
	roles: VerbRoles,
	answers: Readonly<Record<string, Answer>>,
) {
	const rawPerfect =
		"perfect" in answers ? choiceOf(answers, "perfect").choice : "None";
	const rawFuture =
		"future" in answers ? choiceOf(answers, "future").choice : "None";
	const rawVoice =
		"voice" in answers ? choiceOf(answers, "voice").choice : "Active";
	return {
		expletive: roles.expletiveMemberIndex !== null ? "Subject" : null,
		perfect: rawPerfect === "Yes" ? "Yes" : null,
		future: rawFuture === "Yes" ? "Yes" : null,
		voice:
			rawVoice === "ProcessPassive" || rawVoice === "RecipientPassive"
				? "Pass"
				: rawVoice === "Causative"
					? "Cau"
					: null,
		passive:
			rawVoice === "ProcessPassive"
				? "Process"
				: rawVoice === "RecipientPassive"
					? "Recipient"
					: null,
	};
}

function buildVerbInflectional(
	roles: VerbRoles,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): Record<string, unknown> {
	const rawForm = choiceOf(answers, "verbForm").choice;
	const rawTense = choiceOf(answers, "tense").choice;
	const rawPerson = choiceOf(answers, "person").choice;
	const rawNumber = choiceOf(answers, "number").choice;
	const finiteAux = hasFiniteDutchAux(roles, segments, unit);
	const shared = buildSharedVerbFeatures(roles, answers);
	if (rawForm === "Inf" && !finiteAux) {
		return {
			verbForm: "Inf",
			mood: null,
			tense: null,
			person: null,
			number: null,
			...shared,
		};
	}
	if (
		rawForm === "Part" &&
		!finiteAux &&
		roles.auxMemberIndices.length === 0
	) {
		return {
			verbForm: "Part",
			participleForm: "Past",
			mood: null,
			tense: null,
			person: null,
			number: null,
			...shared,
		};
	}
	if (rawForm === "Imp") {
		return {
			verbForm: "Fin",
			mood: "Imp",
			tense: null,
			person: "2",
			number: rawNumber === "Plur" ? "Plur" : "Sing",
			...shared,
		};
	}
	const hasZou = roles.auxMemberIndices.some((mIdx) => {
		const seg = segments[unit.segments[mIdx] ?? 0];
		const w = seg ? dutchWordOf(seg) : "";
		return w === "zou" || w === "zouden";
	});
	return {
		verbForm: "Fin",
		mood: rawForm === "Sub" ? "Sub" : "Ind",
		tense: hasZou || rawTense === "Past" ? "Past" : "Pres",
		person:
			rawPerson === "1" || rawPerson === "2" || rawPerson === "3"
				? rawPerson
				: "3",
		number: rawNumber === "Plur" ? "Plur" : "Sing",
		...shared,
		future: hasZou ? "Yes" : shared.future,
	};
}

function buildVerbNormalizedSurface(
	roles: VerbRoles,
	segments: readonly Segment[],
	unit: Unit,
	splitSepPrefixText: string | null,
	isImperative: boolean,
	cleanLemma: string,
): string {
	const surfaceParts: string[] = [];
	if (roles.expletiveMemberIndex !== null) surfaceParts.push("het");
	for (const mIdx of roles.auxMemberIndices) {
		const text = segments[unit.segments[mIdx] ?? 0]?.text ?? "";
		if (text) surfaceParts.push(foldCase(text, "nl"));
	}
	const mainVerbWords = roles.verbMemberIndices
		.map((mIdx) =>
			foldCase(segments[unit.segments[mIdx] ?? 0]?.text ?? "", "nl"),
		)
		.filter(Boolean);
	if (splitSepPrefixText !== null && mainVerbWords.length > 0) {
		if (isImperative) {
			surfaceParts.push(...mainVerbWords, splitSepPrefixText);
			return surfaceParts.join(" ") || cleanLemma;
		}
		const first = mainVerbWords[0] ?? "";
		mainVerbWords[0] = first.startsWith(splitSepPrefixText)
			? first
			: `${splitSepPrefixText}${first}`;
	}
	surfaceParts.push(...mainVerbWords);
	return surfaceParts.join(" ") || cleanLemma;
}

function buildVerbValencyEvidence(
	roles: VerbRoles,
	segments: readonly Segment[],
	unit: Unit,
	govPrepMember: number | null,
): Record<string, unknown>[] {
	const evidence: Record<string, unknown>[] = [];
	if (roles.reflexiveMemberIndex !== null) {
		evidence.push({
			member: roles.reflexiveMemberIndex,
			complement: { kind: "Reflexive" },
		});
	}
	if (govPrepMember !== null) {
		const seg = segments[unit.segments[govPrepMember] ?? 0];
		evidence.push({
			member: govPrepMember,
			complement: {
				kind: "Preposition",
				preposition: {
					unitKind: "Lemma",
					language: "nl",
					family: "Lexeme",
					kind: "ADP",
					canonicalForm: seg ? dutchWordOf(seg) : "",
					coreFeatures: {},
				},
			},
		});
	}
	return evidence;
}

function validatedSepPrefix(
	cleanLemma: string,
	candidate: string | null | undefined,
): string | null {
	if (!candidate) return null;
	const folded = foldCase(candidate.trim(), "nl");
	if (
		folded.length === 0 ||
		!cleanLemma.startsWith(folded) ||
		cleanLemma === folded ||
		dutchInseparablePrefixes.has(folded)
	)
		return null;
	return folded;
}

export function buildVerbAttestation(
	canonicalForm: string,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
	separablePrefixFromLuna?: string | null,
): Record<string, unknown> {
	const roles = classifyVerbMembers(segments, unit);
	const cleanLemma = foldCase(canonicalForm, "nl");
	const lunaSepPrefix = validatedSepPrefix(
		cleanLemma,
		separablePrefixFromLuna,
	);
	const particleText =
		roles.particleMemberIndex !== null
			? foldCase(
					segments[unit.segments[roles.particleMemberIndex] ?? 0]
						?.text ?? "",
					"nl",
				)
			: null;
	// If the lemma's own separable prefix matches the unit's particle (e.g.
	// `stelt … voor` → `voorstellen`), it is always the separable prefix rather
	// than a governed preposition.
	const matchesLemmaPrefix =
		particleText !== null &&
		lunaSepPrefix !== null &&
		particleText === lunaSepPrefix;
	const particleRole = matchesLemmaPrefix
		? "SeparablePrefix"
		: "particleRole" in answers
			? choiceOf(answers, "particleRole").choice
			: roles.particleMemberIndex !== null
				? "SeparablePrefix"
				: "None";
	const sepPrefixMember =
		particleRole === "SeparablePrefix" ? roles.particleMemberIndex : null;
	const govPrepMember =
		particleRole === "GovernedPreposition"
			? roles.particleMemberIndex
			: roles.prepMemberIndex;
	const splitSepPrefixText = sepPrefixMember !== null ? particleText : null;
	const coreSepPrefix = splitSepPrefixText ?? lunaSepPrefix;
	const isImperative = choiceOf(answers, "verbForm").choice === "Imp";
	const expletiveEvidence =
		roles.expletiveMemberIndex !== null
			? dutchMemberFor(
					segments,
					unit.segments[roles.expletiveMemberIndex] ?? 0,
				)
			: null;

	return {
		unitKind: "Attestation",
		members: unit.segments.map((i) => dutchMemberFor(segments, i)),
		realizationCoverage: "Full",
		expletiveEvidence,
		valencyEvidence: buildVerbValencyEvidence(
			roles,
			segments,
			unit,
			govPrepMember,
		),
		surface: {
			unitKind: "Surface",
			language: "nl",
			lemma: {
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: cleanLemma,
				coreFeatures: { hasSepPrefix: coreSepPrefix },
			},
			normalizedSurface: buildVerbNormalizedSurface(
				roles,
				segments,
				unit,
				splitSepPrefixText,
				isImperative,
				cleanLemma,
			),
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: buildVerbInflectional(
				roles,
				segments,
				unit,
				answers,
			),
		},
	};
}

/** Builds a Dutch `Locution/VERB` Attestation with real verbal inflectional features. */
export function buildLocutionVerbAttestation(
	canonicalForm: string,
	segments: readonly Segment[],
	unit: Unit,
	answers: Readonly<Record<string, Answer>>,
): Record<string, unknown> {
	const roles = classifyVerbMembers(segments, unit);
	const particleRole =
		"particleRole" in answers
			? choiceOf(answers, "particleRole").choice
			: "None";
	const govPrepMember =
		particleRole === "GovernedPreposition"
			? roles.particleMemberIndex
			: roles.prepMemberIndex;
	const cleanLemma = foldCase(canonicalForm, "nl");
	const expletiveEvidence =
		roles.expletiveMemberIndex !== null
			? dutchMemberFor(
					segments,
					unit.segments[roles.expletiveMemberIndex] ?? 0,
				)
			: null;
	const normalizedSurface =
		unit.segments
			.map((i) => foldCase(segments[i]?.text ?? "", "nl"))
			.filter(Boolean)
			.join(" ") || cleanLemma;

	return {
		unitKind: "Attestation",
		members: unit.segments.map((i) => dutchMemberFor(segments, i)),
		realizationCoverage: "Full",
		expletiveEvidence,
		valencyEvidence: buildVerbValencyEvidence(
			roles,
			segments,
			unit,
			govPrepMember,
		),
		surface: {
			unitKind: "Surface",
			language: "nl",
			lemma: {
				unitKind: "Lemma",
				language: "nl",
				family: "Locution",
				kind: "VERB",
				canonicalForm: cleanLemma,
				coreFeatures: {},
			},
			normalizedSurface,
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: buildVerbInflectional(
				roles,
				segments,
				unit,
				answers,
			),
		},
	};
}
