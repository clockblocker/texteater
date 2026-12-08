import { frameAdpositionCaseIssues } from "dumcorpus/adposition-cases";
import { readingIdentityKey, sameLemma, sameReading } from "dumling";
import type * as Dumling from "dumling/types";
import { directRelationsFor } from "dumrel";
import type * as Dumrel from "dumrel/types";

import { shadowMatchesLemma } from "./core/identity.js";
import {
	entryLinksAreItsOwn,
	linkNamesOwnSurface,
} from "./core/occurrence/links.js";
import { paradigmFitsLemma } from "./core/occurrence/paradigm.js";
import type { DeepReadonly, PendingEntryId } from "./domain-types.js";
import { makeSurfaceId } from "./dumling-id.js";
import { dumdictLanguages } from "./generated/languages.js";

export function retainDumdictPlan<Value>(value: Value): DeepReadonly<Value> {
	// A read-only view of the parsed plan; TypeScript can't relate a generic
	// Value to its conditional DeepReadonly, and nothing is copied.
	return value as DeepReadonly<Value>;
}

export function retainCommitChangesRequest<
	Value extends { readonly changes: readonly unknown[] },
>(
	value: Value,
): Readonly<{
	[Key in keyof Value]: Key extends "changes"
		? Readonly<Value[Key]>
		: Value[Key];
}> {
	// A read-only view of the parsed request; TypeScript can't relate a generic
	// Value to this mapped type, and nothing is copied.
	return value as Readonly<{
		[Key in keyof Value]: Key extends "changes"
			? Readonly<Value[Key]>
			: Value[Key];
	}>;
}

function bindPendingEntryIdFor<Language extends Dumling.Language>(
	value: string,
): PendingEntryId<Language> {
	// The brand is type-only, so the schema's transform mints it here.
	return value as PendingEntryId<Language>;
}

// Object.fromEntries widens keys to string; dumdictLanguages covers every
// Dumling.Language, and bindPendingEntryIdFor brands the returned string for L.
export const dumdictNamedValidationTransforms = Object.fromEntries(
	dumdictLanguages.map((language) => [
		`dumdict.pending-entry-id.${language}`,
		bindPendingEntryIdFor,
	]),
) as {
	readonly [L in Dumling.Language as `dumdict.pending-entry-id.${L}`]: (
		value: string,
	) => PendingEntryId<L>;
};

function lemmaUsesLanguage(
	lemma: Dumling.Lemma,
	language: Dumling.Language,
): boolean {
	return lemma.language === language;
}

function readingUsesLanguage(
	reading: Dumling.Reading,
	language: Dumling.Language,
): boolean {
	return reading.lemma.language === language;
}

function knowledgeUsesLanguage(
	knowledge: Dumrel.ReadingKnowledge,
	language: Dumling.Language,
): boolean {
	const relations = knowledge.semanticRelations;
	if (relations?.targetKind === "reading") {
		if (
			(relations.synonym ?? []).some(
				(target) => !readingUsesLanguage(target, language),
			)
		)
			return false;
	} else {
		for (const relation of directRelationsFor(language)) {
			if (
				(relations?.[relation] ?? []).some(
					(target) => !lemmaUsesLanguage(target, language),
				)
			)
				return false;
		}
	}

	const pieces = [
		...(knowledge.breakdown?.constituents ?? []),
		...(knowledge.breakdown?.morphemes ?? []),
	];
	if (
		pieces.some((piece) =>
			"parts" in piece
				? piece.parts.some(
						(target) => !linkUsesLanguage(target, language),
					)
				: piece.target !== undefined &&
					!linkUsesLanguage(piece.target, language),
		)
	)
		return false;
	if (!valencyUsesLanguage(knowledge.valency ?? [], language)) return false;
	return (
		knowledge.source === undefined ||
		linkUsesLanguage(knowledge.source.target, language)
	);
}

/** Whether a Breakdown piece's or Source's Lemma or Unit Shadow uses the language. */
function linkUsesLanguage(
	target: Dumrel.LinkTarget,
	language: Dumling.Language,
): boolean {
	return target.language === language;
}

/** Whether every Lemma, Reading and Unit Shadow a Knowledge Change names uses the language. */
export function knowledgeChangeUsesLanguage<L extends Dumling.Language>(
	change: Dumrel.KnowledgeChange,
	language: L,
): change is Dumrel.LanguageKnowledgeChange<L> {
	if (change.aspect === "semanticRelations" && "value" in change)
		return change.targetKind === "reading"
			? change.value.every((reading) =>
					readingUsesLanguage(reading, language),
				)
			: change.value.every((lemma) => lemmaUsesLanguage(lemma, language));
	if (change.aspect === "breakdown" && "value" in change)
		return knowledgeUsesLanguage(
			{ breakdown: { [change.part]: change.value } },
			language,
		);
	if (change.aspect === "valency")
		return "value" in change
			? valencyUsesLanguage(change.value, language)
			: !change.pattern ||
					valencyUsesLanguage([change.pattern], language);
	if (change.aspect === "source" && "value" in change)
		return linkUsesLanguage(change.value.target, language);
	return true;
}

