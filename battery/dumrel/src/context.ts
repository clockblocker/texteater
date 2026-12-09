import { ParsingError } from "common-utils/validation";
import { lemmaIdentityKey, parseUnit, readingIdentityKey } from "dumling";
import type * as Dumling from "dumling/types";
import {
	checkHeadPieceIndex,
	parseBreakdown,
	parseBreakdownPieces,
	parseSourceLink,
	sourceAndConstituentsIssue,
} from "./breakdown-context.js";
import { issue, type Path, prefixIssues } from "./issue.js";
import type { RelationSpec } from "./languages/pack.js";
import {
	directRelationsFor,
	type RelationSpecMap,
	relationSpecsFor,
} from "./relations.js";
import type {
	DirectSemanticRelation,
	KnowledgeChange,
	ReadingKnowledge,
	SemanticRelations,
} from "./types.js";
import {
	checkValencyFrameInvariants,
	parseValencyFrame,
	parseValencyPattern,
} from "./valency-context.js";

export function parseSource<R extends Dumling.Reading>(
	source: R,
): R | ParsingError {
	const parsed = parseUnit(source);
	if (!parsed.success) return parsed.error;
	if (parsed.chain.unitKind !== "Reading")
		return issue(["source", "unitKind"], "Expected a Dumling Reading");
	// A generic R reaches parseUnit's typed overload only through its
	// constraint, so the chain's value is every Reading, not this caller's R.
	return parsed.chain.value as R;
}

function parseRelatedUnit<R extends Dumling.Reading>(
	source: R,
	value: unknown,
	unitKind: "Lemma" | "Reading" | "Any",
	path: Path,
): Dumling.Lemma | Dumling.Reading | ParsingError {
	const parsed = parseUnit(value);
	if (!parsed.success) return prefixIssues(parsed.error, path);
	const { chain } = parsed;
	const target =
		unitKind === "Lemma"
			? chain.unitKind === "Lemma"
				? chain.value
				: undefined
			: unitKind === "Reading"
				? chain.unitKind === "Reading"
					? chain.value
					: undefined
				: chain.unitKind === "Lemma" || chain.unitKind === "Reading"
					? chain.value
					: undefined;
	if (!target)
		return issue(
			[...path, "unitKind"],
			unitKind === "Any"
				? "Expected a Dumling Lemma or Reading"
				: `Expected a Dumling ${unitKind}`,
		);
	const lemma = target.unitKind === "Lemma" ? target : target.lemma;
	if (lemma.language !== source.lemma.language)
		return issue(
			[...path, "language"],
			"A Semantic Relation target must use the source Language",
		);
	if (relationSpace(lemma.family) !== relationSpace(source.lemma.family))
		return issue(
			[...path, "family"],
			"A Semantic Relation target must share the source's relation space: Lexeme and Locution relate to each other, a Saying only to Sayings, a Morpheme only to Morphemes",
		);
	return target;
}

/** Each target parsed by {@link parseRelatedUnit}, or the first failure. */
function parseRelatedUnits<R extends Dumling.Reading>(
	source: R,
	targets: readonly unknown[],
	unitKind: "Lemma",
	path: Path,
): Dumling.Lemma[] | ParsingError;
function parseRelatedUnits<R extends Dumling.Reading>(
	source: R,
	targets: readonly unknown[],
	unitKind: "Reading",
	path: Path,
): Dumling.Reading[] | ParsingError;
function parseRelatedUnits<R extends Dumling.Reading>(
	source: R,
	targets: readonly unknown[],
	unitKind: "Any",
	path: Path,
): (Dumling.Lemma | Dumling.Reading)[] | ParsingError;
function parseRelatedUnits<R extends Dumling.Reading>(
	source: R,
	targets: readonly unknown[],
	unitKind: "Lemma" | "Reading" | "Any",
	path: Path,
): (Dumling.Lemma | Dumling.Reading)[] | ParsingError {
	const values: (Dumling.Lemma | Dumling.Reading)[] = [];
	for (const [index, target] of targets.entries()) {
		const parsed = parseRelatedUnit(source, target, unitKind, [
			...path,
			index,
		]);
		if (parsed instanceof ParsingError) return parsed;
		values.push(parsed);
	}
	return values;
}

