import { z } from "zod";
import {
	germanAdpositionAttestationError,
	germanClosedClassSurfaceError,
	germanNounSurfaceError,
	germanProperNounSurfaceError,
	germanValencyAttestationError,
	germanVerbalAttestationError,
	germanVerbalSurfaceError,
	isGermanAdpositionAttestation,
	isGermanClosedClassSurface,
	isGermanNounSurface,
	isGermanProperNounSurface,
	isGermanValencyAttestation,
	isGermanVerbalAttestation,
	isGermanVerbalSurface,
} from "../../../validation/languages/de/semantics.js";
import { routePolicy } from "../../route-policy.js";
import {
	emojiDescriptionSchema,
	indexSchema,
	memberSchema,
	plainLemmaSchema,
} from "../../unit-parts.js";
import { DeAdpositionFeatureBagsSchema } from "./lexeme/adposition.js";

const germanCaseSchema = z.enum(["Nom", "Acc", "Dat", "Gen"]);
const germanPrepositionSchema = plainLemmaSchema(
	{ language: "de", family: "Lexeme", kind: "ADP" },
	DeAdpositionFeatureBagsSchema.shape.core,
);

/**
 * The German valency complements an occurrence can realize (ADR 0034), after
 * E-VALBU: a bare case, a preposition's ADP Lemma with the case it governs
 * in this construction, or a lexical reflexive with the case its Reading
 * fixes, and with the ADP Lemma it follows inside a fixed phrase (`außer sich
 * sein`: `außer` + Dat) (ADR 0052). The field is `governedCase`, since an
 * Attestation names no Feature Pool feature (ADR 0032). Evidence takes no
 * Adverbial, Predicative or Clause: nothing produces or reads them here.
 */
const germanComplementSchema = z.union([
	z.strictObject({
		kind: z.literal("Case"),
		governedCase: germanCaseSchema,
	}),
	z.strictObject({
		kind: z.literal("Preposition"),
		preposition: germanPrepositionSchema,
		governedCase: germanCaseSchema.exclude(["Nom"]),
	}),
	z.strictObject({
		kind: z.literal("Reflexive"),
		governedCase: germanCaseSchema.extract(["Acc", "Dat"]),
		preposition: germanPrepositionSchema.optional(),
	}),
]);

/**
 * The valency slots one occurrence realizes (ADR 0034). `member` indexes the
 * owned member realizing the slot's marker, such as a governed preposition or
 * the lexical reflexive (ADR 0052), and is null when no member does.
 * `realizedCase` is the case the occurrence shows. A reflexive whose case
 * the occurrence hides (`sich`, `uns`, `euch`, after no preposition that
 * fixes it) may name no case, in neither field: the case is the Reading's,
 * stored in its frame (ADR 0052).
 */
const valencyEvidenceSchema = z.array(
	z.union([
		z.strictObject({
			member: indexSchema.nullable(),
			complement: germanComplementSchema,
			realizedCase: germanCaseSchema,
		}),
		z.strictObject({
			member: indexSchema.nullable(),
			complement: z.strictObject({
				kind: z.literal("Reflexive"),
				preposition: germanPrepositionSchema.optional(),
			}),
		}),
	]),
);

/**
 * The German auxiliary Lemmas whose authored Readings may join a verbal
 * Attestation (ADR 0026).
 */
const germanAuxiliaryCanonicalFormSchema = z.enum([
	"haben",
	"sein",
	"werden",
	"bekommen",
	"lassen",
]);

/**
 * One realized authored German AUX Reading on a verbal Attestation: its
 * Canonical Form and Emoji Description (`werden 💭`, `haben 📌`, `sein 📋`,
 * `sein ⏳`, etc.). Preserves every authored AUX use, including periphrastic
 * constructions that set no inflectional Surface feature (ADR 0058).
 */