function valencyUsesLanguage(
	frame: Dumrel.ValencyFrame,
	language: Dumling.Language,
): boolean {
	return frame.every((pattern) =>
		pattern.every((complement) => {
			if (complement.kind === "Preposition")
				return lemmaUsesLanguage(complement.preposition, language);
			if (
				(complement.kind === "Clause" ||
					complement.kind === "Reflexive") &&
				"preposition" in complement &&
				complement.preposition !== undefined
			)
				return lemmaUsesLanguage(complement.preposition, language);
			return true;
		}),
	);
}

/**
 * Each Preposition complement, Clause correlate preposition, and fixed-phrase
 * Reflexive preposition in a language with an authored ADP Case Table names a
 * preposition that table lists and a case it allows (ADR 0034, ADR 0052, #1397).
 * `schema.ts` attaches these refinements whenever `hasAdpositionCaseTable(language)`
 * is true.
 */
function knowledgePrepositionCasesAllowed(
	knowledge: Dumrel.ReadingKnowledge,
): boolean {
	return frameAdpositionCaseIssues(knowledge.valency ?? []).length === 0;
}

function knowledgeChangePrepositionCasesAllowed(
	change: Dumrel.KnowledgeChange,
): boolean {
	if (change.aspect !== "valency") return true;
	return "value" in change
		? frameAdpositionCaseIssues(change.value).length === 0
		: !change.pattern ||
				frameAdpositionCaseIssues([change.pattern]).length === 0;
}

type ReadingEntryLike = {
	readonly knowledge?: Dumrel.ReadingKnowledge;
	readonly reading: Dumling.Reading;
};

type SurfaceEntryLike = {
	readonly id: string;
	readonly ownerLemma: Dumling.Lemma;
	readonly surface: Dumling.Surface;
};

type PendingSemanticRelationRecordLike = {
	readonly locator: {
		readonly relation: string;
		readonly sourceReadingKey: string;
	};
	readonly pending: {
		readonly relation: string;
		readonly target: Dumrel.UnitShadow;
	};
	readonly resolvedLemma?: Dumling.Lemma;
	readonly sourceReading: Dumling.Reading;
};

type PendingSemanticRelationLike = {
	readonly target: { readonly language: Dumling.Language };
};

type PlannedChangeLike = {
	readonly ops?: readonly {
		readonly envelope?: { readonly reading: Dumling.Reading };
		readonly kind: string;
	}[];
	readonly reading?: Dumling.Reading;
	readonly type: string;
};

function readingEntryHasNoDirectSameLemma(entry: ReadingEntryLike): boolean {
	const relations = entry.knowledge?.semanticRelations;
	if (relations?.targetKind === "reading")
		return (relations.synonym ?? []).every(
			(target) => !sameReading(entry.reading, target),
		);
	return directRelationsFor(entry.reading.lemma.language).every((relation) =>
		(relations?.[relation] ?? []).every(
			(target) => !sameLemma(entry.reading.lemma, target),
		),
	);
}

function readingEntryTargetsShareFamily(entry: ReadingEntryLike): boolean {
	const relations = entry.knowledge?.semanticRelations;
	if (!relations) return true;
	const family = entry.reading.lemma.family;
	return relations.targetKind === "reading"
		? (relations.synonym ?? []).every(
				(target) => target.lemma.family === family,
			)
		: directRelationsFor(entry.reading.lemma.language).every((relation) =>
				(relations[relation] ?? []).every(
					(target) => target.family === family,
				),
			);
}

function surfaceOwnerMatches(entry: SurfaceEntryLike): boolean {
	return sameLemma(entry.ownerLemma, entry.surface.lemma);
}

function surfaceIdMatches(entry: SurfaceEntryLike): boolean {
	return (
		entry.id === makeSurfaceId(entry.surface.lemma.language, entry.surface)
	);
}

function pendingLocatorIdentifiesSource(
	record: PendingSemanticRelationRecordLike,
): boolean {
	return (
		record.locator.sourceReadingKey ===
		readingIdentityKey(record.sourceReading)
	);
}

function pendingLocatorMatchesRelation(
	record: PendingSemanticRelationRecordLike,
): boolean {
	return record.locator.relation === record.pending.relation;
}

/**
 * A resolved record names a Lemma its Shadow matches, other than its source
 * Reading's own Lemma, which no relation targets (system ADR 0011).
 */
