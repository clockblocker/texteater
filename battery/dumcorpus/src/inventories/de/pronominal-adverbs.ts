import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	type AuthoredMember,
	type FunctionalFacets,
	textTranslations,
} from "../member.js";
import { type Preposition, prepositions } from "./prepositions.js";

type Series = {
	readonly prefix: string;
	readonly seriesId: "da" | "hier" | "wo-int" | "wo-rel";
	readonly linking: boolean;
	readonly ipa: string;
	readonly register?: Dumrel.Register;
	/**
	 * The series marker before the preposition's emoji: ❓ interrogative, 🧩
	 * relative, and none on the demonstrative da(r)- and hier- forms. No Core
	 * feature carries the series (system ADR 0029).
	 */
	readonly marker: string;
	readonly definition: (form: string, preposition: string) => string;
	readonly en: (preposition: Preposition) => readonly string[];
	readonly ru: (preposition: Preposition) => readonly string[];
};
const fill = (pattern: string, word: string) => pattern.replace("{}", word);
const relativeRu: Readonly<Record<string, string>> = {
	что: "которое",
	чего: "которого",
	чему: "которому",
	чем: "которым",
	чём: "котором",
};
const series: readonly Series[] = [
	{
		prefix: "da",
		seriesId: "da",
		linking: true,
		ipa: "da",
		marker: "",
		definition: (form, preposition) =>
			`„${form}“ ist ein Pronominaladverb aus „da“ und „${preposition}“. Es ersetzt „${preposition} + Sache“ (nicht Person) und verweist auf etwas zuvor Genanntes oder auf einen folgenden Nebensatz.`,
		en: (preposition) => preposition.en.it,
		ru: (preposition) => preposition.ru.it,
	},
	{
		prefix: "hier",
		seriesId: "hier",
		linking: false,
		ipa: "hiːɐ̯",
		register: "Formal",
		marker: "",
		definition: (form, preposition) =>
			`„${form}“ ist ein Pronominaladverb aus „hier“ und „${preposition}“. Es ersetzt „${preposition} + Sache“ und verweist auf das eben Genannte oder Vorliegende, meist in formeller Sprache.`,
		en: (preposition) => preposition.en.it,
		ru: (preposition) => preposition.ru.it,
	},
	{
		prefix: "wo",
		seriesId: "wo-int",
		linking: true,
		ipa: "vo",
		marker: "❓",
		definition: (form, preposition) =>
			`„${form}“ ist ein Frageadverb aus „wo“ und „${preposition}“. Es fragt nach „${preposition} + Sache“, nicht nach einer Person.`,
		en: (preposition) => [fill(preposition.en.what, "what")],
		ru: (preposition) => preposition.ru.what,
	},
	{
		prefix: "wo",
		seriesId: "wo-rel",
		linking: true,
		ipa: "vo",
		marker: "🧩",
		definition: (form, preposition) =>
			`„${form}“ ist ein Relativadverb aus „wo“ und „${preposition}“. Es leitet einen Relativsatz ein und ersetzt „${preposition} + Sache“, oft nach „das“, „etwas“, „alles“, „nichts“ oder nach einem ganzen Satz.`,
		en: (preposition) => [fill(preposition.en.what, "which")],
		ru: (preposition) =>
			preposition.ru.what.map((text) =>
				text.replace(/\S+$/u, (word) => relativeRu[word] ?? word),
			),
	},
];

/** A pronominal adverb's form: the series prefix, a linking r before a vowel, the preposition. */
const pronominalForm = (entry: Series, preposition: Preposition) =>
	`${entry.prefix}${entry.linking && preposition.vowel ? "r" : ""}${preposition.text}`;

function pronominalAdverb(
	entry: Series,
	preposition: Preposition,
): AuthoredMember<"de"> {
	const form = pronominalForm(entry, preposition);
	// Without the linking r a vowel-initial preposition starts with a glottal stop.
	const onset =
		preposition.vowel && !entry.linking
			? preposition.ipa.replace(/^ʁ/u, "ʔ")
			: preposition.ipa;
	const ipa = `${entry.ipa}ˈ${onset}`;
	const lemma = {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "ADV",
		canonicalForm: form,
		// A pronominal adverb has no comparison forms (ADR 0042).
		coreFeatures: { comparable: null },
	} satisfies Dumling.Lemma<"de", "Lexeme", "ADV">;
	return {
		lemma,
		reading: {
			unitKind: "Reading",
			emojiDescription: `${entry.marker}${preposition.emoji}`,
			lemma,
		},
		knowledge: {
			transcription: ipa,
			definition: entry.definition(form, preposition.text),
			translations: {
				en: textTranslations(entry.en(preposition)),
				ru: textTranslations(entry.ru(preposition)),
			},
			...(entry.register ? { register: entry.register } : {}),
		},
		functionalFacets: {
			kind: "pronominalAdverb",
			series: entry.seriesId,
			preposition: preposition.text,
		},
		...(entry.seriesId === "da"
			? {
					usageTip: {
						en: `Replaces '${preposition.text}' + a thing ('on/for it'), or points forward to a following 'dass' / 'zu' clause.`,
						ru: `Заменяет '${preposition.text}' + вещь («на/об этом») или указывает вперёд на придаточное (da(r)-, dass… = «на то, что…»).`,
					},
					seeGuideId: "de/correlates",
				}
			: {}),
		coverage: {
			transcription: "Authored",
			definition: "Authored",
			translations: { en: "Authored", ru: "Authored" },
			semanticRelationTargetKind: "lemma",
			semanticRelations: {
				synonym: "ReviewedEmpty",
				nearSynonym: "ReviewedEmpty",
				antonym: "ReviewedEmpty",
				nearAntonym: "ReviewedEmpty",
				converse: "ReviewedEmpty",
			},
		},
	};
}

