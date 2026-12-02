import { expect } from "bun:test";
import { parseUnit } from "dumling";
import { dumlingRoutes } from "dumling/codegen";
import type * as Dumling from "dumling/types";
import { z } from "zod";
import { GrundformAssessmentError } from "../src/grundform/result.js";
import { checkIfGrundform } from "../src/inventories.js";

export type Surface = Dumling.Surface;
type Bag = Record<string, unknown>;
interface Shape {
	anyOf?: Shape[];
	const?: unknown;
	enum?: unknown[];
	items?: Shape;
	properties?: Record<string, Shape>;
	type?: string;
}
/** The first value a JSON Schema allows, preferring a non-null one. */
function example(shape: Shape): unknown {
	if (shape.anyOf)
		return example(
			shape.anyOf.find((option) => option.type !== "null") ??
				shape.anyOf[0] ??
				{},
		);
	if ("const" in shape) return shape.const;
	if (shape.enum) return shape.enum[0];
	if (shape.type === "object")
		return Object.fromEntries(
			Object.entries(shape.properties ?? {}).map(([key, value]) => [
				key,
				example(value),
			]),
		);
	if (shape.type === "array") return [example(shape.items ?? {})];
	if (shape.type === "null") return null;
	if (shape.type === "boolean") return true;
	if (shape.type === "number" || shape.type === "integer") return 1;
	return "example";
}
const closedPronKeys = new Set(["de/Lexeme/PRON", "nl/Lexeme/PRON"]);
const closedDetKeys = new Set(["de/Lexeme/DET", "nl/Lexeme/DET"]);
const closedPartKeys = new Set(["de/Lexeme/PART", "nl/Lexeme/PART"]);
const closedLocutionKeys = new Set([
	"de/Locution/DET",
	"de/Locution/PRON",
	"nl/Locution/DET",
	"nl/Locution/PRON",
]);
const surfaceGenderKeys = new Set([
	"de/Lexeme/NOUN",
	"de/Lexeme/PROPN",
	"nl/Lexeme/PROPN",
]);
const verbalKeys = new Set([
	"de/Lexeme/VERB",
	"de/Lexeme/AUX",
	"de/Locution/VERB",
	"nl/Lexeme/VERB",
	"nl/Lexeme/AUX",
	"nl/Locution/VERB",
]);

function normalizeExampleInflectional(key: string, inflectional: Bag) {
	if (closedLocutionKeys.has(key)) inflectional.gender = null;
	if (closedDetKeys.has(key) || closedPronKeys.has(key))
		Object.assign(inflectional, {
			...(key === "de/Lexeme/DET" ? { case: null } : {}),
			gender: null,
			number: null,
		});
	if (closedPronKeys.has(key))
		Object.assign(inflectional, {
			"gender[psor]": null,
			"number[psor]": null,
		});
	if (surfaceGenderKeys.has(key)) inflectional.gender = null;
	if (verbalKeys.has(key)) inflectional.expletive = null;
}

/**
 * A route's Core and inflection as its Surface schema first allows them,
 * adjusted where the first values break a cross-feature check.
 */
function exampleBags(key: string, surfaceSchema: z.ZodType) {
	const shape = z.toJSONSchema(surfaceSchema, {
		io: "input",
		unrepresentable: "any",
	}) as Shape;
	const core = example(
		shape.properties?.lemma?.properties?.coreFeatures ?? {},
	) as Bag;
	const inflection = shape.properties?.inflectionalFeatures;
	const inflectional = inflection
		? (example(inflection) as Bag | null)
		: undefined;
	if (closedPronKeys.has(key))
		for (const feature of Object.keys(core)) core[feature] = null;
	// A Foreign unit's source language is an ISO 639 code (ADR 0045).
	if (key.endsWith("/Foreign/Foreign")) core.sourceLang = "en";
	// The first German/Dutch number value is plural, whose agreement has no gender.
	if (closedDetKeys.has(key)) core.gender = null;
	// A German/Dutch PART names exactly one type (partType Inf here).
	if (closedPartKeys.has(key)) core.polarity = null;
	if (inflectional) normalizeExampleInflectional(key, inflectional);
	return { core, inflectional };
}
export const routes = await Promise.all(
	dumlingRoutes.map(async ({ language, family, kind, schemaPath }) => {
		const key = `${language}/${family}/${kind}`;
		const { surfaceSchema } = (await import(
			`dumling/schema/${schemaPath}`
		)) as { surfaceSchema: z.ZodType };
		return {
			key,
			language,
			family,
			kind,
			...exampleBags(key, surfaceSchema),
		};
	}),
);
export function surface(
	key: string,
	options: {
		form?: string;
		canonical?: string;
		spelling?: Surface["spelling"];
		core?: Bag;
		features?: Bag | null;
	} = {},
): Surface {
	const route = routes.find((candidate) => candidate.key === key);
	if (!route) throw Error(key);
	const { language, family, kind, core, inflectional } = route;
	const features = "features" in options ? options.features : inflectional;
	const result = parseUnit({
		unitKind: "Surface",
		language,
		normalizedSurface: options.form ?? options.canonical ?? "example",
		spelling: options.spelling ?? { kind: "Canonical" },
		surfaceFeatures: null,
		lemma: {
			unitKind: "Lemma",
			language,
			family,
			kind,
			canonicalForm: options.canonical ?? "example",
			coreFeatures: { ...core, ...options.core },
		},
		...(inflectional === undefined
			? {}
			: {
					inflectionalFeatures:
						(key === "de/Lexeme/NOUN" ||
							key === "de/Lexeme/PROPN" ||
							key === "nl/Lexeme/PROPN") &&
						features
							? { gender: null, ...features }
							: features,
				}),
	});
	if (!result.success) throw result.error;
	if (result.chain.unitKind !== "Surface") throw Error("Expected Surface");
	return result.chain.value;
}
/** Whether Dumling accepts the Surface `surface` would build. */
export function validates(...args: Parameters<typeof surface>): boolean {
	try {
		surface(...args);
		return true;
	} catch {
		return false;
	}
}
export type VariantTags = Extract<
	Surface["spelling"],
	{ kind: "Variant" }
>["variantTags"];
export function errorOf(value: Surface) {
	const result = checkIfGrundform(value);
	if (result.success)
		throw Error(`Expected uncertainty, got ${result.value}`);
	expect(result.error).toBeInstanceOf(GrundformAssessmentError);
	return result.error;
}
export const infinitive = {
	verbForm: "Inf",
	mood: null,
	number: null,
	person: null,
	tense: null,
	voice: null,
};