function pendingResolutionMatches(
	record: PendingSemanticRelationRecordLike,
): boolean {
	const resolved = record.resolvedLemma;
	return (
		resolved === undefined ||
		(shadowMatchesLemma(record.pending.target, resolved) &&
			!sameLemma(resolved, record.sourceReading.lemma))
	);
}

function knowledgeChangeReadingMatchesPatched(
	change: PlannedChangeLike,
): boolean {
	return (
		change.type !== "patchReading" ||
		(change.ops ?? []).every(
			(operation) =>
				operation.kind !== "applyKnowledgeChange" ||
				(operation.envelope !== undefined &&
					change.reading !== undefined &&
					sameReading(change.reading, operation.envelope.reading)),
		)
	);
}

function forLanguage<Value>(
	language: Dumling.Language,
	predicate: (value: Value, language: Dumling.Language) => boolean,
): (value: unknown) => boolean {
	// The registry erases each predicate to unknown, but the schema runs it in a
	// refine whose output is Value.
	return (value) => predicate(value as Value, language);
}

function namedPredicate<Value>(
	predicate: (value: Value) => boolean,
): (value: unknown) => boolean {
	// As in forLanguage: the refine that runs it has already parsed a Value.
	return (value) => predicate(value as Value);
}

const staticValidationNames = [
	"dumdict.attestation-link.surface-owner",
	"dumdict.knowledge-change.preposition-case",
	"dumdict.knowledge-change.reading-matches-patched",
	"dumdict.lemma-record.paradigm",
	"dumdict.pending.locator-matches-relation",
	"dumdict.pending.locator-source",
	"dumdict.pending.resolution-matches",
	"dumdict.reading-entry.attestation-links",
	"dumdict.reading-entry.no-same-lemma",
	"dumdict.reading-entry.source-family",
	"dumdict.reading-knowledge.preposition-case",
	"dumdict.surface.id-matches",
	"dumdict.surface.owner-matches",
] as const;

type StaticPredicateName = (typeof staticValidationNames)[number];

const languageValidationPrefixes = [
	"dumdict.knowledge-change.language",
	"dumdict.pending.target-language",
	"dumdict.reading-knowledge.language",
	"dumdict.reading.language",
] as const;

type LanguageValidationPrefix = (typeof languageValidationPrefixes)[number];

type PredicateName =
	| StaticPredicateName
	| `${LanguageValidationPrefix}.${Dumling.Language}`;

export const dumdictNamedValidationNames: readonly PredicateName[] = [
	...staticValidationNames,
	...languageValidationPrefixes.flatMap((prefix) =>
		dumdictLanguages.map(
			(language): PredicateName => `${prefix}.${language}`,
		),
	),
].toSorted();

type NamedPredicate = (value: unknown) => boolean;

function lazyNamedRegistry<Name extends string, Value>(
	names: readonly Name[],
	construct: (name: Name) => Value,
): Readonly<Record<Name, Value>> {
	const cache: Record<string, Value> = Object.create(null);
	// The Proxy builds each named value on first read, so every name in `names`
	// reads as present even though the cache starts empty.
	return new Proxy(cache, {
		get(target, property) {
			if (typeof property !== "string") return undefined;
			const cached = target[property];
			if (cached !== undefined) return cached;
			const name = names.find((candidate) => candidate === property);
			if (name === undefined)
				throw new ReferenceError(
					`Unknown Dumdict validation name: ${property}.`,
				);
			const value = construct(name);
			target[property] = value;
			return value;
		},
		getOwnPropertyDescriptor: (_target, property) =>
			names.some((name) => name === property)
				? { configurable: true, enumerable: true }
				: undefined,
		ownKeys: () => [...names],
	}) as Readonly<Record<Name, Value>>;
}

type ClassifiedValidationName =
	| {
			readonly kind: "language";
			readonly prefix: LanguageValidationPrefix;
			readonly language: Dumling.Language;
	  }
	| { readonly kind: "static"; readonly name: StaticPredicateName };

function classifyValidationName(name: PredicateName): ClassifiedValidationName {
	for (const prefix of languageValidationPrefixes) {
		if (name.startsWith(`${prefix}.`)) {
			const suffix = name.slice(prefix.length + 1);
			const language = dumdictLanguages.find(
				(candidate) => candidate === suffix,
			);
			if (language !== undefined)
				return { kind: "language", prefix, language };
		}
	}
	// Sound: every PredicateName either starts with a languageValidationPrefix
	// followed by a Dumling.Language or belongs to StaticPredicateName.
	return { kind: "static", name: name as StaticPredicateName };
}

