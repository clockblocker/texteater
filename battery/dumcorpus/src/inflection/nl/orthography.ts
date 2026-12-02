import { foldCase } from "dumling";
import { dutchInseparablePrefixes } from "../../inventories/nl/morphology.js";

const longVowelDigraphs = new Set([
	"aa",
	"ee",
	"oo",
	"uu",
	"ie",
	"oe",
	"eu",
	"ei",
	"ij",
	"ou",
	"au",
	"ui",
]);
const singleVowels = new Set(["a", "e", "o", "u"]);
const allVowels = new Set(["a", "e", "i", "o", "u", "y", "ë", "ï", "é", "è"]);
const nonGeminatingConsonants = new Set(["h", "j", "v", "w", "x", "z"]);
const kofschipConsonants = new Set(["t", "k", "f", "s", "p", "x", "c", "q"]);

/** Native Dutch verbs with genuine inseparable `er-` (all other `er-` verbs like `erven`/`ergeren`/`eroderen` take `ge-`). */
const inseparableErVerbs = new Set([
	"erachten",
	"erbarmen",
	"erkennen",
	"erlangen",
	"ertappen",
	"ervaren",
]);

/** Dual-behavior prefixes that omit `ge-` when `hasSepPrefix` is null (`overtuigen`, `voorspellen`, `omarmen`, `mislukken`). */
const inseparableDualPrefixes = [
	"onder",
	"over",
	"voor",
	"door",
	"mis",
	"vol",
	"om",
] as const;

const isVowel = (ch: string | undefined) =>
	ch !== undefined && allVowels.has(ch);

const vowelNucleusCount = (word: string): number =>
	(word.match(/[aeiouyëïéè]+/gu) ?? []).length;

/** Unstressed endings where a single vowel in a polysyllabic stem is schwa and never doubles. */
const unstressedPolysyllableEnding = /(?:el|en|em|ig)$/u;
/** Native polysyllabic `-er` verb stems whose final `-er` is unstressed (`luister`, `herinner`, `verzeker`, `bewonder`). */
const unstressedErStem =
	/(?:inner|itter|opper|immer|otter|apper|ander|ilder|uister|eiger|uiver|over|ever|eter|order|under|offer|euter|ieker|kolder|laster|luier|mopper|slobber|snater|snipper|sputter|stammer|steiger|wapper|woeker|zilver|zolder|zwabber|zeker|wonder|minder|hinder|gader|wijder|kommer|lemmer|honger|slechter|erger|slinger|vinger|hamer|cijfer|haper)$/u;

function hasUnstressedVerbFinal(stem: string): boolean {
	if (vowelNucleusCount(stem) < 2) return false;
	return (
		unstressedPolysyllableEnding.test(stem) || unstressedErStem.test(stem)
	);
}

/**
 * Strips the separable prefix from a Dutch infinitive when present, returning
 * the base infinitive and folded particle.
 */
export function splitDutchSeparable(
	infinitive: string,
	hasSepPrefix: string | null | undefined,
): { readonly base: string; readonly particle?: string } {
	const folded = foldCase(infinitive, "nl");
	if (typeof hasSepPrefix === "string" && hasSepPrefix.length > 0) {
		const particle = foldCase(hasSepPrefix, "nl");
		if (folded.startsWith(particle) && folded.length > particle.length) {
			return { base: folded.slice(particle.length), particle };
		}
	}
	return { base: folded };
}

/** Raw infinitive stem before final devoicing or vowel doubling (`leven` → `lev`, `werken` → `werk`). */
function rawDutchVerbStem(baseInfinitive: string): string {
	if (baseInfinitive.endsWith("ën")) return baseInfinitive.slice(0, -2);
	if (baseInfinitive.endsWith("en") && baseInfinitive.length > 3)
		return baseInfinitive.slice(0, -2);
	if (baseInfinitive.endsWith("n") && baseInfinitive.length > 2)
		return baseInfinitive.slice(0, -1);
	return baseInfinitive;
}

/**
 * Closed-syllable Dutch verb stem (`ik`-form): degeminates doubled final
 * consonants (`pakk` → `pak`), doubles an open-syllable single vowel (`lop` →
 * `loop`, `mak` → `maak`) except `-uw` (`duwen` → `duw`), and devoices final
 * `v`/`z` (`lev` → `leef`, `reiz` → `reis`).
 */
export function dutchVerbStem(baseInfinitive: string): string {
	const folded = foldCase(baseInfinitive, "nl");
	const raw = rawDutchVerbStem(folded);
	if (raw.length < 2) return raw;
	let stem = raw;
	const last = stem.at(-1);
	const prev = stem.at(-2);
	if (last !== undefined && last === prev && !isVowel(last)) {
		stem = stem.slice(0, -1);
	} else if (
		last !== undefined &&
		!isVowel(last) &&
		!(prev === "u" && last === "w") &&
		prev !== undefined &&
		singleVowels.has(prev) &&
		!isVowel(stem.at(-3)) &&
		!hasUnstressedVerbFinal(stem)
	) {
		stem = `${stem.slice(0, -2)}${prev}${prev}${last}`;
	}
	if (stem.endsWith("v")) stem = `${stem.slice(0, -1)}f`;
	else if (stem.endsWith("z")) stem = `${stem.slice(0, -1)}s`;
	return stem;
}

