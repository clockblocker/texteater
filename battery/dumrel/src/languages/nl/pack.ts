import { foldCase } from "dumling";
import { isLatinDisplayFormCompatible } from "../../display-form-compatibility.js";
import { issue } from "../../issue.js";
import { adverbialRoleValues } from "../../vocabulary.js";
import { defineDumrelLanguagePack } from "../pack.js";
import { duplicateComplementIssue } from "../valency-helpers.js";
import { dutchParadigm } from "./paradigm.js";
import { dutchKnowledgePolicy } from "./selection-policy.js";
import {
	dutchClauseFormValues,
	dutchPredicativeMarkerValues,
} from "./vocabulary.js";

const dutchOnceInPattern = new Set([
	"Preposition",
	"DirectObject",
	"IndirectObject",
] as const);

const adverbialRoles: ReadonlySet<string> = new Set(adverbialRoleValues);
const dutchPredicativeMarkers: ReadonlySet<string> = new Set(
	dutchPredicativeMarkerValues,
);
const dutchClauseForms: ReadonlySet<string> = new Set(dutchClauseFormValues);

const dutchVerbComplements = [
	"Subject",
	"DirectObject",
	"IndirectObject",
	"Preposition",
	"Adverbial",
	"Predicative",
	"Clause",
	"Reflexive",
] as const;
const dutchAdjectiveComplements = [
	"Subject",
	"DirectObject",
	"IndirectObject",
	"Preposition",
	"Adverbial",
	"Clause",
] as const;
const dutchNounComplements = ["Preposition", "Clause"] as const;

export const dutchLanguagePack = defineDumrelLanguagePack({
	language: "nl",
	knowledgePolicy: dutchKnowledgePolicy,
	paradigm: dutchParadigm,
	morphology: {
		fold: (text) =>
			foldCase(text, "nl").normalize("NFD").replace(/\p{M}/gu, ""),
		rootMatcher: {
			vowels: "aeiouy",
			vowelDigraphs: ["ij"],
			consonantAlternations: {
				f: "f|v",
				v: "f|v",
				s: "s|z",
				z: "s|z",
			},
			collapseGeminateConsonants: true,
		},
		citationEndingsByKind: {
			VERB: ["en", "n"],
		},
		defaultHeadedness: "rightmost",
		ultimateRootOptIn: false,
		displayFormCompatible: (hint, stored) =>
			isLatinDisplayFormCompatible("nl", hint, stored),
	},
	valency: {
		policy: {
			Lexeme: {
				VERB: dutchVerbComplements,
				ADJ: dutchAdjectiveComplements,
				NOUN: dutchNounComplements,
			},
			Locution: {
				VERB: dutchVerbComplements,
				ADJ: dutchAdjectiveComplements,
				NOUN: dutchNounComplements,
			},
		},
		checkComplement(complement, path) {
			switch (complement.kind) {
				case "Preposition":
					return "governedCase" in complement
						? issue(
								path,
								"A Dutch Preposition complement names no governedCase",
							)
						: undefined;
				case "Reflexive":
					return "governedCase" in complement
						? issue(
								path,
								"A German Reflexive names its case; another language's names none",
							)
						: undefined;
				case "Adverbial":
					return adverbialRoles.has(complement.standIn)
						? undefined
						: issue(
								[...path, "standIn"],
								`Unsupported Dutch Adverbial role: ${complement.standIn}`,
							);
				case "Predicative":
					return dutchPredicativeMarkers.has(complement.marker)
						? undefined
						: issue(
								[...path, "marker"],
								`Unsupported Dutch Predicative marker: ${complement.marker}`,
							);
				case "Clause":
					return dutchClauseForms.has(complement.form)
						? undefined
						: issue(
								[...path, "form"],
								`Unsupported Dutch Clause form: ${complement.form}`,
							);
				case "Subject":
				case "DirectObject":
				case "IndirectObject":
					return undefined;
				default:
					return issue(
						[...path, "kind"],
						`Dutch Readings take no ${complement.kind} complement`,
					);
			}
		},
		checkPattern(pattern, path) {
			return duplicateComplementIssue(pattern, path, dutchOnceInPattern);
		},
	},
});
