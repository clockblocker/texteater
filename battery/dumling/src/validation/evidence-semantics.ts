import type { Language } from "../types.js";
import { languageNormalizations } from "./languages/normalizations.js";

type ValencySlot = {
	member: number | null;
	complement:
		| {
				kind: "Case" | "Subject" | "DirectObject" | "IndirectObject";
		  }
		| { kind: "Reflexive"; preposition?: { canonicalForm: string } }
		| { kind: "Preposition"; preposition: { canonicalForm: string } };
};

function exactPrepositionMatch(word: string, preposition: string): boolean {
	return word === preposition;
}

type MarkerMember = {
	readonly attested: string;
	readonly orthography: string;
	readonly fusion?: {
		readonly components: readonly { readonly surface: string }[];
	};
	readonly component?: number;
};

/**
 * Each slot names a distinct owned member, or none. A Preposition slot's
 * member spells its preposition, compared through the language's normalization
 * hook and optional matcher, unless it is a Typo. For a `Fused` member (e.g.
 * German `am` → `an`, Hebrew `עליו` → `על`), the underlying Fusion component's
 * `surface` is compared rather than its raw orthographic span (#1397).
 */
export function namesMarkerMembers(
	evidence: readonly ValencySlot[],
	members: readonly MarkerMember[],
	language: Language,
	matchesPreposition: (
		word: string,
		preposition: string,
	) => boolean = exactPrepositionMatch,
): boolean {
	const named = evidence.flatMap((slot) =>
		slot.member === null ? [] : [slot.member],
	);
	if (new Set(named).size !== named.length) return false;
	const normalization = languageNormalizations[language];
	return evidence.every(({ member: index, complement }) => {
		if (index === null || complement.kind !== "Preposition") return true;
		const member = members[index];
		if (member === undefined) return false;
		if (member.orthography === "Typo") return true;
		const spelled =
			member.orthography === "Fused"
				? member.fusion?.components[member.component ?? -1]?.surface
				: member.attested;
		return (
			spelled !== undefined &&
			matchesPreposition(
				normalization.canonicalFormKey(spelled),
				normalization.canonicalFormKey(
					complement.preposition.canonicalForm,
				),
			)
		);
	});
}

type CaselessValencyInput = {
	surface: { language: Language };
	valencyEvidence?: readonly ValencySlot[];
	members: readonly MarkerMember[];
};

/**
 * Shared caseless valency check, parameterized by `matchesPreposition` so a
 * language with pronominal adverbs (such as Dutch `erop`/`daarop`/`waarop`)
 * can supply its own preposition matcher while keeping the 1-arg
 * `isCaselessValencyAttestation` operation safe for Zod `.refine(...)`.
 */
export function checkCaselessValencyAttestation(
	value: CaselessValencyInput,
	matchesPreposition: (
		word: string,
		preposition: string,
	) => boolean = exactPrepositionMatch,
): boolean {
	const evidence = value.valencyEvidence ?? [];
	const reflexives = evidence.filter(
		({ complement }) => complement.kind === "Reflexive",
	);
	return (
		reflexives.length <= 1 &&
		reflexives.every(
			({ member }) =>
				member !== null && value.members[member] !== undefined,
		) &&
		namesMarkerMembers(
			evidence,
			value.members,
			value.surface.language,
			matchesPreposition,
		) &&
		evidence.every(
			({ member, complement }) =>
				member === null ||
				complement.kind === "Preposition" ||
				complement.kind === "Reflexive",
		)
	);
}

/**
 * A caseless governor Attestation (such as Hebrew, English or Dutch VERB, ADJ,
 * NOUN) may name the valency slots it realizes, with no case (ADR 0034): `on`
 * of `depend on`, spelled in any case, or `על` of `סמך על`, or a lexical
 * reflexive member (`oneself`, `zich`; ADR 0052). A Fused member spells its
 * Fusion component, so `ב` of `בבית` in `בחר בבית` counts. A Subject,
 * DirectObject or IndirectObject slot has no marker member. The language comes
 * from the Attestation's Surface.
 */
export function isCaselessValencyAttestation(
	value: CaselessValencyInput,
): boolean {
	return checkCaselessValencyAttestation(value);
}
export function caselessValencyAttestationError(): string {
	return "Valency evidence must name distinct owned members spelling its preposition or reflexive; a Subject, DirectObject or IndirectObject slot names no member";
}
