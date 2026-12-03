/**
 * German closed-class lexical inventories and structural predicates shared by
 * `germanProfile`, its veto/routing modules, and Step 2b recall rescue.
 */
import {
	authoredRealizations,
	closedVerbForms,
	closedVerbParticiples,
	germanConjunctionLocutions,
	germanGovernablePrepositions,
	germanSeparablePrefixes,
	germanSpelledApartPrepositions,
	modalVerbs,
} from "dumcorpus/inventories";
import type { EnginePiece, EngineSentence } from "../engine/types.js";
import {
	foldedText,
	isArticle,
	nounLike,
	particleForms,
	reflexiveSubject,
	splitTails,
} from "./candidates.js";
import { adjectiveEnding, phraseWindow } from "./phrase.js";

/** Every inflected form of the six German modal verbs. */
export const modalForms: ReadonlySet<string> = new Set(
	modalVerbs.flatMap((modal) => closedVerbForms[modal] ?? []),
);

/** Participles whose perfect `sein` forms (`gewesen`, `geworden`, `worden`). */
export const seinParticiples: ReadonlySet<string> = new Set([
	...closedVerbParticiples.sein,
	...closedVerbParticiples.werden,
]);

/** Split-adverb tails that never open a separable particle slot (`für`, `von`, …). */
export const strandedTails: ReadonlySet<string> = new Set(
	[...splitTails].filter((tail) => !particleForms.has(tail)),
);

/** Quantity `bisschen`/`bißchen` (authored PRON realizations). */
export const quantityBisschen: ReadonlySet<string> = new Set(
	authoredRealizations
		.filter(
			({ member }) =>
				member.lemma.kind === "PRON" &&
				member.lemma.canonicalForm === "bisschen",
		)
		.map(({ spelled }) => spelled),
);

/** Each personal object pronoun and the subject its reflexive use requires (or `null` when never reflexive). */
export const objectPronounSubject: ReadonlyMap<string, string | null> = new Map<
	string,
	string | null
>([...reflexiveSubject, ["ihm", null], ["ihn", null], ["ihnen", null]]);

/** Forms of indefinite PRON `einer`/`welcher` standalone right after `was für`. */
export const standaloneAfterWasFuer: ReadonlySet<string> = new Set(
	authoredRealizations
		.filter(({ member: { lemma } }) => {
			const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
			return (
				lemma.kind === "PRON" &&
				lemma.family === "Lexeme" &&
				core.pronType === "Ind" &&
				/^(eine[mnrs]?|welcher)$/u.test(lemma.canonicalForm)
			);
		})
		.map(({ spelled }) => spelled.toLowerCase()),
);

/** Whether two adjacent interjections stay apart (`ja danke`, `nein bitte`). */
export function answerBeforeFormula(
	left: EnginePiece,
	right: EnginePiece,
): boolean {
	return (
		["ja", "nein", "doch", "jawohl", "jein"].includes(
			left.word.toLowerCase(),
		) &&
		["danke", "bitte", "gern", "gerne"].includes(right.word.toLowerCase())
	);
}

export const DE_SEIN_FORMS: ReadonlySet<string> = new Set(
	closedVerbForms.sein ?? [],
);
export const DE_HABEN_FORMS: ReadonlySet<string> = new Set(
	closedVerbForms.haben ?? [],
);
export const DE_WERDEN_FORMS: ReadonlySet<string> = new Set(
	closedVerbForms.werden ?? [],
);
export const DE_PERFECT_AUXILIARIES: ReadonlySet<string> = new Set(
	[...(closedVerbForms.haben ?? []), ...(closedVerbForms.sein ?? [])].filter(
		(form) =>
			!closedVerbParticiples.haben.includes(form) &&
			!closedVerbParticiples.sein.includes(form),
	),
);
export const DE_BLEIBEN_FORMS: ReadonlySet<string> = new Set([
	"bleiben",
	"bleibe",
	"bleibst",
	"bleibt",
	"blieb",
	"bliebst",
	"blieben",
	"bliebt",
	"bliebe",
	"bliebest",
	"bliebet",
	"bleib",
	"geblieben",
]);
export const DE_SCHEINEN_FORMS: ReadonlySet<string> = new Set([
	"scheinen",
	"scheine",
	"scheinst",
	"scheint",
	"schien",
	"schienst",
	"schienen",
	"schient",
	"schiene",
	"geschienen",
]);
export const DE_LASSEN_FORMS: ReadonlySet<string> = new Set(
	authoredRealizations
		.filter(
			({ member }) =>
				member.lemma.language === "de" &&
				member.lemma.kind === "AUX" &&
				member.lemma.canonicalForm === "lassen",
		)
		.map(({ spelled }) => spelled.toLowerCase()),
);
export const DE_RECIPIENT_AUX_FORMS: ReadonlySet<string> = new Set([
	...authoredRealizations
		.filter(
			({ member }) =>
				member.lemma.language === "de" &&
				member.lemma.kind === "AUX" &&
				["bekommen", "kriegen", "erhalten"].includes(
					member.lemma.canonicalForm,
				),
		)
		.map(({ spelled }) => spelled.toLowerCase()),
	"bekommen",
	"bekomme",
	"bekommst",
	"bekommt",
	"bekam",
	"bekamst",
	"bekamen",
	"bekamt",
	"bekäme",
	"bekämen",
	"kriegen",
	"kriege",
	"kriegst",
	"kriegt",
	"kriegte",
	"kriegten",
	"erhalten",
	"erhalte",
	"erhältst",
	"erhält",
	"erhielt",
	"erhielten",
]);
export const DE_MODAL_INFINITIVE_OR_PARTICIPLE: ReadonlySet<string> = new Set([
	...modalVerbs,
	"gekonnt",
	"gemusst",
	"gemußt",
	"gedurft",
	"gesollt",
	"gewollt",
	"gemocht",
]);
export const DE_CLOSED_VERB_FORMS: ReadonlySet<string> = new Set([
	...DE_LASSEN_FORMS,
	...Object.values(closedVerbForms).flat(),
]);
export const DE_GOV_PREPS: ReadonlySet<string> = new Set(
	germanGovernablePrepositions,
);
export const DE_SPELLED_APART_MAP: ReadonlyMap<string, string> = new Map(
	Object.entries(germanSpelledApartPrepositions).map(([canonical, apart]) => [
		apart.toLocaleLowerCase("de"),
		canonical,
	]),
);
export const DE_PARTICIPLE_SHAPE =
	/^(\p{Ll}*ge\p{Ll}{2,}(t|en|n)|(be|ver|er|ent|zer|emp|miss|über|unter|hinter|wider|voll|durch)\p{Ll}{2,}(t|en|n)|\p{Ll}+iert|worden|getan)$/u;
