import { z } from "zod";
import {
	dutchClosedClassSurfaceError,
	dutchProperNounSurfaceError,
	dutchValencyAttestationError,
	dutchVerbalAttestationError,
	dutchVerbalSurfaceError,
	isDutchClosedClassSurface,
	isDutchProperNounSurface,
	isDutchValencyAttestation,
	isDutchVerbalAttestation,
	isDutchVerbalSurface,
} from "../../../validation/languages/nl/semantics.js";
import { routePolicy } from "../../route-policy.js";
import {
	indexSchema,
	memberSchema,
	plainLemmaSchema,
} from "../../unit-parts.js";
import { NlAdpositionFeatureBagsSchema } from "./lexeme/adposition.js";

const dutchPrepositionSchema = plainLemmaSchema(
	{ language: "nl", family: "Lexeme", kind: "ADP" },
	NlAdpositionFeatureBagsSchema.shape.core,
);

/**
 * Caseless Dutch valency complements an occurrence can realize (nl/ADR-0009):
 * positional arguments, a governed preposition's ADP Lemma, or (on verbal
 * routes) a caseless lexical reflexive (optionally following a fixed phrase's
 * preposition, e.g. `buiten zichzelf zijn`, `het in zich hebben`).
 */
const dutchComplementSchema = z.union([
	z.strictObject({ kind: z.literal("Subject") }),
	z.strictObject({ kind: z.literal("DirectObject") }),
	z.strictObject({ kind: z.literal("IndirectObject") }),
	z.strictObject({
		kind: z.literal("Preposition"),
		preposition: dutchPrepositionSchema,
	}),
	z.strictObject({
		kind: z.literal("Reflexive"),
		preposition: dutchPrepositionSchema.optional(),
	}),
]);

const dutchValencyEvidenceSchema = z.array(
	z.strictObject({
		member: indexSchema.nullable(),
		complement: dutchComplementSchema,
	}),
);

/**
 * Dutch's route conditions (nl/ADR-0001..0010). Heads that can open a phrase
 * and NOUN Locutions own their article (`de`/`het`/`een`); verbal Attestations
 * carry subject-expletive `het` evidence and caseless valency evidence
 * (including at most one owned `Reflexive`); adnominal governors carry
 * caseless valency evidence without `Reflexive`; `nl/Lexeme/PRON` opts in to
 * ADR 0046 Syncretisms.
 */
export const nlRoutePolicy = routePolicy("nl", {
	conditions: {
		syncretism: ["nl/Lexeme/PRON"],
		foreign: ["nl/Foreign/Foreign"],
		dutchProperNoun: ["nl/Lexeme/PROPN"],
		lexemeArticleOwner: [
			"nl/Lexeme/NOUN",
			"nl/Lexeme/PROPN",
			"nl/Lexeme/ADJ",
			"nl/Lexeme/NUM",
			"nl/Lexeme/PRON",
		],
		locutionArticleOwner: ["nl/Locution/NOUN"],
		dutchVerbal: ["nl/Lexeme/VERB", "nl/Lexeme/AUX", "nl/Locution/VERB"],
		dutchAdnominalGovernor: [
			"nl/Lexeme/ADJ",
			"nl/Lexeme/NOUN",
			"nl/Locution/ADJ",
			"nl/Locution/NOUN",
		],
		comparability: [
			"nl/Lexeme/ADV",
			"nl/Lexeme/ADJ",
			"nl/Locution/ADV",
			"nl/Locution/ADJ",
		],
		dutchClosedClass: [
			"nl/Lexeme/PRON",
			"nl/Lexeme/DET",
			"nl/Locution/PRON",
			"nl/Locution/DET",
		],
	},
	surfaceChecks: [
		[
			"dutchClosedClass",
			isDutchClosedClassSurface,
			dutchClosedClassSurfaceError,
		],
		[
			"dutchProperNoun",
			isDutchProperNounSurface,
			dutchProperNounSurfaceError,
		],
		["dutchVerbal", isDutchVerbalSurface, dutchVerbalSurfaceError],
	],
	attestationChecks: [
		[
			"dutchAdnominalGovernor",
			isDutchValencyAttestation,
			dutchValencyAttestationError,
		],
		["dutchVerbal", isDutchVerbalAttestation, dutchVerbalAttestationError],
	],
	attestationEvidence: {
		expletiveEvidence: { dutchVerbal: memberSchema.nullable() },
		valencyEvidence: {
			dutchVerbal: dutchValencyEvidenceSchema,
			dutchAdnominalGovernor: dutchValencyEvidenceSchema,
		},
	},
});