/**
 * Lexeme and Locution share one relation space (`ins Gras beißen` ↔
 * `sterben`); every other Family relates only within itself (ADR 0039).
 */
function relationSpace(family: Dumling.Family): Dumling.Family {
	return family === "Locution" ? "Lexeme" : family;
}

type RouteAspect = "locutionType" | "sayingType" | "formulaRole";
/**
 * The routes each type aspect belongs to (ADR 0039): Locution Type to a
 * Locution, Saying Type to a Saying, and Formula Role to a Lexeme or Locution
 * INTJ. The Kind alone never decides, since Lexeme and Locution share Kinds.
 */
const routeAspects: Readonly<
	Record<
		RouteAspect,
		{
			applies: (lemma: Dumling.Lemma) => boolean;
			message: string;
		}
	>
> = {
	locutionType: {
		applies: (lemma) => lemma.family === "Locution",
		message: "Only a Locution Reading has a Locution Type",
	},
	sayingType: {
		applies: (lemma) => lemma.family === "Saying",
		message: "Only a Saying Reading has a Saying Type",
	},
	formulaRole: {
		applies: (lemma) =>
			lemma.kind === "INTJ" &&
			(lemma.family === "Lexeme" || lemma.family === "Locution"),
		message: "Only an INTJ Reading has a Formula Role",
	},
};

function routeAspectIssue<R extends Dumling.Reading>(
	source: R,
	aspect: RouteAspect,
	path: Path,
): ParsingError | undefined {
	const { applies, message } = routeAspects[aspect];
	return applies(source.lemma) ? undefined : issue(path, message);
}

/**
 * A Collocation's verb only supports its noun or adjective predicate (`eine
 * Entscheidung treffen`), so only a VERB Locution is one. An Idiom may be any
 * Kind (`weißer Rabe`, `unter vier Augen`).
 */
function locutionTypeIssue<R extends Dumling.Reading>(
	source: R,
	value: string,
	path: Path,
): ParsingError | undefined {
	return value === "Collocation" && source.lemma.kind !== "VERB"
		? issue(path, "Only a VERB Locution is a Collocation")
		: undefined;
}

function isRouteAspect(aspect: string): aspect is RouteAspect {
	return Object.hasOwn(routeAspects, aspect);
}

function isProperNoun(lemma: Dumling.Lemma): boolean {
	return lemma.family === "Lexeme" && lemma.kind === "PROPN";
}

function relationConstraintsIssue(
	source: Dumling.Reading,
	relation: string,
	targets: readonly (Dumling.Lemma | Dumling.Reading)[],
	spec: RelationSpec,
	paths: { source: Path; targets: Path },
): ParsingError | undefined {
	if (relation === "endonym") {
		if (!isProperNoun(source.lemma))
			return issue(paths.source, "Only a PROPN Reading has an endonym");
		for (const [index, target] of targets.entries())
			if (target.unitKind !== "Lemma" || !isProperNoun(target))
				return issue(
					[...paths.targets, index],
					"An endonym is a PROPN Lemma",
				);
		return undefined;
	}
	if (
		spec.allowedFamilies &&
		!spec.allowedFamilies.includes(source.lemma.family)
	)
		return issue(
			paths.source,
			`Relation "${relation}" requires a ${spec.allowedFamilies.join(" or ")} source`,
		);
	if (
		spec.allowedSourceKinds &&
		!spec.allowedSourceKinds.includes(source.lemma.kind)
	)
		return issue(
			paths.source,
			`Relation "${relation}" requires a ${spec.allowedSourceKinds.join(" or ")} source`,
		);
	for (const [index, target] of targets.entries()) {
		const targetLemma = target.unitKind === "Lemma" ? target : target.lemma;
		if (
			spec.allowedFamilies &&
			!spec.allowedFamilies.includes(targetLemma.family)
		)
			return issue(
				[...paths.targets, index],
				`Relation "${relation}" requires a ${spec.allowedFamilies.join(" or ")} target`,
			);
		if (
			spec.allowedTargetKinds &&
			!spec.allowedTargetKinds.includes(targetLemma.kind)
		)
			return issue(
				[...paths.targets, index],
				`Relation "${relation}" requires a ${spec.allowedTargetKinds.join(" or ")} target`,
			);
	}
	return undefined;
}

