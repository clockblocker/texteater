import type { z } from "zod";
import type { SourceRoute } from "../codegen/routes.js";

interface Shape {
	anyOf?: Shape[];
	const?: unknown;
	enum?: unknown[];
	items?: Shape;
	properties?: Record<string, Shape>;
	type?: string;
}

const verbalRoutes = new Set([
	"de/Lexeme/VERB",
	"de/Lexeme/AUX",
	"de/Locution/VERB",
	"nl/Lexeme/VERB",
	"nl/Lexeme/AUX",
	"nl/Locution/VERB",
]);
const closedPronRoutes = new Set(["de/Lexeme/PRON", "nl/Lexeme/PRON"]);
const closedDetRoutes = new Set(["de/Lexeme/DET", "nl/Lexeme/DET"]);
const closedPartRoutes = new Set(["de/Lexeme/PART", "nl/Lexeme/PART"]);
const closedLocutionRoutes = new Set([
	"de/Locution/DET",
	"de/Locution/PRON",
	"nl/Locution/DET",
	"nl/Locution/PRON",
]);
const genderSurfaceRoutes = new Set([
	"de/Lexeme/NOUN",
	"de/Lexeme/PROPN",
	"nl/Lexeme/PROPN",
]);
const articleOwnerRoutes = new Set([
	...["de", "en", "nl"].flatMap((language) =>
		["NOUN", "PROPN", "ADJ", "NUM", "PRON"].map(
			(kind) => `${language}/Lexeme/${kind}`,
		),
	),
	"he/Lexeme/NOUN",
	"he/Lexeme/PROPN",
	"he/Lexeme/ADJ",
]);
const valencyRoutes = new Set([
	"de/Lexeme/ADP",
	"de/Locution/ADP",
	"de/Lexeme/ADJ",
	"de/Lexeme/NOUN",
	"de/Locution/ADJ",
	"de/Locution/NOUN",
	"nl/Lexeme/ADJ",
	"nl/Lexeme/NOUN",
	"nl/Locution/ADJ",
	"nl/Locution/NOUN",
]);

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

function normalizeFixtureSample(
	route: SourceRoute,
	sample: { core: Record<string, unknown> },
) {
	if (closedPronRoutes.has(route.key))
		sample.core = Object.fromEntries(
			Object.keys(sample.core).map((key) => [key, null]),
		);
	// A Foreign unit's source language is an ISO 639 code (ADR 0045).
	if (route.family === "Foreign") sample.core.sourceLang = "en";
	// The first German/Dutch number value is plural, whose agreement has no gender.
	if (closedDetRoutes.has(route.key)) sample.core.gender = null;
	// A German/Dutch PART names exactly one type (partType Inf here).
	if (closedPartRoutes.has(route.key)) sample.core.polarity = null;
}

function normalizeFixtureInflectional(
	route: SourceRoute,
	inflectional: Record<string, unknown>,
) {
	if (closedLocutionRoutes.has(route.key))
		Object.assign(inflectional, { gender: null });
	if (closedDetRoutes.has(route.key) || closedPronRoutes.has(route.key))
		Object.assign(inflectional, {
			...(route.key === "de/Lexeme/DET" ? { case: null } : {}),
			gender: null,
			number: null,
		});
	if (closedPronRoutes.has(route.key))
		Object.assign(inflectional, {
			"gender[psor]": null,
			"number[psor]": null,
		});
	if (genderSurfaceRoutes.has(route.key))
		Object.assign(inflectional, { gender: null });
	if (verbalRoutes.has(route.key))
		Object.assign(inflectional, { expletive: null });
}

export function unitFixtures(route: SourceRoute, zod: typeof z) {
	const sample = example(zod.toJSONSchema(route.bag) as Shape) as {
		core: Record<string, unknown>;
	};
	normalizeFixtureSample(route, sample);
	const bag = route.bag.parse(sample);
	if (bag.inflectional)
		normalizeFixtureInflectional(
			route,
			bag.inflectional as Record<string, unknown>,
		);
	const verbal = verbalRoutes.has(route.key);
	const Lemma = {
		unitKind: "Lemma",
		language: route.language,
		family: route.family,
		kind: route.kind,
		canonicalForm: "example",
		coreFeatures: bag.core,
	};
	const Surface = {
		unitKind: "Surface",
		language: route.language,
		lemma: Lemma,
		normalizedSurface: "example",
		spelling: { kind: "Canonical" },
		surfaceFeatures: null,
		...(Object.hasOwn(bag, "inflectional")
			? { inflectionalFeatures: bag.inflectional }
			: {}),
	};
	// A Foreign Reading is its Lemma alone (ADR 0045).
	const Reading = {
		unitKind: "Reading",
		lemma: Lemma,
		...(route.family === "Foreign" ? {} : { emojiDescription: "🏠" }),
	};
	const Attestation = {
		unitKind: "Attestation",
		...(verbal ? { expletiveEvidence: null, valencyEvidence: [] } : {}),
		...(valencyRoutes.has(route.key) ? { valencyEvidence: [] } : {}),
		surface: Surface,
		members: [{ attested: "example", orthography: "Standard" }],
		realizationCoverage: "Full",
		...(articleOwnerRoutes.has(route.key) ? { articleEvidence: null } : {}),
	};
	return { Lemma, Surface, Reading, Attestation };
}
