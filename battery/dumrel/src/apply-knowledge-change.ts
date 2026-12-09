import { ParsingError } from "common-utils/validation";
import type * as Dumling from "dumling/types";
import {
	checkKnowledgeInvariants,
	contextualizeChange,
	parseSource,
} from "./context.js";
import { structuralKeys } from "./fingerprint.js";
import { issue } from "./issue.js";
import { parseReadingKnowledgeWithSource } from "./parse-reading-knowledge.js";
import { translationText } from "./translation.js";
import type {
	KnowledgeChange,
	KnowledgeParse,
	ReadingKnowledge,
	SemanticRelations,
	Translation,
	ValencyPattern,
} from "./types.js";
import { parseChangeShape } from "./validation.js";

/**
 * Applies one source-aware change atomically. Contribute adds absent atomic
 * aspects or distinct bucket values; Correct replaces; Retract removes. Exact
 * Reading targets support synonym only and require targetKind: "reading",
 * including retractions. A target the Reading already relates to under
 * another relation fails: Retract it there first. The Valency Frame:
 * Contribute appends each Slot none of whose complements a stored complement
 * covers, never adding an alternative to a stored Slot; Correct replaces the
 * frame; and Retract removes the frame or, given a complement, that
 * complement from its Slot and the Slot once it is empty (ADR 0034). Each half of a Breakdown is atomic on
 * its own, and a Source, Locution Type, Saying Type and Formula Role are
 * atomic like a definition.
 * Failure returns ParsingError without a partial value.
 */
export function applyKnowledgeChange<const R extends Dumling.Reading>(input: {
	source: R;
	knowledge: ReadingKnowledge<R>;
	change: unknown;
}): KnowledgeParse<R> {
	return applyKnowledgeChanges({
		source: input.source,
		knowledge: input.knowledge,
		changes: [input.change],
	});
}

/**
 * Applies changes in order, atomically, each as `applyKnowledgeChange` would,
 * and answers what applying them one by one answers: the result, or the first
 * failure without a partial value. The Knowledge is parsed once going in and
 * once coming out, not around every change. Each change is checked against
 * the source before it applies, and a checked change applied to parsed
 * Knowledge always yields Knowledge that parses, so no state between two
 * changes needs a parse of its own.
 */
export function applyKnowledgeChanges<const R extends Dumling.Reading>(input: {
	source: R;
	knowledge: ReadingKnowledge<R>;
	changes: readonly unknown[];
}): KnowledgeParse<R> {
	const source = parseSource(input.source);
	if (source instanceof ParsingError)
		return { success: false, error: source } as const;
	const current = parseReadingKnowledgeWithSource(source, input.knowledge);
	if (!current.success) return current;
	// Applied as plain Reading Knowledge; each change is checked against the
	// already-parsed source and cross-aspect invariants are verified once at
	// the end without re-parsing unchanged Dumling units.
	const next: ReadingKnowledge = current.value;
	for (const change of input.changes) {
		const contextual = checkChange(source, change);
		if (contextual instanceof ParsingError)
			return { success: false, error: contextual } as const;
		const failure = apply(next, contextual);
		if (failure) return { success: false, error: failure } as const;
	}
	const invariantFailure = checkKnowledgeInvariants(
		next,
		source.lemma.language,
	);
	if (invariantFailure)
		return { success: false, error: invariantFailure } as const;
	return { success: true, value: next as ReadingKnowledge<R> } as const;
}

/**
 * Checks one change against its source Reading the way `applyKnowledgeChange`
 * does before applying it, and answers the change Dumrel accepts: fresh, with
 * its strings normalized and its Semantic Relation targets, governed
 * prepositions and Source and Breakdown targets parsed by Dumling. It checks no
 * Knowledge, so a Contribute that conflicts with stored Knowledge still
 * parses. Failure returns ParsingError.
 */
export function parseKnowledgeChange<const R extends Dumling.Reading>(input: {
	source: R;
	change: unknown;
}):
	| { readonly success: true; readonly value: KnowledgeChange<R> }
	| { readonly success: false; readonly error: ParsingError } {
	const source = parseSource(input.source);
	if (source instanceof ParsingError)
		return { success: false, error: source } as const;
	const change = checkChange(source, input.change);
	return change instanceof ParsingError
		? ({ success: false, error: change } as const)
		: ({ success: true, value: change } as const);
}

function checkChange<R extends Dumling.Reading>(
	source: R,
	change: unknown,
): KnowledgeChange<R> | ParsingError {
	const shape = parseChangeShape(change);
	if (shape instanceof ParsingError) return shape;
	const contextual = contextualizeChange(source, shape);
	// contextualizeChange checked each target against this source's Language and
	// relation space, which KnowledgeChange<R> encodes; a generic R hides that
	// from TypeScript.
	return contextual instanceof ParsingError
		? contextual
		: (contextual as KnowledgeChange<R>);
}