export const DE_DASS_CONJUNCTIONS: ReadonlySet<string> = new Set(
	germanConjunctionLocutions.dass,
);
export const DE_ZU_INFINITIVES: ReadonlySet<string> = new Set(
	germanConjunctionLocutions.zuInfinitive,
);
export const DE_ADJACENT_SUBORDINATORS: ReadonlySet<string> = new Set([
	...germanConjunctionLocutions.adjacentSubordinators,
	"wenn auch",
]);
export const DE_ADJACENT_COORDINATORS: ReadonlySet<string> = new Set(
	germanConjunctionLocutions.adjacentCoordinators,
);
export const DE_COORDINATING_CORRELATORS: ReadonlySet<string> = new Set([
	"entweder … oder",
	"weder … noch",
	"sowohl … als auch",
	"sowohl … wie auch",
	"nicht nur … sondern auch",
]);
export const DE_SUBORDINATING_CORRELATORS: ReadonlySet<string> = new Set([
	"je … desto",
	"desto … je",
	"je … umso",
	"umso … je",
	"je … je",
	"so … dass",
]);
export const DE_ADVERBIAL_CORRELATORS: ReadonlySet<string> = new Set([
	"einerseits … andererseits",
	"teils … teils",
]);
export const DE_SEPARABLE_PREFIXES: ReadonlySet<string> = new Set(
	germanSeparablePrefixes,
);

/** A fused word's article piece: the `m` of `im`/`zum`, `r` of `zur`, `s` of `ins`. */
export const isGermanFusedArticle = (piece: EnginePiece): boolean =>
	piece.fusedWord !== undefined &&
	piece.surface !== piece.text &&
	isArticle(piece);

/** Whether `piece` is a German reflexive coreferent with a subject in its clause. */
export function isGermanClauseCoreferent(
	sentence: EngineSentence,
	clauseOf: ReadonlyMap<number, number>,
	piece: EnginePiece,
): boolean {
	const subject = objectPronounSubject.get(foldedText(piece));
	if (subject === undefined) return true;
	if (subject === null) return false;
	const cid = clauseOf.get(piece.id) ?? piece.clause;
	return sentence.pieces.some(
		(other) =>
			(clauseOf.get(other.id) ?? other.clause) === cid &&
			other.word.toLowerCase() === subject,
	);
}

/** Finds the complement noun a German preposition directly governs in its own NP. */
export function dePrepositionObject(
	sentence: EngineSentence,
	preposition: EnginePiece,
): EnginePiece | undefined {
	for (const piece of phraseWindow(sentence, preposition, 6)) {
		if (nounLike(piece)) return piece;
		const isAttributive =
			/^\p{Ll}/u.test(piece.text) && adjectiveEnding.test(piece.text);
		if (
			!isArticle(piece) &&
			!/^\p{N}+$/u.test(piece.text) &&
			!isAttributive
		) {
			return undefined;
		}
	}
	return undefined;
}

/** Head noun after a German fused article (skipping an attributive adjective). */
export function deHeadAfterArticle(
	sentence: EngineSentence,
	article: EnginePiece,
): EnginePiece | undefined {
	const win = phraseWindow(sentence, article, 6);
	const pos = win.findIndex(nounLike);
	const head = pos >= 0 ? win[pos] : undefined;
	const after = pos >= 0 ? win[pos + 1] : undefined;
	return head && adjectiveEnding.test(head.text) && after && nounLike(after)
		? after
		: head;
}