const auxiliaryEvidenceSchema = z.array(
	z.strictObject({
		canonicalForm: germanAuxiliaryCanonicalFormSchema,
		emojiDescription: emojiDescriptionSchema,
	}),
);

/**
 * German's route conditions. Its Heads that can open a phrase, and a NOUN
 * Locution, own their article (ADR 0040). A German verbal
 * Attestation names its owned subject-expletive member as evidence (ADR
 * 0022). Every German governor (a Lexeme or Locution VERB, ADJ or NOUN, and
 * AUX) names the valency slots it realizes, such as its governed preposition
 * member (ADR 0034); only a verbal one names a lexical reflexive (ADR 0052). A German ADP Attestation, Lexeme or Locution, records the
 * case its complement took as its one bare-case slot, and no position;
 * dumcorpus checks the case against the ADP Case Table (ADR 0053). A Locution route is a
 * governor where the Lexeme route of its Kind is (ADR 0039); the Kind alone
 * never decides, since Lexeme and Locution share Kind names.
 */
export const deRoutePolicy = routePolicy("de", {
	conditions: {
		/**
		 * German PRON opts in first: only the referent tells some of its pillar
		 * cells, and some of a stem's Surfaces, apart (system ADR 0046). Other
		 * routes reject both fields.
		 */
		syncretism: ["de/Lexeme/PRON"],
		foreign: ["de/Foreign/Foreign"],
		germanNoun: ["de/Lexeme/NOUN"],
		germanProperNoun: ["de/Lexeme/PROPN"],
		lexemeArticleOwner: [
			"de/Lexeme/NOUN",
			"de/Lexeme/PROPN",
			"de/Lexeme/ADJ",
			"de/Lexeme/NUM",
			"de/Lexeme/PRON",
		],
		// A NOUN Locution heads its phrase and owns its article as a Lexeme NOUN
		// does (ADR 0040).
		locutionArticleOwner: ["de/Locution/NOUN"],
		germanVerbal: ["de/Lexeme/VERB", "de/Lexeme/AUX", "de/Locution/VERB"],
		germanAdposition: ["de/Lexeme/ADP", "de/Locution/ADP"],
		germanAdnominalGovernor: [
			"de/Lexeme/ADJ",
			"de/Lexeme/NOUN",
			"de/Locution/ADJ",
			"de/Locution/NOUN",
		],
		// Comparability decides Degree on ADV and ADJ (ADR 0042).
		comparability: [
			"de/Lexeme/ADV",
			"de/Lexeme/ADJ",
			"de/Locution/ADV",
			"de/Locution/ADJ",
		],
		germanClosedClass: [
			"de/Lexeme/PRON",
			"de/Lexeme/DET",
			"de/Locution/PRON",
			"de/Locution/DET",
		],
	},
	surfaceChecks: [
		[
			"germanClosedClass",
			isGermanClosedClassSurface,
			germanClosedClassSurfaceError,
		],
		["germanNoun", isGermanNounSurface, germanNounSurfaceError],
		[
			"germanProperNoun",
			isGermanProperNounSurface,
			germanProperNounSurfaceError,
		],
		["germanVerbal", isGermanVerbalSurface, germanVerbalSurfaceError],
	],
	attestationChecks: [
		[
			"germanAdnominalGovernor",
			isGermanValencyAttestation,
			germanValencyAttestationError,
		],
		[
			"germanVerbal",
			isGermanVerbalAttestation,
			germanVerbalAttestationError,
		],
		[
			"germanAdposition",
			isGermanAdpositionAttestation,
			germanAdpositionAttestationError,
		],
	],
	attestationEvidence: {
		expletiveEvidence: { germanVerbal: memberSchema.nullable() },
		valencyEvidence: {
			germanVerbal: valencyEvidenceSchema,
			germanAdposition: valencyEvidenceSchema,
			germanAdnominalGovernor: valencyEvidenceSchema,
		},
		auxiliaryEvidence: { germanVerbal: auxiliaryEvidenceSchema.optional() },
	},
});
