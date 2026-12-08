import type { Language, LemmaHeader, ReadingHeader } from "./types.js";
import { languageNormalizations } from "./validation/languages/normalizations.js";
import { normalizeEmojiDescription } from "./validation/semantics.js";

/**
 * Folds letter case by the language's own rules, so spellings that differ
 * only in case compare equal: `LOL` and `lol` both fold to `lol`. Lemma
 * identity compares Canonical Forms this way (system ADR 0002). Hebrew has no
 * case and folds to itself.
 */
export function foldCase(value: string, language: Language): string {
	return languageNormalizations[language].foldCase(value);
}

/**
 * A Canonical Form as Lemma identity compares it: normalized as parsing
 * normalizes it, then folded by the language's normalization hook (system ADR
 * 0002). `Um ... willen` and `um … willen` give one key. Consumers that
 * compare a bare Canonical Form, such as a Unit Shadow's, use this key so they
 * agree with {@link lemmaIdentityKey}.
 */
export function canonicalFormKey(
	canonicalForm: string,
	language: Language,
): string {
	return languageNormalizations[language].canonicalFormKey(canonicalForm);
}

/**
 * The plain orthographic lookup key for Spelling Crossroads and unpointed /
 * unaccented search. Defaults to {@link canonicalFormKey} unless the language
 * defines a `plainFormKey` hook (for example stripping Hebrew niqqud or
 * Russian stress/ё marks).
 */
export function plainFormKey(form: string, language: Language): string {
	const normalization = languageNormalizations[language];
	return (normalization.plainFormKey ?? normalization.canonicalFormKey)(form);
}

/**
 * The key of a Lemma's identity: language, Family, Kind, Core Features and
 * the case-folded Canonical Form (system ADR 0002). Two Lemmas are one Lemma
 * exactly when their keys are equal, so the INTJ `LOL` and `lol` are one,
 * while the NOUN `Morgen` and the ADV `morgen` differ by Kind. The display
 * casing of the Canonical Form is not part of the key. The Canonical Form is
 * normalized as parsing would normalize it, and Core Features count by their
 * set values, so key order and a missing versus a `null` feature don't
 * matter.
 *
 * A Syncretism's key adds its `syncretic` list, the features it leaves open,
 * as stored (system ADR 0046). Its units are content, not identity, so its
 * view has the same key. An ordinary Lemma has no list, so no Syncretism
 * shares its key.
 */
export function lemmaIdentityKey(lemma: LemmaHeader): string {
	return identityKeyOf(lemma);
}

/**
 * The fields a Lemma's identity reads. Every Lemma has them, and so does each
 * unit a Syncretism's checks read before the unit is typed by its route.
 */
export type LemmaIdentity = {
	language: Language;
	family: string;
	kind: string;
	canonicalForm: string;
	coreFeatures: Readonly<Record<string, unknown>>;
	syncretic?: readonly string[];
};

/**
 * The set entries of a feature bag, in feature-name order: missing and null
 * features are omitted so key order and absent-vs-null compare equal.
 */
export function sortedNonNullEntries(
	bag: Readonly<Record<string, unknown>>,
): [string, unknown][] {
	return Object.entries(bag)
		.filter(([, value]) => value !== null && value !== undefined)
		.toSorted(([left], [right]) =>
			left < right ? -1 : left > right ? 1 : 0,
		);
}

/** {@link lemmaIdentityKey} over the fields it reads. */
export function identityKeyOf(lemma: LemmaIdentity): string {
	const {
		language,
		family,
		kind,
		canonicalForm,
		coreFeatures: core,
		syncretic,
	} = lemma;
	return JSON.stringify([
		language,
		family,
		kind,
		canonicalFormKey(canonicalForm, language),
		sortedNonNullEntries(core),
		...(syncretic === undefined ? [] : [syncretic]),
	]);
}

/** Whether two Lemmas are one Lemma, by {@link lemmaIdentityKey}. */
export function sameLemma(left: LemmaHeader, right: LemmaHeader): boolean {
	return lemmaIdentityKey(left) === lemmaIdentityKey(right);
}

/**
 * The key of a Reading's identity within one dictionary scope: its Lemma's
 * {@link lemmaIdentityKey} and its Emoji Description, compared without
 * variation selectors or skin-tone modifiers (ADR 0031). A Foreign Reading has
 * no Emoji Description, so its Lemma alone identifies it (ADR 0045).
 */
export function readingIdentityKey(reading: ReadingHeader): string {
	const { emojiDescription } = reading;
	return JSON.stringify([
		lemmaIdentityKey(reading.lemma),
		emojiDescription === undefined
			? null
			: normalizeEmojiDescription(emojiDescription),
	]);
}

/** Whether two Readings are one Reading, by {@link readingIdentityKey}. */
export function sameReading(
	left: ReadingHeader,
	right: ReadingHeader,
): boolean {
	return readingIdentityKey(left) === readingIdentityKey(right);
}