/** Adds `-t` for 2sg/3sg present without producing `-tt` (`wacht` → `wacht`, `word` → `wordt`). */
export function addDutchT(stem: string): string {
	return stem.endsWith("t") ? stem : `${stem}t`;
}

/** `'t ex-fokschaap` voiceless final-consonant check on the raw (pre-devoicing) stem, incl. `ch`/`sh`. */
function takesKofschipT(baseInfinitive: string): boolean {
	const raw = rawDutchVerbStem(foldCase(baseInfinitive, "nl"));
	if (raw.endsWith("ch") || raw.endsWith("sh")) return true;
	const last = raw.at(-1);
	return last !== undefined && kofschipConsonants.has(last);
}

function remainderHasStemVowel(remainder: string): boolean {
	const core = remainder.endsWith("ën")
		? remainder.slice(0, -2)
		: remainder.endsWith("en")
			? remainder.slice(0, -2)
			: remainder.endsWith("n")
				? remainder.slice(0, -1)
				: remainder;
	return vowelNucleusCount(core) >= 1;
}

/**
 * Whether a base Dutch verb omits `ge-` in its past participle (`be-`, `ge-`,
 * `her-`, `ont-`, `ver-`, closed `er-` verbs, and inseparable dual prefixes
 * when `hasSepPrefix` is null — never splitting `ee`/`eu`/`ei` digraphs like
 * `beelden`/`beuken`/`geuren` and never omitting `ge-` on `-eren`).
 */
export function omitsDutchGe(baseInfinitive: string): boolean {
	const folded = foldCase(baseInfinitive, "nl");
	if (inseparableErVerbs.has(folded)) return true;
	for (const prefix of dutchInseparablePrefixes) {
		if (prefix === "er" || !folded.startsWith(prefix)) continue;
		const remainder = folded.slice(prefix.length);
		// Never split vowel digraphs `ee`, `ei`, `eu` after `be-` / `ge-`
		// (`beelden`, `beuken`, `geuren`); diaeresis `ë`/`ï` IS a prefix boundary.
		if ((prefix === "be" || prefix === "ge") && /^[eiu]/u.test(remainder))
			continue;
		if (remainderHasStemVowel(remainder)) return true;
	}
	for (const prefix of inseparableDualPrefixes) {
		if (!folded.startsWith(prefix)) continue;
		const remainder = folded.slice(prefix.length);
		if (remainderHasStemVowel(remainder)) return true;
	}
	return false;
}

/** Regular Dutch weak preterite singular & plural (`werkte`/`werkten`, `leefde`/`leefden`, `belde op`/`belden op`). */
export function regularDutchPreterite(
	infinitive: string,
	hasSepPrefix: string | null | undefined,
): { readonly sing: string; readonly plur: string } {
	const { base, particle } = splitDutchSeparable(infinitive, hasSepPrefix);
	const stem = dutchVerbStem(base);
	const suffix = takesKofschipT(base) ? "te" : "de";
	const sing = `${stem}${suffix}`;
	const plur = `${sing}n`;
	return particle === undefined
		? { sing, plur }
		: { sing: `${sing} ${particle}`, plur: `${plur} ${particle}` };
}

/** Adds Dutch `ge-` with mandatory diaeresis before `e`, non-`ij` `i`, or `u` (`geërfd`, `geïnformeerd`). */
function prefixGe(stem: string): string {
	if (stem.startsWith("e")) return `geë${stem.slice(1)}`;
	if (stem.startsWith("i") && !stem.startsWith("ij"))
		return `geï${stem.slice(1)}`;
	if (stem.startsWith("u")) return `geü${stem.slice(1)}`;
	return `ge${stem}`;
}

/** Regular Dutch weak past participle (`gewerkt`, `geleefd`, `gewacht`, `gered`, `gestudeerd`, `betaald`, `opgebeld`). */
export function regularDutchPastParticiple(
	infinitive: string,
	hasSepPrefix: string | null | undefined,
): string {
	const { base, particle } = splitDutchSeparable(infinitive, hasSepPrefix);
	const stem = dutchVerbStem(base);
	const ending = takesKofschipT(base) ? "t" : "d";
	const suffixed =
		stem.endsWith("t") || stem.endsWith("d") ? stem : `${stem}${ending}`;
	const core = omitsDutchGe(base) ? suffixed : prefixGe(suffixed);
	return particle === undefined ? core : `${particle}${core}`;
}

export type DutchConjugationClass = "Strong" | "Weak" | "Irregular";

/**
 * Derives a Dutch verb's Conjugation Class from its stored principal parts
 * (nl/ADR-0004): Weak uses `-te`/`-de` on the unchanged stem; Strong changes
 * the stem vowel with an `-en` participle; Irregular mixes stem change with a
 * `-t`/`-d` participle or weak/suppletive past (`brengen`/`bracht`/`gebracht`,
 * `zeggen`/`zei`/`gezegd`, `hebben`/`had`/`gehad`).
 */
