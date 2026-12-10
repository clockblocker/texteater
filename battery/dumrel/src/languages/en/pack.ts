import { foldCase } from "dumling";
import { isLatinDisplayFormCompatible } from "../../display-form-compatibility.js";
import { issue } from "../../issue.js";
import { defineDumrelLanguagePack } from "../pack.js";
import { duplicateComplementIssue } from "../valency-helpers.js";

const englishOnceInPattern = new Set([
	"Preposition",
	"DirectObject",
	"IndirectObject",
] as const);

const positionOrPreposition = [
	"Subject",
	"DirectObject",
	"IndirectObject",
	"Preposition",
] as const;
const englishVerbComplements = [...positionOrPreposition, "Reflexive"] as const;

export const englishLanguagePack = defineDumrelLanguagePack({
	language: "en",
	morphology: {
		fold: (text) =>
			foldCase(text, "en").normalize("NFD").replace(/\p{M}/gu, ""),
		rootMatcher: {
			vowels: "aeiouy",
		},
		defaultHeadedness: "rightmost",
		ultimateRootOptIn: false,
		displayFormCompatible: (hint, stored) =>
			isLatinDisplayFormCompatible("en", hint, stored),
		coreFeatureHomographPolicy: "safe-unless-multi-lemma",
		rootFamilyModel: "concatenative",
	},
	valency: {
		policy: {
			Lexeme: {
				VERB: englishVerbComplements,
				ADJ: positionOrPreposition,
				NOUN: ["Preposition"],
			},
			Locution: {
				VERB: englishVerbComplements,
				NOUN: ["Preposition"],
			},
		},
		checkComplement(complement, path) {
			switch (complement.kind) {
				case "Preposition":
					return "governedCase" in complement
						? issue(
								path,
								"An English Preposition complement names no governedCase",
							)
						: undefined;
				case "Reflexive":
					return "governedCase" in complement
						? issue(
								path,
								"A German Reflexive names its case; another language's names none",
							)
						: undefined;
				case "Subject":
				case "DirectObject":
				case "IndirectObject":
					return undefined;
				default:
					return issue(
						[...path, "kind"],
						`English Readings take no ${complement.kind} complement`,
					);
			}
		},
		checkPattern(pattern, path) {
			return duplicateComplementIssue(
				pattern,
				path,
				englishOnceInPattern,
			);
		},
	},
});