function constructNamedPredicate(name: PredicateName): NamedPredicate {
	const classified = classifyValidationName(name);
	if (classified.kind === "language") {
		switch (classified.prefix) {
			case "dumdict.knowledge-change.language":
				return forLanguage(
					classified.language,
					knowledgeChangeUsesLanguage,
				);
			case "dumdict.pending.target-language":
				return forLanguage(
					classified.language,
					(pending: PendingSemanticRelationLike, language) =>
						pending.target.language === language,
				);
			case "dumdict.reading-knowledge.language":
				return forLanguage(classified.language, knowledgeUsesLanguage);
			case "dumdict.reading.language":
				return forLanguage(classified.language, readingUsesLanguage);
		}
	}
	switch (classified.name) {
		case "dumdict.attestation-link.surface-owner":
			return namedPredicate(linkNamesOwnSurface);
		case "dumdict.lemma-record.paradigm":
			return namedPredicate(paradigmFitsLemma);
		case "dumdict.reading-entry.attestation-links":
			return namedPredicate(entryLinksAreItsOwn);
		case "dumdict.knowledge-change.preposition-case":
			return namedPredicate(knowledgeChangePrepositionCasesAllowed);
		case "dumdict.knowledge-change.reading-matches-patched":
			return namedPredicate(knowledgeChangeReadingMatchesPatched);
		case "dumdict.pending.locator-matches-relation":
			return namedPredicate(pendingLocatorMatchesRelation);
		case "dumdict.pending.locator-source":
			return namedPredicate(pendingLocatorIdentifiesSource);
		case "dumdict.pending.resolution-matches":
			return namedPredicate(pendingResolutionMatches);
		case "dumdict.reading-entry.source-family":
			return namedPredicate(readingEntryTargetsShareFamily);
		case "dumdict.reading-entry.no-same-lemma":
			return namedPredicate(readingEntryHasNoDirectSameLemma);
		case "dumdict.reading-knowledge.preposition-case":
			return namedPredicate(knowledgePrepositionCasesAllowed);
		case "dumdict.surface.id-matches":
			return namedPredicate(surfaceIdMatches);
		case "dumdict.surface.owner-matches":
			return namedPredicate(surfaceOwnerMatches);
	}
}

export const dumdictNamedValidationPredicates = lazyNamedRegistry(
	dumdictNamedValidationNames,
	constructNamedPredicate,
);

const prepositionCaseError =
	"Each Preposition complement must name a preposition the ADP Case Table lists and a case it allows.";

function constantError(message: string): () => string {
	return () => message;
}

function constructNamedError(name: PredicateName): () => string {
	const classified = classifyValidationName(name);
	if (classified.kind === "language") {
		switch (classified.prefix) {
			case "dumdict.knowledge-change.language":
				return constantError(
					`Reading Knowledge Change references must use ${classified.language}.`,
				);
			case "dumdict.pending.target-language":
				return constantError(
					`Pending Semantic Relation target must use ${classified.language}.`,
				);
			case "dumdict.reading-knowledge.language":
				return constantError(
					`Reading Knowledge references must use ${classified.language}.`,
				);
			case "dumdict.reading.language":
				return constantError(
					`Reading must use ${classified.language}.`,
				);
		}
	}
	switch (classified.name) {
		case "dumdict.attestation-link.surface-owner":
			return constantError(
				"An Attestation Link's Surface must be one its Reading's Lemma owns.",
			);
		case "dumdict.lemma-record.paradigm":
			return constantError(
				"A Lemma Paradigm must be one its Lemma's route takes.",
			);
		case "dumdict.reading-entry.attestation-links":
			return constantError(
				"A Reading Entry's Attestation Links must name its Reading, each ref once.",
			);
		case "dumdict.knowledge-change.preposition-case":
			return constantError(prepositionCaseError);
		case "dumdict.knowledge-change.reading-matches-patched":
			return constantError(
				"Knowledge Change Reading must match the patched Reading.",
			);
		case "dumdict.pending.locator-matches-relation":
			return constantError(
				"Pending Semantic Relation locator must match its relation.",
			);
		case "dumdict.pending.locator-source":
			return constantError(
				"Pending Semantic Relation locator must identify its source Reading.",
			);
		case "dumdict.pending.resolution-matches":
			return constantError(
				"A resolved Pending Semantic Relation must name a Lemma its Shadow matches, other than its source Reading's.",
			);
		case "dumdict.reading-entry.source-family":
			return constantError(
				"Semantic Relation targets must share the source Family.",
			);
		case "dumdict.reading-entry.no-same-lemma":
			return constantError(
				"Reading Knowledge cannot contain a direct same-Lemma relation.",
			);
		case "dumdict.reading-knowledge.preposition-case":
			return constantError(prepositionCaseError);
		case "dumdict.surface.id-matches":
			return constantError("Surface Entry id must match its Surface.");
		case "dumdict.surface.owner-matches":
			return constantError(
				"Surface owner Lemma must match the realized Lemma.",
			);
	}
}

export const dumdictNamedValidationErrors = lazyNamedRegistry(
	dumdictNamedValidationNames,
	constructNamedError,
);
