import { checkCaselessValencyAttestation } from "../../evidence-semantics.js";
import type { ValidationOperationEntry } from "../types.js";

const personalPronounGenders = new Set(["Fem", "Masc", "Neut"]);
const agreementGenders = new Set(["Com", "Neut"]);

/**
 * Dutch personal pronouns distinguish 3sg Masc/Fem/Neut (`hij`/`zij`/`het`);
 * demonstrative and relative pillars distinguish Com/Neut (`deze`/`dit`,
 * `die`/`dat`). Plural cells carry no marked gender (nl/ADR-0005).
 */
export function isDutchPronounCore(core: Record<string, unknown>): boolean {
	const gender = core.gender ?? null;
	if (gender === null) return true;
	if (typeof gender !== "string" || core.number === "Plur") return false;
	if (core.pronType === "Prs") {
		return (
			core.person === "3" &&
			core.number === "Sing" &&
			personalPronounGenders.has(gender)
		);
	}
	return agreementGenders.has(gender);
}
export function dutchPronounCoreError(): string {
	return "Dutch pronoun gender must agree with its subtype, person and number";
}

/** Plural agreement has no marked gender; a cell never guesses one. */
export function isDutchDeterminerCore(core: Record<string, unknown>): boolean {
	return core.gender === null || core.number !== "Plur";
}
export function dutchDeterminerCoreError(): string {
	return "Dutch determiner plural agreement has no marked gender";
}

/**
 * Dutch PART is closed and typed (nl/ADR-0008): every Lemma names exactly one
 * type — `polarity: Neg` for `niet`, `partType: Inf` for infinitival `te`, or
 * `partType: Mod` for a modal/discourse particle.
 */
export function isDutchParticleCore(core: Record<string, unknown>): boolean {
	return (
		((core.partType ?? null) === null) !==
		((core.polarity ?? null) === null)
	);
}
export function dutchParticleCoreError(): string {
	return "A Dutch PART names exactly one type: polarity Neg, partType Inf or partType Mod";
}

const cellCoordinates = ["case", "number", "gender"] as const;

/**
 * A pillar Lemma marks its Paradigm Cell in Core; a stem Lemma marks it on
 * each Surface. A coordinate is never marked in both, plural agreement marks
 * no gender on either, and only possessives mark possessor features.
 */
export function isDutchClosedClassSurface(value: {
	lemma: { coreFeatures: Record<string, unknown> };
	inflectionalFeatures: Record<string, unknown> | null;
}): boolean {
	const core = value.lemma.coreFeatures;
	const bag = value.inflectionalFeatures;
	if (!bag) return true;
	if (
		cellCoordinates.some(
			(coordinate) =>
				(core[coordinate] ?? null) !== null &&
				(bag[coordinate] ?? null) !== null,
		)
	)
		return false;
	if (
		core.poss !== "Yes" &&
		((bag["gender[psor]"] ?? null) !== null ||
			(bag["number[psor]"] ?? null) !== null)
	)
		return false;
	return !(
		(core.number === "Plur" || bag.number === "Plur") &&
		(bag.gender ?? null) !== null
	);
}
export function dutchClosedClassSurfaceError(): string {
	return "Dutch PRON and DET mark case, number and gender in Core or on the Surface, never both; plural agreement has no marked gender; only a possessive marks possessor features";
}

/**
 * A Dutch proper noun Surface marks gender only where its Lemma has none and
 * only in the singular (nl/ADR-0008).
 */
export function isDutchProperNounSurface(value: {
	inflectionalFeatures: {
		gender: string | null;
		number: string | null;
	} | null;
	lemma: { coreFeatures: { gender: string | null } };
}): boolean {
	const bag = value.inflectionalFeatures;
	if (!bag || bag.gender === null) return true;
	return value.lemma.coreFeatures.gender === null && bag.number === "Sing";
}
export function dutchProperNounSurfaceError(): string {
	return "A proper noun Surface marks gender only in the singular and only when its Lemma has none";
}

/**
 * Subject-expletive `het` (*het regent*, *'t gaat goed*) requires normalized
 * `het` and compatible 3sg non-imperative finite agreement (nl/ADR-0001).
 */
export function isDutchVerbalSurface(value: {
	normalizedSurface: string;
	inflectionalFeatures: {
		expletive: string | null;
		verbForm: string;
		person: string | null;
		number: string | null;
		mood: string | null;
	} | null;
}): boolean {
	const bag = value.inflectionalFeatures;
	if (!bag?.expletive) return true;
	return (
		value.normalizedSurface.split(" ").includes("het") &&
		(bag.verbForm !== "Fin" ||
			(bag.person === "3" && bag.number === "Sing" && bag.mood !== "Imp"))
	);
}
export function dutchVerbalSurfaceError(): string {
	return "Subject-expletive Surface requires normalized het and compatible verbal agreement";
}

type ExpletiveEvidence = { attested: string; orthography: string };