/** Knowledge of one authored ADV Reading whose Lemma has no comparison forms. */
function adverbReading(
	form: string,
	ipa: string,
	emoji: string,
	definition: string,
	en: readonly string[],
	ru: readonly string[],
	functionalFacets?: FunctionalFacets,
): AuthoredMember<"de"> {
	const lemma = {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "ADV",
		canonicalForm: form,
		coreFeatures: { comparable: null },
	} satisfies Dumling.Lemma<"de", "Lexeme", "ADV">;
	return {
		lemma,
		reading: { unitKind: "Reading", emojiDescription: emoji, lemma },
		knowledge: {
			transcription: ipa,
			definition,
			translations: {
				en: textTranslations(en),
				ru: textTranslations(ru),
			},
		},
		...(functionalFacets ? { functionalFacets } : {}),
		coverage: {
			transcription: "Authored",
			definition: "Authored",
			translations: { en: "Authored", ru: "Authored" },
			semanticRelationTargetKind: "lemma",
			semanticRelations: {
				synonym: "ReviewedEmpty",
				nearSynonym: "ReviewedEmpty",
				antonym: "ReviewedEmpty",
				nearAntonym: "ReviewedEmpty",
				converse: "ReviewedEmpty",
			},
		},
	};
}

// Each da(r)- form has one generic Reading, its preposition's emoji. Causal
// darum, 'that's why' (Ich muss darum viel in der Sonne sitzen), is a second
// Reading: the demonstrative of warum, so 🤔 with no marker, as causal daher
// is (wh-adverbs.ts). Other senses are authored when gold attests them.
// https://www.duden.de/rechtschreibung/darum
const causalDarum = adverbReading(
	"darum",
	"daˈʁʊm",
	"🤔",
	"Bezeichnet den Grund, der sich aus dem Vorigen ergibt, aus diesem Grund, deshalb: Es regnete, darum blieben wir zu Hause.",
	["that's why; therefore"],
	["поэтому"],
	{
		kind: "connector",
		discourseRelation: "Consecutive",
		clauseOrder: "Inversion",
		wordClass: "ADV",
	},
);

/**
 * A reciprocal pronominal adverb: a preposition joined to einander (system
 * ADR 0029), with its English and Russian glosses and a usage example.
 */
type Reciprocal = {
	readonly preposition: string;
	readonly en: string;
	readonly ru: string;
	readonly example: string;
};