/**
 * Validates a direct Semantic Relation's targets against a `RelationSpecMap`
 * (relation existence, relation space, and endpoint Family/Kind constraints).
 */
export function checkRelationTargetsWithSpecs(
	source: Dumling.Reading,
	relation: string,
	targets: readonly (Dumling.Lemma | Dumling.Reading)[],
	specs: RelationSpecMap,
	paths: { source: Path; targets: Path },
): ParsingError | undefined {
	const spec = specs[relation];
	if (!spec)
		return issue(
			paths.source,
			`Relation "${relation}" is not a direct Semantic Relation`,
		);
	for (const [index, target] of targets.entries()) {
		const targetLemma = target.unitKind === "Lemma" ? target : target.lemma;
		if (targetLemma.language !== source.lemma.language)
			return issue(
				[...paths.targets, index, "language"],
				"A Semantic Relation target must use the source Language",
			);
		if (
			relationSpace(targetLemma.family) !==
			relationSpace(source.lemma.family)
		)
			return issue(
				[...paths.targets, index, "family"],
				"A Semantic Relation target must share the source's relation space: Lexeme and Locution relate to each other, a Saying only to Sayings, a Morpheme only to Morphemes",
			);
	}
	return relationConstraintsIssue(source, relation, targets, spec, paths);
}

/**
 * A Reading names each target once across all its Semantic Relations: twice
 * in one list says nothing more, and under two relations the claims contradict
 * each other (`synonym` and `nearSynonym`, `synonym` and `antonym`), as
 * Dumdict's `relationConflict` refuses (ADR 0011). Relations are read in
 * vocabulary order, so the later one is named. A Lemma counts by its
 * `lemmaIdentityKey`, an exact Reading by its `readingIdentityKey`, so two
 * Readings of one Lemma are two targets.
 */
function repeatedTargetIssue(
	relations: SemanticRelations,
	language: Dumling.Language,
	path: Path,
): ParsingError | undefined {
	const named = new Map<string, string>();
	const lists: Partial<
		Record<
			DirectSemanticRelation,
			readonly (Dumling.Lemma | Dumling.Reading)[]
		>
	> = relations;
	for (const relation of directRelationsFor(language)) {
		for (const [index, target] of (lists[relation] ?? []).entries()) {
			const identity =
				target.unitKind === "Lemma"
					? lemmaIdentityKey(target)
					: readingIdentityKey(target);
			const earlier = named.get(identity);
			if (earlier === undefined) {
				named.set(identity, relation);
				continue;
			}
			const unit = target.unitKind;
			return issue(
				[...path, relation, index],
				earlier === relation
					? `A Semantic Relation lists each ${unit} once: this ${unit} is already a ${relation}`
					: `A Reading relates to each ${unit} under one Semantic Relation: this ${unit} is already a ${earlier}, so it cannot also be a ${relation}`,
			);
		}
	}
	return undefined;
}

/**
 * Validates cross-aspect and cross-slot invariants on a Reading Knowledge
 * whose individual aspects have already been checked against its source,
 * without re-parsing unchanged Dumling units.
 */
