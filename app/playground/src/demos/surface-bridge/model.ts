import type { NoteTitleTone } from "lego";

export type EncounterStage = "first" | "fifth" | "mastered" | "lapse" | "leech";

export type DeckApproach = "compare" | "adaptive" | "deterministic";

export type CardKind = "attestation" | "surface" | "lemma" | "reading";

export type AxisTab = "forms" | "family" | "pattern" | "clause" | "spelling";

type MorphDiffKind =
	| "affix"
	| "ablaut"
	| "circumfix"
	| "suppletive"
	| "zero-mark"
	| "derivation";

export type MorphPiece = {
	readonly id: string;
	readonly text: string;
	readonly role: "stem" | "vowel" | "affix" | "prefix" | "zero" | "context";
	readonly tag?: string;
};

export type LatheStop = {
	readonly id: "page" | "morphemes" | "lemma";
	readonly label: string;
	readonly pieces: readonly MorphPiece[];
	readonly caption: string;
};

type SpotlightCell = {
	readonly row: string;
	readonly col: string;
	readonly article?: string;
	readonly form: string;
	readonly active?: boolean;
	readonly met?: boolean;
};

export type SiblingForm = {
	readonly id: string;
	readonly unitId?: string;
	readonly form: string;
	readonly role: string;
	readonly metByDefault: boolean;
	readonly paragraphLabel?: string;
	readonly quote?: string;
	readonly ruleNote: string;
};

type LicenceGroup = {
	readonly id: string;
	readonly emoji: string;
	readonly gloss: string;
	readonly singular: string;
	readonly plural: string;
	readonly pattern: string;
	readonly active: boolean;
};

type RuleFormula = {
	readonly chip: string;
	readonly headline: string;
	readonly explanation: string;
	readonly sightings: readonly string[];
};

type EncounterNotes = {
	readonly firstContrast?: {
		readonly label: string;
		readonly pairs: readonly {
			readonly form: string;
			readonly gloss: string;
			readonly current?: boolean;
		}[];
	};
	readonly fifthTransfer: readonly string[];
	readonly masteredOneLiner: string;
	readonly lapseOrigin: {
		readonly when: string;
		readonly source: string;
		readonly quote: string;
	};
	readonly leechContrast: {
		readonly title: string;
		readonly items: readonly {
			readonly form: string;
			readonly gloss: string;
			readonly current?: boolean;
		}[];
	};
};

type AttestationSpec = {
	readonly title: string;
	readonly caption: string;
	readonly nextTitle: string;
	readonly rawTokens: readonly string[];
	readonly surfaceTokens: readonly string[];
	readonly trigger?: {
		readonly governor: string;
		readonly relation: string;
		readonly target: string;
	};
	readonly fusion?: {
		readonly fused: string;
		readonly parts: readonly [string, string];
		readonly note: string;
	};
	readonly contrast?: readonly {
		readonly phrase: string;
		readonly gloss: string;
		readonly current?: boolean;
	}[];
};

type CoverFacets = {
	readonly family: readonly {
		readonly word: string;
		readonly gloss: string;
		readonly relation: string;
	}[];
	readonly patternCohort: readonly {
		readonly form: string;
		readonly lemma: string;
		readonly note: string;
	}[];
	readonly clauseFrame: {
		readonly pattern: string;
		readonly trigger: string;
		readonly note: string;
	};
	readonly spelling?: readonly {
		readonly form: string;
		readonly reading: string;
		readonly note: string;
	}[];
};

export type BridgeEntry = {
	readonly unitId: string;
	readonly lemmaKey: string;
	readonly label: string;
	readonly archetype:
		| "regular-inflection"
		| "suppletive"
		| "discontinuous-split"
		| "fusion-zero-mark"
		| "circumfix"
		| "doublet"
		| "bare-grundform"
		| "derivation";
	/** True only for predictable mechanical rules eligible for Adaptive collar compression at 20th+. */
	readonly compressibleRegularRule: boolean;
	readonly collarLabel?: string;
	readonly genderTone?: NoteTitleTone;
	readonly readingCount: number;
	readonly reading: {
		readonly emoji: string;
		readonly title: string;
		readonly article?: string;
		readonly ipa: string;
		readonly gloss: string;
		readonly definition: string;
		readonly quote: string;
		readonly quoteMarks: readonly string[];
		readonly tags: readonly string[];
	};
	readonly attestation?: AttestationSpec;
	readonly surface?: {
		readonly title: string;
		readonly caption: string;
		readonly nextTitle: string;
		readonly diffKind: MorphDiffKind;
		readonly morphSummary: string;
		readonly lathe: readonly [LatheStop, LatheStop, LatheStop];
		readonly rule: RuleFormula;
		readonly spotlight?: {
			readonly cols: readonly string[];
			readonly rows: readonly string[];
			readonly cells: readonly SpotlightCell[];
		};
		readonly encounter: EncounterNotes;
	};
	readonly lemma: {
		readonly title: string;
		readonly caption: string;
		readonly principalParts: readonly string[];
		readonly siblings: readonly SiblingForm[];
		readonly licenceGroups?: readonly LicenceGroup[];
		readonly derivation?: {
			readonly pieces: readonly MorphPiece[];
			readonly literal: string;
			readonly note: string;
		};
	};
	readonly cover: CoverFacets;
};

export type DealtDeck = {
	/** Cards in ADR 0011 back-to-front deal order; Reading is always last. */
	readonly cards: readonly CardKind[];
	/** Present only when Adaptive Deck compresses a mastered regular Surface into a collar. */
	readonly compressedCollar: {
		readonly kind: "surface";
		readonly label: string;
		readonly ruleChip: string;
	} | null;
};
