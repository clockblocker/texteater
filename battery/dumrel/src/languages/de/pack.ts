import { foldCase } from "dumling";
import { isLatinDisplayFormCompatible } from "../../display-form-compatibility.js";
import { issue } from "../../issue.js";
import { adverbialRoleValues } from "../../vocabulary.js";
import { defineDumrelLanguagePack } from "../pack.js";
import { duplicateComplementIssue } from "../valency-helpers.js";
import { germanParadigm } from "./paradigm.js";
import { germanKnowledgePolicy } from "./selection-policy.js";
import {
	germanClauseFormValues,
	germanGovernedCaseValues,
	germanPredicativeMarkerValues,
} from "./vocabulary.js";

const germanOnceInPattern = new Set(["Preposition"] as const);

const adverbialRoles: ReadonlySet<string> = new Set(adverbialRoleValues);
const germanPredicativeMarkers: ReadonlySet<string> = new Set(
	germanPredicativeMarkerValues,
);
const germanClauseForms: ReadonlySet<string> = new Set(germanClauseFormValues);

const germanVerbComplements = [
	"Case",
	"Preposition",
	"Adverbial",
	"Predicative",
	"Clause",
	"Reflexive",
] as const;
const germanAdjectiveComplements = [
	"Case",
	"Preposition",
	"Adverbial",
	"Clause",
] as const;
const germanNounComplements = ["Preposition", "Clause"] as const;

/** Genuine German gender-splitting homograph nouns (distinct standard `der`/`die`/`das` Lemmas). */
const germanCoreHomographNouns: ReadonlySet<string> = new Set([
	"alt",
	"balg",
	"band",
	"bar",
	"bauer",
	"bord",
	"bruch",
	"bulle",
	"bund",
	"chor",
	"ekel",
	"email",
	"erbe",
	"erkenntnis",
	"finne",
	"flur",
	"fremde",
	"gehalt",
	"geisel",
	"golf",
	"gummi",
	"harz",
	"heide",
	"hut",
	"junge",
	"kiefer",
	"koppel",
	"korn",
	"korpus",
	"kristall",
	"kunde",
	"lama",
	"laster",
	"leiter",
	"mandel",
	"mangel",
	"mark",
	"marsch",
	"maß",
	"mast",
	"messer",
	"militär",
	"moment",
	"otter",
	"pack",
	"pik",
	"plastik",
	"pony",
	"prospekt",
	"puff",
	"reis",
	"schauer",
	"schild",
	"schock",
	"schrot",
	"see",
	"service",
	"single",
	"steuer",
	"stift",
	"tau",
	"teil",
	"tor",
	"verdienst",
	"wehr",
	"weihe",
	"weise",
	"wurm",
]);

/** German dual verb prefixes that split separable vs inseparable VERB Lemmas (`hasSepPrefix`). */
const germanDualVerbPrefixes: ReadonlySet<string> = new Set([
	"durch",
	"hinter",
	"über",
	"um",
	"unter",
	"voll",
	"wider",
	"wieder",
]);

export const germanLanguagePack = defineDumrelLanguagePack({
	language: "de",
	knowledgePolicy: germanKnowledgePolicy,
	paradigm: germanParadigm,
	morphology: {
		fold: (text) =>
			foldCase(text, "de").normalize("NFD").replace(/\p{M}/gu, ""),
		rootMatcher: {
			vowels: "aeiouy",
		},
		citationEndingsByKind: {
			VERB: ["en", "n"],
		},
		defaultHeadedness: "rightmost",
		ultimateRootOptIn: false,
		displayFormCompatible: (hint, stored) =>
			isLatinDisplayFormCompatible("de", hint, stored),
		coreFeatureHomographPolicy: "guarded-homographs",
		coreHomographNouns: germanCoreHomographNouns,
		dualVerbPrefixes: germanDualVerbPrefixes,
		rootFamilyModel: "concatenative",
	},
	valency: {
		governedCases: germanGovernedCaseValues,
		policy: {
			Lexeme: {
				VERB: germanVerbComplements,
				ADJ: germanAdjectiveComplements,
				NOUN: germanNounComplements,
			},
			Locution: {
				VERB: germanVerbComplements,
				ADJ: germanAdjectiveComplements,
				NOUN: germanNounComplements,
			},
		},
		checkComplement(complement, path) {
			switch (complement.kind) {
				case "Preposition":
					return "governedCase" in complement
						? undefined
						: issue(
								path,
								"A German Preposition complement names its governedCase",
							);
				case "Reflexive":
					return "governedCase" in complement
						? undefined
						: issue(
								path,
								"A German Reflexive names its case; another language's names none",
							);
				case "Adverbial":
					return adverbialRoles.has(complement.standIn)
						? undefined
						: issue(
								[...path, "standIn"],
								`Unsupported German Adverbial role: ${complement.standIn}`,
							);
				case "Predicative":
					return germanPredicativeMarkers.has(complement.marker)
						? undefined
						: issue(
								[...path, "marker"],
								`Unsupported German Predicative marker: ${complement.marker}`,
							);
				case "Clause":
					return germanClauseForms.has(complement.form)
						? undefined
						: issue(
								[...path, "form"],
								`Unsupported German Clause form: ${complement.form}`,
							);
				case "Case":
					return undefined;
				default:
					return issue(
						[...path, "kind"],
						`German Readings take no ${complement.kind} complement`,
					);
			}
		},
		checkPattern(pattern, path) {
			const duplicate = duplicateComplementIssue(
				pattern,
				path,
				germanOnceInPattern,
			);
			if (duplicate) return duplicate;
			for (const [index, complement] of pattern.entries()) {
				if (
					index > 0 &&
					complement.kind === "Case" &&
					complement.governedCase === "Nom"
				)
					return issue(
						[...path, index, "governedCase"],
						"A Nom Case complement stands only first in a Valency Pattern, as its subject",
					);
			}
			return undefined;
		},
	},
});