export function dutchConjugationClass(
	infinitive: string,
	preterite: string,
	pastParticiple?: string,
	hasSepPrefix?: string | null,
): DutchConjugationClass {
	const { base } = splitDutchSeparable(infinitive, hasSepPrefix);
	const regular = regularDutchPreterite(infinitive, hasSepPrefix);
	const foldedPret = foldCase(preterite, "nl");
	if (foldedPret === regular.sing) {
		if (
			pastParticiple === undefined ||
			foldCase(pastParticiple, "nl") ===
				regularDutchPastParticiple(infinitive, hasSepPrefix)
		)
			return "Weak";
		return "Irregular";
	}
	const finite = foldedPret.split(" ")[0] ?? foldedPret;
	const stem = dutchVerbStem(base);
	if (
		(finite.endsWith("te") || finite.endsWith("de")) &&
		finite !== `${stem}te` &&
		finite !== `${stem}de`
	)
		return "Irregular";
	if (pastParticiple !== undefined) {
		const foldedPart = foldCase(pastParticiple, "nl");
		return foldedPart.endsWith("en") ? "Strong" : "Irregular";
	}
	return finite.endsWith("cht") ? "Irregular" : "Strong";
}

/**
 * Opens a closed Dutch syllable before adding `-e` / `-er` (`groot` → `grot`,
 * `dik` → `dikk`, `lief` → `liev`, `boos` → `boz`, `donker` → `donker`).
 */
function openSyllableStem(word: string): string {
	const lower = foldCase(word, "nl");
	if (lower.length < 3) return lower;
	const last = lower.at(-1) ?? "";
	const prev = lower.at(-2) ?? "";
	const prev2 = lower.at(-3) ?? "";
	// Degeminate doubled long vowel (`groot` -> `grot`, `boos` -> `boz`).
	if (
		!isVowel(last) &&
		singleVowels.has(prev) &&
		prev === prev2 &&
		!isVowel(lower.at(-4))
	) {
		const voicedLast = last === "s" ? "z" : last === "f" ? "v" : last;
		return `${lower.slice(0, -3)}${prev}${voicedLast}`;
	}
	// Voice final `f`/`s` after a long vowel digraph (`lief` -> `liev`, `wijs` -> `wijz`).
	if (
		(last === "f" || last === "s") &&
		longVowelDigraphs.has(`${prev2}${prev}`)
	) {
		return `${lower.slice(0, -1)}${last === "f" ? "v" : "z"}`;
	}
	// Geminate single consonant after a stressed short vowel (`dik` -> `dikk`,
	// `wit` -> `witt`), never geminating `j`/`w`/`h`/`x`/`v`/`z` or unstressed
	// polysyllabic endings (`-el`, `-er`, `-en`, `-em`, `-ig`: `donker`, `lekker`).
	const unstressedAdjFinal =
		vowelNucleusCount(lower) >= 2 && /(?:el|er|en|em|ig)$/u.test(lower);
	if (
		!isVowel(last) &&
		!nonGeminatingConsonants.has(last) &&
		isVowel(prev) &&
		!isVowel(prev2) &&
		!unstressedAdjFinal
	) {
		return `${lower}${last}`;
	}
	return lower;
}

/**
 * Inflects a Dutch adjective with attributive `-e` (`groot` → `grote`,
 * `dik` → `dikke`, `lief` → `lieve`, `groen` → `groene`, `donker` → `donkere`),
 * keeping `-e` and unstressed `-en` adjectives (`gouden`, `open`) invariant.
 */
export function inflectDutchAdjective(base: string): string {
	const lower = foldCase(base, "nl");
	if (lower.endsWith("e")) return lower;
	if (lower.endsWith("en") && !/(?:ee|oe)n$/u.test(lower)) return lower;
	return `${openSyllableStem(lower)}e`;
}

const suppletiveComparisons: Readonly<
	Record<string, { readonly cmp: string; readonly sup: string }>
> = {
	goed: { cmp: "beter", sup: "best" },
	veel: { cmp: "meer", sup: "meest" },
	weinig: { cmp: "minder", sup: "minst" },
	graag: { cmp: "liever", sup: "liefst" },
};

/** Derives Dutch comparative (`-er`/`-der`/`-ër`) and superlative (`-st`/`-t`) forms. */
export function compareDutchWord(base: string): {
	readonly cmp: string;
	readonly sup: string;
	readonly suppletive: boolean;
} {
	const lower = foldCase(base, "nl");
	const suppletive = suppletiveComparisons[lower];
	if (suppletive !== undefined) return { ...suppletive, suppletive: true };
	const cmp = lower.endsWith("r")
		? `${lower}der`
		: /(?:oe|eu|ee)$/u.test(lower)
			? `${lower}ër`
			: `${openSyllableStem(lower)}er`;
	const sup =
		lower.endsWith("s") || lower.endsWith("sch")
			? `${lower}t`
			: `${lower}st`;
	return { cmp, sup, suppletive: false };
}
