import type * as Dumling from "dumling/types";
import type { RelationSpec } from "./languages/pack.js";
import { dumrelLanguagePacks } from "./languages/registry.js";
import type { DirectSemanticRelation } from "./types.js";
import { directSemanticRelationValues } from "./vocabulary.js";

export type RelationSpecMap = { readonly [name: string]: RelationSpec };

/**
 * Universal direct Semantic Relations shared across every language (ADR 0011,
 * ADR 0012, #1395). Language packs may extend this set via `pack.relations`.
 */
export const universalRelationSpecs: {
	readonly [K in DirectSemanticRelation]: RelationSpec;
} = {
	synonym: { inverse: "synonym", substituteThroughSynonyms: true },
	nearSynonym: { inverse: "nearSynonym", substituteThroughSynonyms: false },
	antonym: { inverse: "antonym", substituteThroughSynonyms: true },
	nearAntonym: { inverse: "nearAntonym", substituteThroughSynonyms: false },
	hypernym: { inverse: "hyponym", substituteThroughSynonyms: true },
	holonym: { inverse: "meronym", substituteThroughSynonyms: true },
	endonym: {
		inverse: "exonym",
		substituteThroughSynonyms: true,
		allowedFamilies: ["Lexeme"],
		allowedSourceKinds: ["PROPN"],
		allowedTargetKinds: ["PROPN"],
	},
};

/** Universal 10 relation display/projection ranks (0..9); language-pack relations sort after them. */
const universalRelationOrder: readonly string[] = [
	"synonym",
	"nearSynonym",
	"antonym",
	"nearAntonym",
	"hypernym",
	"hyponym",
	"meronym",
	"holonym",
	"endonym",
	"exonym",
];

/**
 * Enforces relation-registry invariants (#1395):
 * - Relation and non-null inverse names are non-empty.
 * - Any many-to-one inverse (targeted by >= 2 direct relations, such as
 *   Japanese `honorific` + `humble` → `neutral`) is strictly projection-only
 *   and may never also be registered as a direct stored relation.
 */
export function validateRelationSpecs(specs: RelationSpecMap): void {
	const inverseSources = new Map<string, string[]>();
	for (const [name, spec] of Object.entries(specs)) {
		if (name.trim().length === 0)
			throw new Error("Direct Semantic Relation name must be non-empty.");
		if (spec.inverse !== null) {
			if (spec.inverse.trim().length === 0)
				throw new Error(
					`Inverse relation name for "${name}" must be non-empty or null.`,
				);
			const sources = inverseSources.get(spec.inverse);
			if (sources) sources.push(name);
			else inverseSources.set(spec.inverse, [name]);
		}
	}
	for (const [inverse, sources] of inverseSources.entries()) {
		if (sources.length >= 2 && Object.hasOwn(specs, inverse)) {
			throw new Error(
				`Many-to-one inverse "${inverse}" (from ${sources.join(", ")}) must be projection-only and cannot be registered as a direct relation.`,
			);
		}
	}
}

function packRelations(
	language: Dumling.Language,
): RelationSpecMap | undefined {
	const pack = dumrelLanguagePacks[language];
	return "relations" in pack ? pack.relations : undefined;
}

const specsByLanguage = new Map<Dumling.Language, RelationSpecMap>();
const directByLanguage = new Map<
	Dumling.Language,
	readonly DirectSemanticRelation[]
>();

for (const language of Object.keys(dumrelLanguagePacks) as Dumling.Language[]) {
	const extra = packRelations(language);
	const merged: RelationSpecMap = extra
		? { ...universalRelationSpecs, ...extra }
		: universalRelationSpecs;
	validateRelationSpecs(merged);
	specsByLanguage.set(language, merged);
	const keys = Object.keys(merged) as DirectSemanticRelation[];
	directByLanguage.set(language, keys);
}

/**
 * Resolves the active direct `RelationSpec` registry for `language`, optionally
 * extended with custom `extra` specs (validated for registry invariants).
 */
export function relationSpecsFor(
	language: Dumling.Language,
	extra?: RelationSpecMap,
): RelationSpecMap {
	const base = specsByLanguage.get(language) ?? universalRelationSpecs;
	if (!extra) return base;
	const merged: RelationSpecMap = { ...base, ...extra };
	validateRelationSpecs(merged);
	return merged;
}

/**
 * The canonical direct Semantic Relations a Reading of `language` may store,
 * in deterministic order (universal 7 first, then any language-pack relations).
 */
export function directRelationsFor(
	language: Dumling.Language,
): readonly DirectSemanticRelation[] {
	return directByLanguage.get(language) ?? directSemanticRelationValues;
}

/**
 * Deterministic relation sort rank map: universal 10 relations occupy `0..9`,
 * followed by language-pack direct relations and their non-null inverses in
 * declared order.
 */
export function buildRelationOrder(
	specs: RelationSpecMap,
): ReadonlyMap<string, number> {
	const ranks = new Map<string, number>();
	for (const [index, name] of universalRelationOrder.entries())
		ranks.set(name, index);
	let next = universalRelationOrder.length;
	for (const [name, spec] of Object.entries(specs)) {
		if (!ranks.has(name)) ranks.set(name, next++);
		if (spec.inverse !== null && !ranks.has(spec.inverse))
			ranks.set(spec.inverse, next++);
	}
	return ranks;
}

/**
 * Whether an edge of `relation` (direct or projected inverse) substitutes across
 * exact-synonym components. A projected inverse substitutes only when every
 * direct relation inverting to it enables `substituteThroughSynonyms`.
 */
export function canSubstituteRelation(
	relation: string,
	specs: RelationSpecMap,
): boolean {
	const direct = specs[relation];
	if (direct !== undefined) return direct.substituteThroughSynonyms;
	let matched = false;
	for (const spec of Object.values(specs)) {
		if (spec.inverse !== relation) continue;
		matched = true;
		if (!spec.substituteThroughSynonyms) return false;
	}
	return matched;
}
