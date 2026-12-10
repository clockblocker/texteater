import { plainFormKey } from "dumling";
import { isHebrewDisplayFormCompatible } from "../../display-form-compatibility.js";
import { issue } from "../../issue.js";
import { defineDumrelLanguagePack } from "../pack.js";
import { duplicateComplementIssue } from "../valency-helpers.js";

/** Hebrew permits double DirectObject (e.g. `לימד את התלמידים עברית`), capping only identical Prepositions (#1397). */
const hebrewOnceInPattern = new Set(["Preposition"] as const);

const HEBREW_FINAL_FOLDS: Readonly<Record<string, string>> = {
	ך: "כ",
	ם: "מ",
	ן: "נ",
	ף: "פ",
	ץ: "צ",
};

const functionOrPreposition = [
	"Subject",
	"DirectObject",
	"Preposition",
] as const;

export const hebrewLanguagePack = defineDumrelLanguagePack({
	language: "he",
	morphology: {
		fold: (text) =>
			plainFormKey(text, "he").replace(
				/[ךםןףץ]/gu,
				(letter) => HEBREW_FINAL_FOLDS[letter] ?? letter,
			),
		defaultHeadedness: "leftmost",
		ultimateRootOptIn: true,
		displayFormCompatible: isHebrewDisplayFormCompatible,
		coreFeatureHomographPolicy: "never-auto-bind-unpointed-lexemes",
		rootFamilyModel: "binyan-mishkal",
	},
	valency: {
		policy: {
			Lexeme: {
				VERB: functionOrPreposition,
				ADJ: functionOrPreposition,
				NOUN: ["Preposition"],
			},
		},
		checkComplement(complement, path) {
			switch (complement.kind) {
				case "Preposition":
					return "governedCase" in complement
						? issue(
								path,
								"A Hebrew Preposition complement names no governedCase",
							)
						: undefined;
				case "Subject":
				case "DirectObject":
					return undefined;
				default:
					return issue(
						[...path, "kind"],
						`Hebrew Readings take no ${complement.kind} complement`,
					);
			}
		},
		checkPattern(pattern, path) {
			return duplicateComplementIssue(pattern, path, hebrewOnceInPattern);
		},
	},
});
