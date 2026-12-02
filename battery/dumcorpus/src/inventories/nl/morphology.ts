import { foldCase } from "dumling";
import type * as Dumrel from "dumrel/types";

/**
 * Closed Dutch true separable verbal particles (nl/ADR-0006): a separable
 * verb's first part links to its `Prefix` Morpheme when in this set, else to
 * its own Lexeme (`plaatsvinden` → NOUN `plaats`, `schoonmaken` → ADJ `schoon`).
 */
export const dutchSeparableParticles: ReadonlySet<string> = new Set([
	"aan",
	"achter",
	"af",
	"bij",
	"binnen",
	"boven",
	"buiten",
	"door",
	"in",
	"langs",
	"mee",
	"na",
	"neer",
	"om",
	"onder",
	"op",
	"over",
	"rond",
	"samen",
	"tegen",
	"terug",
	"toe",
	"tussen",
	"uit",
	"voor",
	"voorbij",
	"vooruit",
	"voort",
	"weer",
	"weg",
]);

/** Dutch inseparable verbal prefixes that suppress participle `ge-` (nl/ADR-0006). */
export const dutchInseparablePrefixes: ReadonlySet<string> = new Set([
	"be",
	"er",
	"ge",
	"her",
	"ont",
	"ver",
]);

/** Closed Dutch compound Interfix (`tussenklank`) inventory (nl/ADR-0006). */
export const dutchInterfixes: ReadonlySet<string> = new Set([
	"-s-",
	"-e-",
	"-en-",
	"-er-",
]);

/** Dutch Morphemic Breakdown policy (nl/ADR-0006, ADR 0051). */
export const dutchMorphemePolicy: Dumrel.MorphemePolicy = {
	zeroEndingKinds: new Set(["NOUN", "PROPN", "ADJ", "DET", "PRON"]),
	endings: new Map([
		["en", "-en"],
		["n", "-en"],
	]),
};

type DutchFusionEntry = {
	readonly components: readonly {
		readonly span: string;
		readonly surface: string;
	}[];
	readonly explanation: string;
};

/**
 * Multi-word Dutch contractions attested piece by piece with `Fused` members
 * (nl/ADR-0010). Apostrophe plurals (`auto's`) and frozen `'s morgens`/`ten`/`ter`
 * are never fused.
 */
export const dutchFusions: Readonly<Record<string, DutchFusionEntry>> = {
	"zo'n": {
		components: [
			{ span: "zo", surface: "zo" },
			{ span: "'n", surface: "een" },
		],
		explanation: "Samentrekking van zo + een (zo'n groot huis).",
	},
	"da's": {
		components: [
			{ span: "da", surface: "dat" },
			{ span: "'s", surface: "is" },
		],
		explanation: "Spreektaalsamentrekking van dat + is.",
	},
	"wat's": {
		components: [
			{ span: "wat", surface: "wat" },
			{ span: "'s", surface: "is" },
		],
		explanation: "Spreektaalsamentrekking van wat + is.",
	},
	"daar's": {
		components: [
			{ span: "daar", surface: "daar" },
			{ span: "'s", surface: "is" },
		],
		explanation: "Spreektaalsamentrekking van daar + is.",
	},
	"hier's": {
		components: [
			{ span: "hier", surface: "hier" },
			{ span: "'s", surface: "is" },
		],
		explanation: "Spreektaalsamentrekking van hier + is.",
	},
	"er's": {
		components: [
			{ span: "er", surface: "er" },
			{ span: "'s", surface: "is" },
		],
		explanation: "Spreektaalsamentrekking van er + is.",
	},
};

/** Standalone Dutch apostrophe clitics attested as `Shorthand` members (nl/ADR-0010). */
export const dutchClitics: Readonly<Record<string, readonly string[]>> = {
	"'t": ["het"],
	"'n": ["een"],
	"'m": ["hem"],
	"'r": ["haar", "er"],
	"d'r": ["haar", "er"],
	"'k": ["ik"],
	"'s": ["eens"],
	"'ns": ["eens"],
	"m'n": ["mijn"],
	"z'n": ["zijn"],
};

/** Standard Dutch abbreviations attested as `Shorthand` members (nl/ADR-0010). */
export const dutchAbbreviations: Readonly<Record<string, string>> = {
	"bijv.": "bijvoorbeeld",
	"bv.": "bijvoorbeeld",
	"d.w.z.": "dat wil zeggen",
	"enz.": "enzovoort",
	"o.a.": "onder andere",
	"m.a.w.": "met andere woorden",
	"i.v.m.": "in verband met",
	"t.o.v.": "ten opzichte van",
	"m.b.t.": "met betrekking tot",
	"n.a.v.": "naar aanleiding van",
	"i.p.v.": "in plaats van",
	"ca.": "circa",
	"nr.": "nummer",
};

/** Spellings of the Dutch subject expletive `het` (`het` Standard, `'t`/`’t` Shorthand). */
const dutchExpletiveClitics: ReadonlySet<string> = new Set(["'t", "’t"]);

/** Whether an expletive evidence member spells Dutch `het` (nl/ADR-0001). */
export function spellsDutchExpletiveHet(member: {
	readonly attested: string;
	readonly orthography: string;
}): boolean {
	if (member.orthography === "Typo") return true;
	const lower = foldCase(member.attested, "nl");
	if (member.orthography === "Standard") return lower === "het";
	if (member.orthography === "Shorthand")
		return dutchExpletiveClitics.has(lower);
	return false;
}

/** Caseless Dutch lexical reflexive forms (nl/ADR-0009). */
export const dutchReflexiveForms: {
	readonly canonicalForm: "zich";
	readonly forms: ReadonlySet<string>;
} = {
	canonicalForm: "zich",
	forms: new Set([
		"me",
		"mij",
		"je",
		"jou",
		"u",
		"zich",
		"ons",
		"jullie",
		"mezelf",
		"mijzelf",
		"jezelf",
		"jouzelf",
		"uzelf",
		"zichzelf",
		"onszelf",
		"julliezelf",
	]),
};

/** Dutch pluralia tantum nouns (`Core.gender: null`; nl/ADR-0008). */
const pluralOnlyNouns: ReadonlySet<string> = new Set([
	"financiën",
	"hersenen",
	"ingewanden",
	"inkomsten",
	"kosten",
	"mazelen",
	"notulen",
	"onlusten",
	"ouders",
	"waterpokken",
]);

export function isDutchPluralOnlyNoun(canonicalForm: string): boolean {
	return pluralOnlyNouns.has(foldCase(canonicalForm, "nl"));
}

/** Dutch nouns with free `de`/`het` gender variation in one sense (`{ mixed: ["Com", "Neut"] }`; nl/ADR-0008). */
const freeGenderNouns: ReadonlySet<string> = new Set([
	"aanrecht",
	"deksel",
	"figuur",
	"katoen",
	"matras",
	"schort",
	"soort",
]);

export function isDutchFreeGenderNoun(canonicalForm: string): boolean {
	return freeGenderNouns.has(foldCase(canonicalForm, "nl"));
}