export function checkKnowledgeInvariants(
	knowledge: ReadingKnowledge,
	language: Dumling.Language,
): ParsingError | undefined {
	const both = sourceAndConstituentsIssue(knowledge, ["knowledge"]);
	if (both) return both;
	if (knowledge.valency) {
		const valencyFailure = checkValencyFrameInvariants(
			knowledge.valency,
			language,
			["knowledge", "valency"],
		);
		if (valencyFailure) return valencyFailure;
	}
	if (knowledge.semanticRelations) {
		const repeated = repeatedTargetIssue(
			knowledge.semanticRelations,
			language,
			["knowledge", "semanticRelations"],
		);
		if (repeated) return repeated;
	}
	return undefined;
}

function checkRouteAspects<R extends Dumling.Reading>(
	source: R,
	knowledge: ReadingKnowledge,
): ParsingError | undefined {
	for (const aspect of Object.keys(routeAspects)) {
		if (isRouteAspect(aspect) && knowledge[aspect] !== undefined) {
			const failure = routeAspectIssue(source, aspect, [
				"knowledge",
				aspect,
			]);
			if (failure) return failure;
		}
	}
	return knowledge.locutionType
		? locutionTypeIssue(source, knowledge.locutionType, [
				"knowledge",
				"locutionType",
			])
		: undefined;
}

function contextualizeSemanticRelations<R extends Dumling.Reading>(
	source: R,
	relations: SemanticRelations,
): ParsingError | undefined {
	const specs = relationSpecsFor(source.lemma.language);
	const defaultKind: "Lemma" | "Reading" | "Any" =
		relations.targetKind === "reading"
			? "Reading"
			: relations.targetKind === "mixed"
				? "Any"
				: "Lemma";
	for (const [relation, targets] of Object.entries(relations)) {
		if (relation === "targetKind" || !Array.isArray(targets)) continue;
		const spec = specs[relation];
		const relationPath: Path = ["knowledge", "semanticRelations", relation];
		if (!spec)
			return issue(
				relationPath,
				`Relation "${relation}" is not a direct Semantic Relation`,
			);
		const targetKind = relation === "endonym" ? "Lemma" : defaultKind;
		for (const [index, target] of targets.entries()) {
			const parsed = parseRelatedUnit(source, target, targetKind, [
				...relationPath,
				index,
			]);
			if (parsed instanceof ParsingError) return parsed;
			targets[index] = parsed;
		}
		const constraintFailure = relationConstraintsIssue(
			source,
			relation,
			targets as readonly (Dumling.Lemma | Dumling.Reading)[],
			spec,
			{ source: relationPath, targets: relationPath },
		);
		if (constraintFailure) return constraintFailure;
	}
	return repeatedTargetIssue(relations, source.lemma.language, [
		"knowledge",
		"semanticRelations",
	]);
}

export function contextualizeKnowledge<R extends Dumling.Reading>(
	source: R,
	knowledge: ReadingKnowledge,
): ReadingKnowledge | ParsingError {
	const result = structuredClone(knowledge);
	const routeFailure = checkRouteAspects(source, result);
	if (routeFailure) return routeFailure;
	if (result.source) {
		const link = parseSourceLink(source, result.source, [
			"knowledge",
			"source",
		]);
		if (link instanceof ParsingError) return link;
		result.source = link;
	}
	if (result.breakdown) {
		const breakdown = parseBreakdown(source, result.breakdown, [
			"knowledge",
			"breakdown",
		]);
		if (breakdown instanceof ParsingError) return breakdown;
		result.breakdown = breakdown;
	}
	const both = sourceAndConstituentsIssue(result, ["knowledge"]);
	if (both) return both;
	if (result.valency) {
		const frame = parseValencyFrame(source, result.valency, [
			"knowledge",
			"valency",
		]);
		if (frame instanceof ParsingError) return frame;
		result.valency = frame;
	}
	if (result.semanticRelations) {
		const relationsFailure = contextualizeSemanticRelations(
			source,
			result.semanticRelations,
		);
		if (relationsFailure) return relationsFailure;
	}
	return result;
}

