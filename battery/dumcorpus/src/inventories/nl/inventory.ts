import type { LanguageInventory } from "../registry.js";
import { dutchAdpositions } from "./adpositions.js";
import { dutchAdverbs } from "./adverbs.js";
import { dutchAuxiliaryMembers } from "./auxiliaries.js";
import { dutchDeterminerMembers } from "./determiners.js";
import { dutchParticles } from "./particles.js";
import { dutchPronounMembers } from "./pronouns.js";

/**
 * Every Dutch authored member across Closed Routes (`AUX`, `DET`, `PRON`,
 * `PART`) plus Fixed Populations on Open routes (`ADP`, `ADV`) and generated
 * `PRON` Syncretisms (nl/ADR-0005, nl/ADR-0008).
 */
const dutchAuthoredMembers = [
	...dutchDeterminerMembers,
	...dutchAuxiliaryMembers,
	...dutchPronounMembers,
	...dutchParticles,
	...dutchAdpositions,
	...dutchAdverbs,
];

/**
 * In Dutch, `nl/Lexeme/AUX`, `DET`, `PRON`, and `PART` are Closed Routes
 * (nl/ADR-0008): any Lemma there not matching an authored member is a Catalog
 * Miss.
 */
function dutchClosedRoute(route: {
	readonly family: string;
	readonly kind: string;
}): boolean {
	return (
		route.family === "Lexeme" &&
		(route.kind === "AUX" ||
			route.kind === "DET" ||
			route.kind === "PRON" ||
			route.kind === "PART")
	);
}

/** The Dutch Authored Inventory, as the language-generic selectors read it. */
export const dutchInventory: LanguageInventory<"nl"> = {
	members: dutchAuthoredMembers,
	closedRoute: dutchClosedRoute,
};