// Duden lists a reciprocal adverb for every preposition here but zwischen.
// Each has one Reading: the 🤝 of einander, the reciprocal pronoun, before
// its preposition's emoji, as ❓ comes before it on the wo(r)- forms. Senses
// that drifted from 'P + each other' (durcheinander 'in a mess') are
// authored when gold attests them.
// https://www.duden.de/rechtschreibung/miteinander
const reciprocals: readonly Reciprocal[] = [
	{
		preposition: "an",
		en: "to each other; on each other",
		ru: "друг к другу; друг о друге",
		example: "Sie denken oft aneinander.",
	},
	{
		preposition: "auf",
		en: "on each other; for each other",
		ru: "друг на друга; друг на друге",
		example: "Wir warten aufeinander.",
	},
	{
		preposition: "aus",
		en: "apart; away from each other",
		ru: "врозь; друг от друга",
		example: "Die Freunde gingen auseinander.",
	},
	{
		preposition: "bei",
		en: "together; with each other",
		ru: "вместе; рядом друг с другом",
		example: "Die Kinder sitzen beieinander.",
	},
	{
		preposition: "durch",
		en: "through each other; mixed together",
		ru: "вперемешку; друг через друга",
		example: "Alle redeten durcheinander.",
	},
	{
		preposition: "für",
		en: "for each other",
		ru: "друг для друга; друг за друга",
		example: "Sie sind füreinander da.",
	},
	{
		preposition: "gegen",
		en: "against each other",
		ru: "друг против друга",
		example: "Die Teams spielen gegeneinander.",
	},
	{
		preposition: "hinter",
		en: "one behind the other; in a row",
		ru: "друг за другом; подряд",
		example: "Sie gingen hintereinander durch die Tür.",
	},
	{
		preposition: "in",
		en: "into each other; in each other",
		ru: "друг в друга; друг в друге",
		example: "Die Ringe greifen ineinander.",
	},
	{
		preposition: "mit",
		en: "with each other; together",
		ru: "друг с другом; вместе",
		example: "Wir reden miteinander.",
	},
	{
		preposition: "nach",
		en: "one after another; after each other",
		ru: "друг за другом; по очереди",
		example: "Die Gäste kamen nacheinander an.",
	},
	{
		preposition: "neben",
		en: "next to each other; side by side",
		ru: "рядом друг с другом",
		example: "Sie wohnen nebeneinander.",
	},
	{
		preposition: "über",
		en: "about each other; on top of each other",
		ru: "друг о друге; друг над другом",
		example: "Sie lachen übereinander.",
	},
	{
		preposition: "um",
		en: "about each other; around each other",
		ru: "друг о друге; друг вокруг друга",
		example: "Sie kümmern sich umeinander.",
	},
	{
		preposition: "unter",
		en: "among each other; one below the other",
		ru: "между собой; друг под другом",
		example: "Das klären wir untereinander.",
	},
	{
		preposition: "von",
		en: "from each other; of each other",
		ru: "друг от друга; друг о друге",
		example: "Sie lernen voneinander.",
	},
	{
		preposition: "vor",
		en: "in front of each other; of each other",
		ru: "друг перед другом",
		example: "Sie haben keine Geheimnisse voreinander.",
	},
	{
		preposition: "zu",
		en: "to each other; towards each other",
		ru: "друг к другу",
		example: "Sie passen gut zueinander.",
	},
];

const reciprocalMarker = "🤝";

function reciprocalAdverb(reciprocal: Reciprocal): AuthoredMember<"de"> {
	const preposition = prepositions.find(
		({ text }) => text === reciprocal.preposition,
	);
	if (!preposition) throw Error(`No preposition ${reciprocal.preposition}`);
	const form = `${preposition.text}einander`;
	// The preposition's ipa drops the linking r it takes after da and wo.
	const ipa = `${preposition.ipa.replace(/^ʁ/u, "")}ʔaɪ̯ˈnandɐ`;
	return adverbReading(
		form,
		ipa,
		`${reciprocalMarker}${preposition.emoji}`,
		`„${form}“ ist ein reziprokes Pronominaladverb aus „${preposition.text}“ und „einander“. Es ersetzt „${preposition.text} + einander“ und bezeichnet eine wechselseitige Beziehung zwischen den Beteiligten: ${reciprocal.example}`,
		[reciprocal.en],
		[reciprocal.ru],
		{
			kind: "pronominalAdverb",
			series: "einander",
			preposition: preposition.text,
		},
	);
}

// Colloquial dran, drauf, draus, drin, drüber, drum and drunter shorten the
// da(r)- forms. A dr- word is no Lemma or spelling of its own but the Shorthand
// member of the da(r)- word it shortens (Rule de/dr-adverb-is-da-shorthand):
// no spelling table lists it, and `germanAdverbShorthands`
// (adverb-shorthands.ts) maps it to that word.
// https://www.dwds.de/wb/dran

/** The two words of an adverb that splits around others, and the form they make. */
export type SplitAdverbParts = {
	readonly head: string;
	readonly tail: string;
	readonly form: string;
};

/**
 * The parts of each da(r)-, hier- and wo(r)- pronominal adverb, which splits
 * in speech with its preposition later in the clause (Da weiß ich nichts
 * von; Rule de/split-adverb-is-one-target): head da and tail von of davon.
 * The interrogative and relative wo series share theirs. The reciprocal
 * adverbs (aneinander) don't split.
 */
export const pronominalAdverbParts: readonly SplitAdverbParts[] = [
	...new Map(series.map((entry) => [entry.prefix, entry])).values(),
].flatMap((entry) =>
	prepositions.map((preposition) => ({
		head: entry.prefix,
		tail: preposition.text,
		form: pronominalForm(entry, preposition),
	})),
);

/**
 * Every German pronominal adverb: da(r)- and hier- forms are demonstrative,
 * and each wo(r)- form is one Lemma with an interrogative and a relative
 * Reading (system ADR 0029). The series shows in each Reading's marker only.
 * darum has a causal Reading too. Then the reciprocal pronominal adverbs, a
 * preposition joined to einander. Classification keeps each one a singleton
 * ADV; a verb that governs the fused preposition does not absorb it.
 */
export const pronominalAdverbs: readonly AuthoredMember<"de">[] = [
	...series.flatMap((entry) =>
		prepositions.map((preposition) => pronominalAdverb(entry, preposition)),
	),
	causalDarum,
	...reciprocals.map(reciprocalAdverb),
];