function contextualizeValencyChange<R extends Dumling.Reading>(
	source: R,
	change: Extract<KnowledgeChange, { aspect: "valency" }>,
): KnowledgeChange | ParsingError {
	if (change.kind !== "Retract") {
		const frame = parseValencyFrame(source, change.value, [
			"change",
			"value",
		]);
		return frame instanceof ParsingError
			? frame
			: { ...change, value: frame };
	}
	if (!change.pattern) return change;
	const pattern = parseValencyPattern(source, change.pattern, [
		"change",
		"pattern",
	]);
	return pattern instanceof ParsingError ? pattern : { ...change, pattern };
}

function contextualizeRelationChange<R extends Dumling.Reading>(
	source: R,
	change: Extract<KnowledgeChange, { aspect: "semanticRelations" }>,
): KnowledgeChange | ParsingError {
	if (change.kind === "Retract") return change;
	const specs = relationSpecsFor(source.lemma.language);
	const spec = specs[change.relation];
	if (!spec)
		return issue(
			["change", "relation"],
			`Relation "${change.relation}" is not a direct Semantic Relation`,
		);
	const path = ["change", "value"];
	if (change.targetKind === "reading") {
		const readings = parseRelatedUnits(
			source,
			change.value,
			"Reading",
			path,
		);
		if (readings instanceof ParsingError) return readings;
		const failure = relationConstraintsIssue(
			source,
			change.relation,
			readings,
			spec,
			{ source: ["change", "relation"], targets: path },
		);
		return failure ?? { ...change, value: readings };
	}
	if (change.targetKind === "mixed") {
		const targets = parseRelatedUnits(source, change.value, "Any", path);
		if (targets instanceof ParsingError) return targets;
		const failure = relationConstraintsIssue(
			source,
			change.relation,
			targets,
			spec,
			{ source: ["change", "relation"], targets: path },
		);
		return failure ?? { ...change, value: targets };
	}
	const values = parseRelatedUnits(source, change.value, "Lemma", path);
	if (values instanceof ParsingError) return values;
	const failure = relationConstraintsIssue(
		source,
		change.relation,
		values,
		spec,
		{ source: ["change", "relation"], targets: path },
	);
	return failure ?? { ...change, value: values };
}

function contextualizeBreakdownChange<R extends Dumling.Reading>(
	source: R,
	change: Extract<KnowledgeChange, { aspect: "breakdown" }>,
): KnowledgeChange | ParsingError {
	if (change.kind === "Retract") return change;
	const pieces = parseBreakdownPieces(source, change.part, change.value, [
		"change",
		"value",
	]);
	if (pieces instanceof ParsingError) return pieces;
	if (change.headPieceIndex !== undefined) {
		if (change.part !== "constituents") {
			return issue(
				["change", "headPieceIndex"],
				"headPieceIndex applies only to breakdown constituents",
			);
		}
		const headIssue = checkHeadPieceIndex(change.headPieceIndex, pieces, [
			"change",
			"headPieceIndex",
		]);
		if (headIssue) return headIssue;
	}
	return { ...change, value: pieces };
}

export function contextualizeChange<R extends Dumling.Reading>(
	source: R,
	change: KnowledgeChange,
): KnowledgeChange | ParsingError {
	switch (change.aspect) {
		case "locutionType":
		case "sayingType":
		case "formulaRole": {
			if (change.kind === "Retract") return change;
			const failure = routeAspectIssue(source, change.aspect, [
				"change",
				"aspect",
			]);
			if (failure) return failure;
			if (change.aspect === "locutionType") {
				const typeFailure = locutionTypeIssue(source, change.value, [
					"change",
					"value",
				]);
				if (typeFailure) return typeFailure;
			}
			return change;
		}
		case "source": {
			if (change.kind === "Retract") return change;
			const link = parseSourceLink(source, change.value, [
				"change",
				"value",
			]);
			return link instanceof ParsingError
				? link
				: { ...change, value: link };
		}
		case "breakdown":
			return contextualizeBreakdownChange(source, change);
		case "valency":
			return contextualizeValencyChange(source, change);
		case "semanticRelations":
			return contextualizeRelationChange(source, change);
		default:
			return change;
	}
}