function apply(
	knowledge: ReadingKnowledge,
	change: KnowledgeChange,
): ParsingError | undefined {
	switch (change.aspect) {
		case "translations":
			applyTranslation(knowledge, change);
			return;
		case "semanticRelations":
			return applyRelation(knowledge, change);
		case "valency":
			applyValency(knowledge, change);
			return;
		case "breakdown":
			return applyBreakdown(knowledge, change);
		case "transcription":
		case "displayForm":
		case "definition":
		case "source":
		case "locutionType":
		case "sayingType":
		case "formulaRole":
		case "register":
		case "attitude":
		case "variety":
		case "stratum":
		case "keigo":
			return applyAtomic(knowledge, change);
	}
}

function applyTranslation(
	knowledge: ReadingKnowledge,
	change: Extract<KnowledgeChange, { aspect: "translations" }>,
): void {
	const translations = { ...knowledge.translations };
	if (change.kind === "Retract") delete translations[change.language];
	else
		translations[change.language] =
			change.kind === "Correct"
				? uniqueTranslations(change.value)
				: uniqueTranslations([
						...(translations[change.language] ?? []),
						...change.value,
					]);
	if (Object.keys(translations).length === 0) delete knowledge.translations;
	else knowledge.translations = translations;
}

/**
 * Valency patterns accumulate as a set in arrival order (ADR 0034):
 * Contribute adds any concrete pattern not already stored (by structural key),
 * Correct replaces the list, and Retract removes one pattern or the whole
 * aspect.
 */
function applyValency(
	knowledge: ReadingKnowledge,
	change: Extract<KnowledgeChange, { aspect: "valency" }>,
): void {
	const patterns = knowledge.valency ?? [];
	const key = structuralKeys();
	let next: ValencyPattern[];
	if (change.kind === "Retract") {
		const retracted = change.pattern && key(change.pattern);
		next = retracted
			? patterns.filter((pattern) => key(pattern) !== retracted)
			: [];
	} else if (change.kind === "Correct") next = unique(change.value);
	else next = unique([...patterns, ...change.value]);
	if (next.length === 0) delete knowledge.valency;
	else knowledge.valency = next;
}

type ReadingRelations = Extract<SemanticRelations, { targetKind: "reading" }>;
type MixedRelations = Extract<SemanticRelations, { targetKind: "mixed" }>;
type LemmaRelations = Exclude<
	SemanticRelations,
	{ targetKind: "reading" | "mixed" }
>;
type RelationChange = Extract<KnowledgeChange, { aspect: "semanticRelations" }>;

function mergeRelationBucket<T>(
	kind: "Contribute" | "Correct",
	current: readonly T[] | undefined,
	incoming: readonly T[],
): T[] {
	return kind === "Correct"
		? unique(incoming)
		: unique([...(current ?? []), ...incoming]);
}

function applyMixedRelation(
	knowledge: ReadingKnowledge,
	existing: SemanticRelations | undefined,
	change: RelationChange,
): void {
	const relations: MixedRelations = existing
		? ({ ...existing, targetKind: "mixed" } as MixedRelations)
		: { targetKind: "mixed" };
	if (change.kind === "Retract") {
		delete relations[change.relation];
	} else if (change.relation === "endonym") {
		relations.endonym = mergeRelationBucket(
			change.kind,
			relations.endonym,
			change.value,
		);
	} else {
		relations[change.relation] = mergeRelationBucket(
			change.kind,
			relations[change.relation],
			change.value,
		);
	}
	knowledge.semanticRelations = relations;
}

function applyReadingRelation(
	knowledge: ReadingKnowledge,
	existing: SemanticRelations | undefined,
	change: Extract<RelationChange, { targetKind: "reading" }>,
): void {
	const relations: ReadingRelations =
		existing?.targetKind === "reading"
			? { ...existing }
			: { targetKind: "reading" };
	if (change.kind === "Retract") delete relations[change.relation];
	else
		relations[change.relation] = mergeRelationBucket(
			change.kind,
			relations[change.relation],
			change.value,
		);
	knowledge.semanticRelations = relations;
}

function applyRelation(
	knowledge: ReadingKnowledge,
	change: RelationChange,
): ParsingError | undefined {
	const requested = change.targetKind ?? "lemma";
	const existing = knowledge.semanticRelations;
	const current = existing?.targetKind ?? "lemma";
	if (
		existing &&
		requested !== current &&
		requested !== "mixed" &&
		current !== "mixed"
	)
		return issue(
			["change", "targetKind"],
			"One Reading Knowledge value cannot mix Lemma and Reading Semantic Relation targets",
		);
	if (change.targetKind === "mixed" || current === "mixed") {
		applyMixedRelation(knowledge, existing, change);
		return;
	}
	if (change.targetKind === "reading") {
		applyReadingRelation(knowledge, existing, change);
		return;
	}
	const relations: LemmaRelations =
		existing?.targetKind === "reading" || existing?.targetKind === "mixed"
			? {}
			: { ...existing };
	if (change.kind === "Retract") delete relations[change.relation];
	else
		relations[change.relation] = mergeRelationBucket(
			change.kind,
			relations[change.relation],
			change.value,
		);
	if (Object.keys(relations).length === 0) delete knowledge.semanticRelations;
	else knowledge.semanticRelations = relations;
}

