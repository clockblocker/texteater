import { ParsingError } from "common-utils/validation";
import { parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import { compare, structuralKeys } from "./fingerprint.js";
import type { SemanticRelationProjection } from "./generated/types.js";
import { issue, prefixIssues } from "./issue.js";
import { parseProjectionInventory } from "./projection-inventory.js";
import {
	buildRelationOrder,
	canSubstituteRelation,
	type RelationSpecMap,
	relationSpecsFor,
	validateRelationSpecs,
} from "./relations.js";
import type { ReadingWithKnowledge } from "./types.js";
import { parseProjectionShape } from "./validation.js";

type ReadingCount = {
	readonly lemma: Dumling.Lemma;
	readonly readingCount: number;
};

type StructuralKey = (value: unknown) => string;

/** Structural relation projection edge (generic over custom pack relation names). */
export type GenericRelationProjection = {
	readonly source: Dumling.Reading;
	readonly relation: string;
	readonly target: Dumling.Lemma | Dumling.Reading;
	readonly provenance: "direct" | "inferred";
};

/** Input entry for `projectSemanticRelationsWithSpecs` allowing language-pack direct relations. */
export type GenericRelationEntry = {
	readonly reading: Dumling.Reading;
	readonly knowledge: {
		readonly semanticRelations?: {
			readonly targetKind?: "lemma" | "reading" | "mixed";
			readonly [relation: string]:
				| "lemma"
				| "reading"
				| "mixed"
				| readonly (Dumling.Lemma | Dumling.Reading)[]
				| undefined;
		};
	};
};

type ProjectionContext = {
	readonly inventory: ReadonlyMap<string, GenericRelationEntry>;
	readonly byLemma: ReadonlyMap<string, readonly Dumling.Reading[]>;
	readonly readingCounts: ReadonlyMap<string, number>;
	readonly specsByLanguage: ReadonlyMap<Dumling.Language, RelationSpecMap>;
	readonly extraSpecs: RelationSpecMap | undefined;
	readonly key: StructuralKey;
	readonly edges: Map<string, GenericRelationProjection>;
	readonly specsFor: (language: Dumling.Language) => RelationSpecMap;
	readonly add: (edge: GenericRelationProjection) => void;
	readonly closes: (target: Dumling.Lemma | Dumling.Reading) => boolean;
	readonly targetsFor: (
		target: Dumling.Lemma | Dumling.Reading,
	) => readonly Dumling.Reading[];
	readonly targetsReadings: (source: Dumling.Reading) => boolean;
	readonly infer: (
		source: Dumling.Reading,
		relation: string,
		target: Dumling.Reading,
	) => void;
};

/** Caller-given Reading counts keyed by normalized Lemma. */
function parseReadingCounts(
	counts: readonly ReadingCount[],
	supplied: (lemma: Dumling.Lemma) => number,
	key: StructuralKey,
): Map<string, number> | ParsingError {
	const byLemma = new Map<string, number>();
	for (const [index, { lemma, readingCount }] of counts.entries()) {
		const path = ["readingCounts", index];
		const parsed = parseUnit(lemma);
		if (!parsed.success)
			return prefixIssues(parsed.error, [...path, "lemma"]);
		if (parsed.chain.unitKind !== "Lemma")
			return issue([...path, "lemma", "unitKind"], "Expected a Lemma");
		const normalized = parsed.chain.value;
		const identity = key(normalized);
		if (byLemma.has(identity))
			return issue([...path, "lemma"], "Duplicate Lemma Reading count");
		if (
			!Number.isInteger(readingCount) ||
			readingCount < supplied(normalized)
		)
			return issue(
				[...path, "readingCount"],
				"Reading count must cover the Lemma's supplied Readings",
			);
		byLemma.set(identity, readingCount);
	}
	return byLemma;
}

/** The requested source's structural key, once it is in the inventory. */
function parseRequestedSource(
	source: Dumling.Reading,
	inventory: ReadonlyMap<string, GenericRelationEntry>,
	key: StructuralKey,
): string | ParsingError {
	const normalized = parseProjectionShape([
		{ reading: source, knowledge: {} },
	]);
	if (normalized instanceof ParsingError)
		return prefixIssues(normalized, ["source"], 2);
	const reading = normalized[0]?.reading;
	const identity = reading ? key(reading) : undefined;
	return identity !== undefined && inventory.has(identity)
		? identity
		: issue(
				["source"],
				"Projection source must be supplied in the inventory",
			);
}

function collectEntryDirectEdges(
	context: ProjectionContext,
	index: number,
	{ reading, knowledge }: GenericRelationEntry,
): ParsingError | undefined {
	const relations = knowledge.semanticRelations;
	if (!relations) return undefined;
	const specs = context.specsFor(reading.lemma.language);
	for (const [relation, rawTargets] of Object.entries(relations)) {
		if (relation === "targetKind" || !Array.isArray(rawTargets)) continue;
		if (!Object.hasOwn(specs, relation))
			return issue(
				[index, "knowledge", "semanticRelations", relation],
				`Relation "${relation}" is not a direct Semantic Relation`,
			);
		for (const [targetIndex, target] of rawTargets.entries()) {
			if (
				target.unitKind === "Reading" &&
				!context.inventory.has(context.key(target))
			)
				return issue(
					[
						index,
						"knowledge",
						"semanticRelations",
						relation,
						targetIndex,
					],
					"Exact target Reading must be supplied in the inventory",
				);
			context.add({
				source: reading,
				relation,
				target,
				provenance: "direct",
			});
		}
	}
	return undefined;
}

function collectDirectEdges(
	context: ProjectionContext,
): ParsingError | undefined {
	let index = 0;
	for (const entry of context.inventory.values()) {
		const failure = collectEntryDirectEdges(context, index, entry);
		if (failure) return failure;
		index += 1;
	}
	return undefined;
}

function applyInverses(context: ProjectionContext): void {
	for (const edge of [...context.edges.values()]) {
		const specs = context.specsFor(edge.source.lemma.language);
		const spec = specs[edge.relation];
		if (!spec || spec.inverse === null) continue;
		for (const target of context.targetsFor(edge.target))
			context.infer(target, spec.inverse, edge.source);
	}
}

function expandTransitiveEdge(
	context: ProjectionContext,
	edge: GenericRelationProjection,
	snapshot: readonly GenericRelationProjection[],
): boolean {
	let added = false;
	for (const middle of context.targetsFor(edge.target)) {
		const middleKey = context.key(middle);
		for (const next of snapshot) {
			if (
				next.relation !== edge.relation ||
				context.key(next.source) !== middleKey
			)
				continue;
			for (const target of context.targetsFor(next.target)) {
				const before = context.edges.size;
				context.infer(edge.source, edge.relation, target);
				if (context.edges.size > before) added = true;
			}
		}
	}
	return added;
}

function applyTransitiveClosures(context: ProjectionContext): void {
	let changed = true;
	while (changed) {
		changed = false;
		const snapshot = [...context.edges.values()];
		for (const edge of snapshot) {
			const spec = context.specsFor(edge.source.lemma.language)[
				edge.relation
			];
			if (
				spec?.transitive &&
				expandTransitiveEdge(context, edge, snapshot)
			)
				changed = true;
		}
	}
}

function buildSynonymComponents(
	context: ProjectionContext,
	base: readonly GenericRelationProjection[],
): Map<string, Dumling.Reading[]> {
	const neighbors = new Map<string, Set<string>>(
		[...context.inventory.keys()].map((identity) => [
			identity,
			new Set([identity]),
		]),
	);
	for (const edge of base) {
		if (edge.relation !== "synonym") continue;
		const sourceKey = context.key(edge.source);
		for (const target of context.targetsFor(edge.target)) {
			const targetKey = context.key(target);
			neighbors.get(sourceKey)?.add(targetKey);
			neighbors.get(targetKey)?.add(sourceKey);
		}
	}
	const components = new Map<string, Dumling.Reading[]>();
	for (const identity of context.inventory.keys()) {
		if (components.has(identity)) continue;
		const members = new Set<string>();
		const pending = [identity];
		while (pending.length) {
			const member = pending.pop();
			if (member === undefined || members.has(member)) continue;
			members.add(member);
			for (const neighbor of neighbors.get(member) ?? [])
				pending.push(neighbor);
		}
		const readings = [...members].map((member) => {
			const entry = context.inventory.get(member);
			if (!entry)
				throw new Error(
					"Projection index contains an undeclared Reading",
				);
			return entry.reading;
		});
		for (const member of members) components.set(member, readings);
	}
	return components;
}

function substituteThroughSynonyms(
	context: ProjectionContext,
	base: readonly GenericRelationProjection[],
	components: ReadonlyMap<string, Dumling.Reading[]>,
	only: string | undefined,
): void {
	const requestedSource =
		only === undefined ? undefined : context.inventory.get(only)?.reading;
	const requestedComponent =
		only === undefined ? undefined : components.get(only);
	for (const edge of base) {
		const specs = context.specsFor(edge.source.lemma.language);
		if (
			!canSubstituteRelation(edge.relation, specs) ||
			!context.closes(edge.target)
		)
			continue;
		const component = components.get(context.key(edge.source)) ?? [];
		const sources =
			only === undefined
				? component
				: requestedSource && requestedComponent === component
					? [requestedSource]
					: [];
		const targets = context.targetsFor(edge.target);
		for (const source of sources)
			inferSubstitutedTargets(context, edge, source, targets, components);
	}
}

function inferSubstitutedTargets(
	context: ProjectionContext,
	edge: GenericRelationProjection,
	source: Dumling.Reading,
	targets: readonly Dumling.Reading[],
	components: ReadonlyMap<string, Dumling.Reading[]>,
): void {
	const readingMode = context.targetsReadings(source);
	if (
		targets.length === 0 &&
		edge.target.unitKind === "Lemma" &&
		!readingMode
	)
		context.add({ ...edge, source, provenance: "inferred" });
	// Members of one component, or Readings of one Lemma in Lemma mode, infer
	// the same edge; each is inferred once.
	const seenComponents = new Set<Dumling.Reading[]>();
	const seenLemmas = new Set<string>();
	for (const target of targets) {
		const component = components.get(context.key(target)) ?? [];
		if (seenComponents.has(component)) continue;
		seenComponents.add(component);
		for (const member of component) {
			if (!readingMode) {
				const lemma = context.key(member.lemma);
				if (seenLemmas.has(lemma)) continue;
				seenLemmas.add(lemma);
			}
			context.infer(source, edge.relation, member);
		}
	}
}

function createProjectionContext(
	inventory: ReadonlyMap<string, GenericRelationEntry>,
	byLemma: ReadonlyMap<string, readonly Dumling.Reading[]>,
	readingCounts: ReadonlyMap<string, number>,
	key: StructuralKey,
	extraSpecs?: RelationSpecMap,
): ProjectionContext {
	const edges = new Map<string, GenericRelationProjection>();
	const specsByLanguage = new Map<Dumling.Language, RelationSpecMap>();
	const specsFor = (language: Dumling.Language): RelationSpecMap => {
		const cached = specsByLanguage.get(language);
		if (cached) return cached;
		const resolved = relationSpecsFor(language, extraSpecs);
		specsByLanguage.set(language, resolved);
		return resolved;
	};
	const add = (edge: GenericRelationProjection) => {
		const identity = JSON.stringify([
			key(edge.source),
			edge.relation,
			key(edge.target),
		]);
		if (!edges.has(identity)) edges.set(identity, edge);
	};
	const closes = (target: Dumling.Lemma | Dumling.Reading) => {
		if (target.unitKind === "Reading") return true;
		const lemma = key(target);
		return (readingCounts.get(lemma) ?? byLemma.get(lemma)?.length) === 1;
	};
	const targetsFor = (target: Dumling.Lemma | Dumling.Reading) => {
		if (!closes(target)) return [];
		return target.unitKind === "Reading"
			? [target]
			: (byLemma.get(key(target)) ?? []);
	};
	const targetsReadings = (source: Dumling.Reading) => {
		const targetKind = inventory.get(key(source))?.knowledge
			.semanticRelations?.targetKind;
		return targetKind === "reading" || targetKind === "mixed";
	};
	const infer = (
		source: Dumling.Reading,
		relation: string,
		target: Dumling.Reading,
	) => {
		add({
			source,
			relation,
			target: targetsReadings(source) ? target : target.lemma,
			provenance: "inferred",
		});
	};
	return {
		inventory,
		byLemma,
		readingCounts,
		specsByLanguage,
		extraSpecs,
		key,
		edges,
		specsFor,
		add,
		closes,
		targetsFor,
		targetsReadings,
		infer,
	};
}

function isSelfEdge(
	edge: GenericRelationProjection,
	key: StructuralKey,
): boolean {
	return edge.target.unitKind === "Reading"
		? key(edge.source) === key(edge.target)
		: key(edge.source.lemma) === key(edge.target);
}

function compareRelations(
	left: string,
	right: string,
	ranks: ReadonlyMap<string, number>,
): number {
	const leftRank = ranks.get(left) ?? Number.MAX_SAFE_INTEGER;
	const rightRank = ranks.get(right) ?? Number.MAX_SAFE_INTEGER;
	return leftRank - rightRank || compare(left, right);
}

function runProjection(
	inventory: ReadonlyMap<string, GenericRelationEntry>,
	byLemma: ReadonlyMap<string, readonly Dumling.Reading[]>,
	readingCounts: ReadonlyMap<string, number>,
	key: StructuralKey,
	only: string | undefined,
	extraSpecs?: RelationSpecMap,
):
	| { success: true; value: readonly GenericRelationProjection[] }
	| { success: false; error: ParsingError } {
	const context = createProjectionContext(
		inventory,
		byLemma,
		readingCounts,
		key,
		extraSpecs,
	);
	const directFailure = collectDirectEdges(context);
	if (directFailure) return { success: false, error: directFailure };

	applyInverses(context);
	applyTransitiveClosures(context);
	applyInverses(context);

	const base = [...context.edges.values()];
	const components = buildSynonymComponents(context, base);
	substituteThroughSynonyms(context, base, components, only);

	const allSpecs: Record<string, RelationSpecMap[string]> = {};
	for (const specs of context.specsByLanguage.values())
		Object.assign(allSpecs, specs);
	const ranks = buildRelationOrder(allSpecs);

	return {
		success: true,
		value: [...context.edges.values()]
			.filter(
				(edge) =>
					(only === undefined || key(edge.source) === only) &&
					(edge.provenance === "direct" || !isSelfEdge(edge, key)),
			)
			.sort(
				(left, right) =>
					compare(key(left.source), key(right.source)) ||
					compareRelations(left.relation, right.relation, ranks) ||
					compare(key(left.target), key(right.target)),
			),
	};
}

/**
 * Projects Semantic Relations using explicit `extraSpecs` overlaid on each
 * language's registered `RelationSpec` registry (#1395). Validates registry
 * invariants (including rejecting many-to-one inverses registered as direct
 * relations) before running projection.
 */
export function projectSemanticRelationsWithSpecs(
	entries: readonly GenericRelationEntry[],
	extraSpecs: RelationSpecMap,
	options: {
		readonly source?: Dumling.Reading;
		readonly readingCounts?: readonly ReadingCount[];
	} = {},
):
	| { success: true; value: readonly GenericRelationProjection[] }
	| { success: false; error: ParsingError } {
	validateRelationSpecs(extraSpecs);
	const key = structuralKeys();
	const inventory = new Map<string, GenericRelationEntry>();
	const byLemma = new Map<string, Dumling.Reading[]>();
	for (const [index, entry] of entries.entries()) {
		const identity = key(entry.reading);
		if (inventory.has(identity))
			return {
				success: false,
				error: issue([index, "reading"], "Duplicate source Reading"),
			};
		inventory.set(identity, entry);
		const lemmaKey = key(entry.reading.lemma);
		const existing = byLemma.get(lemmaKey);
		if (existing) existing.push(entry.reading);
		else byLemma.set(lemmaKey, [entry.reading]);
	}
	const readingCounts = parseReadingCounts(
		options.readingCounts ?? [],
		(lemma) => byLemma.get(key(lemma))?.length ?? 0,
		key,
	);
	if (readingCounts instanceof ParsingError)
		return { success: false, error: readingCounts };
	const only = options.source ? key(options.source) : undefined;
	if (only !== undefined && !inventory.has(only))
		return {
			success: false,
			error: issue(
				["source"],
				"Projection source must be supplied in the inventory",
			),
		};
	return runProjection(
		inventory,
		byLemma,
		readingCounts,
		key,
		only,
		extraSpecs,
	);
}

/**
 * Projects direct claims, one-level inverses (when `spec.inverse !== null`),
 * optional transitive closures, and exact-Synonym closure and substitution
 * over a finite dictionary inventory driven by each language's `RelationSpec`
 * registry (ADR 0011, ADR 0012, #1395).
 */
export function projectSemanticRelations(
	entries: readonly ReadingWithKnowledge[],
	options: {
		readonly source?: Dumling.Reading;
		readonly readingCounts?: readonly ReadingCount[];
	} = {},
):
	| { success: true; value: readonly SemanticRelationProjection[] }
	| { success: false; error: ParsingError } {
	const key = structuralKeys();
	const parsed = parseProjectionInventory(entries, key);
	if (parsed instanceof ParsingError)
		return { success: false, error: parsed };
	const { inventory, byLemma } = parsed;
	const readingCounts = parseReadingCounts(
		options.readingCounts ?? [],
		(lemma) => byLemma.get(key(lemma))?.length ?? 0,
		key,
	);
	if (readingCounts instanceof ParsingError)
		return { success: false, error: readingCounts };
	const only = options.source
		? parseRequestedSource(options.source, inventory, key)
		: undefined;
	if (only instanceof ParsingError) return { success: false, error: only };

	const projected = runProjection(
		inventory,
		byLemma,
		readingCounts,
		key,
		only,
	);
	if (!projected.success) return projected;
	// Every registered language pack's direct and projected relation names are
	// members of `SemanticRelation`.
	return {
		success: true,
		value: projected.value as readonly SemanticRelationProjection[],
	};
}