type DutchValencySlot = {
	member: number | null;
	complement:
		| { kind: "Subject" | "DirectObject" | "IndirectObject" }
		| { kind: "Preposition"; preposition: { canonicalForm: string } }
		| { kind: "Reflexive"; preposition?: { canonicalForm: string } };
};

/**
 * Whether `word`, folded, spells the Dutch preposition `preposition` or a
 * Dutch pronominal adverb holding it (`er-`, `daar-`, `hier-`, `waar-` +
 * preposition, with `mee` for `met` and `toe` for `tot`; nl/ADR-0009).
 */
export function spellsDutchPreposition(
	word: string,
	preposition: string,
): boolean {
	const adverbForm =
		preposition === "met"
			? "mee"
			: preposition === "tot"
				? "toe"
				: preposition;
	if (word === preposition || word === adverbForm) return true;
	return ["er", "daar", "hier", "waar"].some(
		(prefix) => word === `${prefix}${adverbForm}`,
	);
}

/**
 * A Dutch adnominal governor (ADJ or NOUN, Lexeme or Locution) names caseless
 * valency slots with owned marker members and no Reflexive (nl/ADR-0009).
 */
export function isDutchValencyAttestation(value: {
	surface: { language: "nl" };
	valencyEvidence: readonly DutchValencySlot[];
	members: readonly { attested: string; orthography: string }[];
}): boolean {
	if (
		value.valencyEvidence.some(
			({ complement }) => complement.kind === "Reflexive",
		)
	)
		return false;
	return checkCaselessValencyAttestation(value, spellsDutchPreposition);
}
export function dutchValencyAttestationError(): string {
	return "Valency evidence must name distinct owned members spelling its preposition and no Reflexive; a Subject, DirectObject or IndirectObject slot names no member";
}

/**
 * A Dutch verbal Attestation names caseless valency slots (including at most
 * one owned Reflexive) and expletive evidence exactly when its Surface has a
 * subject expletive (nl/ADR-0001, nl/ADR-0009).
 */
export function isDutchVerbalAttestation(value: {
	surface: {
		language: "nl";
		inflectionalFeatures: {
			expletive: string | null;
			verbForm: string;
			person: string | null;
			number: string | null;
		} | null;
	};
	expletiveEvidence: ExpletiveEvidence | null;
	valencyEvidence: readonly DutchValencySlot[];
	members: readonly { attested: string; orthography: string }[];
	realizationCoverage: string;
}): boolean {
	if (!checkCaselessValencyAttestation(value, spellsDutchPreposition))
		return false;
	const bag = value.surface.inflectionalFeatures;
	if (!bag?.expletive) return value.expletiveEvidence === null;
	const evidence = value.expletiveEvidence;
	if (!evidence || value.realizationCoverage !== "Full") return false;
	if (bag.verbForm === "Fin" && (bag.person !== "3" || bag.number !== "Sing"))
		return false;
	return value.members.some(
		(member) =>
			member.attested === evidence.attested &&
			member.orthography === evidence.orthography,
	);
}
export function dutchVerbalAttestationError(): string {
	return "Subject expletive requires third-person singular agreement and owned expletive evidence in the complete verbal realization; valency evidence must name distinct owned members spelling its preposition and at most one owned Reflexive";
}

/** Dutch-specific validation operations, registered in `operationTable`. */
export const nlValidationOperations = [
	{
		construct: "custom",
		implementation: isDutchVerbalSurface,
		error: dutchVerbalSurfaceError,
		name: "dumling.nl-verbal.surface",
		version: 1,
	},
	{
		construct: "custom",
		implementation: isDutchVerbalAttestation,
		error: dutchVerbalAttestationError,
		name: "dumling.nl-verbal.attestation",
		version: 1,
	},
	{
		construct: "custom",
		implementation: isDutchValencyAttestation,
		error: dutchValencyAttestationError,
		name: "dumling.nl-valency.attestation",
		version: 1,
	},
	{
		construct: "custom",
		implementation: isDutchProperNounSurface,
		error: dutchProperNounSurfaceError,
		name: "dumling.nl-proper-noun.surface",
		version: 1,
	},
	{
		construct: "custom",
		implementation: isDutchPronounCore,
		error: dutchPronounCoreError,
		name: "dumling.nl-pronoun.core",
		version: 1,
	},
	{
		construct: "custom",
		implementation: isDutchDeterminerCore,
		error: dutchDeterminerCoreError,
		name: "dumling.nl-determiner.core",
		version: 1,
	},
	{
		construct: "custom",
		implementation: isDutchParticleCore,
		error: dutchParticleCoreError,
		name: "dumling.nl-particle.core",
		version: 1,
	},
	{
		construct: "custom",
		implementation: isDutchClosedClassSurface,
		error: dutchClosedClassSurfaceError,
		name: "dumling.nl-closed-class.surface",
		version: 1,
	},
] as const satisfies readonly ValidationOperationEntry[];
