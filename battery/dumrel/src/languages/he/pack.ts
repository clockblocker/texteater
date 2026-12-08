import { issue } from "../../issue.js";
import { defineDumrelLanguagePack } from "../pack.js";

const functionOrPreposition = [
	"Subject",
	"DirectObject",
	"Preposition",
] as const;

export const hebrewLanguagePack = defineDumrelLanguagePack({
	language: "he",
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
	},
});