/**
 * One half of a Breakdown, atomic on its own: Contribute adds it where it is
 * absent or equal, Correct replaces it, and Retract removes it, and the
 * Breakdown once both halves are gone.
 */
function applyBreakdown(
	knowledge: ReadingKnowledge,
	change: Extract<KnowledgeChange, { aspect: "breakdown" }>,
): ParsingError | undefined {
	const breakdown = { ...knowledge.breakdown };
	if (change.kind === "Retract") {
		delete breakdown[change.part];
		if (change.part === "constituents") delete breakdown.headPieceIndex;
	} else {
		const existing = breakdown[change.part];
		const key = structuralKeys();
		if (
			change.kind === "Contribute" &&
			existing !== undefined &&
			key(existing) !== key(change.value)
		)
			return issue(
				["change", "value"],
				`Contribute conflicts with existing breakdown ${change.part}; use Correct to replace them`,
			);
		breakdown[change.part] = change.value;
		if (
			change.part === "constituents" &&
			change.headPieceIndex !== undefined
		) {
			breakdown.headPieceIndex = change.headPieceIndex;
		}
	}
	if (
		breakdown.constituents === undefined &&
		breakdown.morphemes === undefined
	)
		delete knowledge.breakdown;
	else knowledge.breakdown = breakdown;
	return undefined;
}

type AtomicChange = Extract<
	KnowledgeChange,
	{
		aspect:
			| "transcription"
			| "displayForm"
			| "definition"
			| "source"
			| "locutionType"
			| "sayingType"
			| "formulaRole"
			| "register"
			| "attitude"
			| "variety"
			| "stratum"
			| "keigo";
	}
>;
function applyAtomic(
	knowledge: ReadingKnowledge,
	change: AtomicChange,
): ParsingError | undefined {
	if (change.kind === "Retract") {
		delete knowledge[change.aspect];
		return;
	}
	const existing = knowledge[change.aspect];
	const incomingValue =
		change.aspect === "variety" ? unique(change.value) : change.value;
	const key = structuralKeys();
	if (
		change.kind === "Contribute" &&
		existing !== undefined &&
		key(existing) !== key(incomingValue)
	)
		return issue(
			["change", "value"],
			`Contribute conflicts with existing ${change.aspect}; use Correct to replace it`,
		);
	storeAtomic(knowledge, change);
}

/**
 * Stores an atomic aspect's value, one case per aspect so each value is
 * checked against its own field: `knowledge[change.aspect] = change.value`
 * would lose which value goes with which aspect.
 */
function storeAtomic(
	knowledge: ReadingKnowledge,
	change: Exclude<AtomicChange, { kind: "Retract" }>,
): void {
	switch (change.aspect) {
		case "transcription":
			knowledge.transcription = change.value;
			return;
		case "displayForm":
			knowledge.displayForm = change.value;
			return;
		case "definition":
			knowledge.definition = change.value;
			return;
		case "source":
			knowledge.source = change.value;
			return;
		case "locutionType":
			knowledge.locutionType = change.value;
			return;
		case "sayingType":
			knowledge.sayingType = change.value;
			return;
		case "formulaRole":
			knowledge.formulaRole = change.value;
			return;
		case "register":
			knowledge.register = change.value;
			return;
		case "attitude":
			knowledge.attitude = change.value;
			return;
		case "variety":
			knowledge.variety = unique(change.value);
			return;
		case "stratum":
			knowledge.stratum = change.value;
			return;
		case "keigo":
			knowledge.keigo = change.value;
			return;
		default:
			// A new atomic aspect fails to type-check here until it has a case.
			change satisfies never;
	}
}

/** Each Translation once by its text, the first one's pieces kept (ADR 0055). */
function uniqueTranslations(values: readonly Translation[]): Translation[] {
	const seen = new Set<string>();
	return values.flatMap((value) => {
		const text = translationText(value);
		if (seen.has(text)) return [];
		seen.add(text);
		return [value];
	});
}

function unique<T>(values: readonly T[]): T[] {
	const key = structuralKeys();
	const result: T[] = [];
	const seen = new Set<string>();
	for (const value of values) {
		const identity = key(value);
		if (seen.has(identity)) continue;
		seen.add(identity);
		result.push(value);
	}
	return result;
}
