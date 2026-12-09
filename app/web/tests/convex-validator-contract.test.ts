import { expect, test } from "bun:test";
import type { GenericValidator } from "convex/values";
import { directSemanticRelationValues } from "dumrel";

const semanticRelationValues = [
	...directSemanticRelationValues,
	"hyponym",
	"meronym",
	"exonym",
];
const enabledSegmentationLanguageValues = ["de", "en", "he", "nl"];
const grammaticalResolutionLanguageValues = ["de", "nl", "he"];
const segmentKindValues = [
	"ResolvableText",
	"OpaqueText",
	"Whitespace",
	"Punctuation",
];
const memberOrthographyValues = ["Standard", "Typo", "Fused", "Shorthand"];
const realizationCoverageValues = ["Full", "Partial"];
const surfaceSpellingKinds = ["Canonical", "Variant"];

import {
	presentedAttestationValidator,
	presentedFeatureSetValidator,
	presentedLemmaValidator,
	presentedSurfaceValidator,
	presentLemma,
} from "../convex/model/presentedDumling";
import {
	dictionaryPlanValidator,
	dumdictPlannedChangeValidator,
	grundformValidator,
	knowledgeSettingsValidator,
	languageValidator,
	orthographyValidator,
	realizationCoverageValidator,
	reusableAttestationValidator,
	segmentInputValidator,
	segmentKindValidator,
	semanticRelationValidator,
	supportedTargetLanguageValidator,
	surfaceSpellingValidator,
	unresolvedClickCommitValidator,
} from "../convex/model/validators";
import { readingNoteValidator } from "../convex/modules/notes/readingNote";
import { routeNoteValidator } from "../convex/modules/notes/routeNotes";
import { shadowNoteValidator } from "../convex/modules/notes/shadowNote";
import { get as getRouteNote } from "../convex/routeNotes";
import { exportedArgs, validatorJson } from "./support/convexRuntimeExports";

function fieldType(validator: GenericValidator, field: string): unknown {
	const json = validatorJson(validator) as {
		value: Record<string, { fieldType: unknown }>;
	};
	return json.value[field]?.fieldType ?? {};
}

function literalValues(validator: GenericValidator): unknown[] {
	const json = validatorJson(validator) as {
		type?: string;
		value?: unknown | Array<{ type?: string; value?: unknown }>;
	};
	if (json.type === "literal") return [json.value];
	if (json.type !== "union" || !Array.isArray(json.value)) return [];
	return json.value.flatMap((member) =>
		member.type === "literal" ? [member.value] : [],
	);
}

/** The `kind` literal of each object branch of a union validator. */
function objectKinds(validator: GenericValidator): unknown[] {
	const json = validatorJson(validator) as {
		type?: string;
		value?: Array<{
			type?: string;
			value?: Record<string, { fieldType?: { value?: unknown } }>;
		}>;
	};
	if (json.type !== "union" || !Array.isArray(json.value)) return [];
	return json.value.flatMap((member) =>
		member.type === "object" ? [member.value?.kind?.fieldType?.value] : [],
	);
}

test("Dumdict plans validate a discriminated change union", () => {
	const changes = fieldType(dictionaryPlanValidator, "changes") as {
		type?: string;
		value?: { type?: string };
	};
	expect(changes.type).toBe("array");
	expect(changes.value?.type).toBe("union");
});

test("Convex validators describe compact storage contracts", () => {
	expect(literalValues(languageValidator)).toEqual(
		enabledSegmentationLanguageValues,
	);
	expect(literalValues(supportedTargetLanguageValidator)).toEqual(
		grammaticalResolutionLanguageValues,
	);
	expect(literalValues(segmentKindValidator)).toEqual(segmentKindValues);
	expect(literalValues(orthographyValidator)).toEqual(
		memberOrthographyValues,
	);
	expect(literalValues(realizationCoverageValidator)).toEqual(
		realizationCoverageValues,
	);
	expect(objectKinds(surfaceSpellingValidator)).toEqual(surfaceSpellingKinds);
	expect((validatorJson(grundformValidator) as { type?: string }).type).toBe(
		"union",
	);
	expect(fieldType(segmentInputValidator, "kind")).toEqual(
		validatorJson(segmentKindValidator),
	);
	expect(fieldType(segmentInputValidator, "text")).toEqual({
		type: "string",
	});
	expect(literalValues(semanticRelationValidator)).toEqual(
		semanticRelationValues,
	);
	expect(fieldType(knowledgeSettingsValidator, "semanticRelations")).toEqual({
		type: "record",
		keys: { type: "string" },
		values: { fieldType: { type: "boolean" }, optional: false },
	});
});

test("Presented Dumling validators cover the exact stable presentation branches", () => {
	const featureJson = validatorJson(presentedFeatureSetValidator) as {
		type: string;
		keys: Record<string, unknown>;
	};
	expect(featureJson.type).toBe("record");
	expect(featureJson.keys).toEqual({ type: "string" });
	const projected = presentLemma({
		unitKind: "Lemma",
		language: "de",
		canonicalForm: "Bank",
		family: "Lexeme",
		kind: "NOUN",
		coreFeatures: { gender: "Fem" },
	});
	expect(Object.keys(projected.coreFeatures)).toEqual(["gender"]);

	expect(fieldType(presentedLemmaValidator, "coreFeatures")).toEqual(
		validatorJson(presentedFeatureSetValidator),
	);
	const surfaceFeatures = fieldType(
		presentedSurfaceValidator,
		"surfaceFeatures",
	) as {
		type?: string;
		value?: Record<string, { optional?: boolean }>;
	};
	expect(surfaceFeatures.type).toBe("object");
	expect(Object.keys(surfaceFeatures.value ?? {})).toEqual([
		"historicalStatus",
	]);
	expect(surfaceFeatures.value?.historicalStatus?.optional).not.toBe(true);
	expect(fieldType(presentedSurfaceValidator, "lemma")).toEqual(
		validatorJson(presentedLemmaValidator),
	);
	expect(
		fieldType(presentedSurfaceValidator, "inflectionalFeatures"),
	).toEqual(validatorJson(presentedFeatureSetValidator));
	expect(fieldType(presentedAttestationValidator, "surface")).toEqual(
		validatorJson(presentedSurfaceValidator),
	);
});

test("Note validators expose five exact kinds and keep presented entities nested", () => {
	const routeUnion = validatorJson(routeNoteValidator) as {
		type: string;
		value: Array<{
			type: string;
			value: Record<
				string,
				{
					optional?: boolean;
					fieldType: { type?: string; value?: unknown };
				}
			>;
		}>;
	};
	expect(routeUnion.type).toBe("union");
	expect(routeUnion.value).toHaveLength(3);
	expect(fieldType(readingNoteValidator, "kind")).toEqual({
		type: "literal",
		value: "Reading",
	});
	expect(fieldType(shadowNoteValidator, "kind")).toEqual({
		type: "literal",
		value: "Shadow",
	});
	const duplicatedEntityFields = {
		Attestation: ["members", "realizationCoverage", "surface"],
		Surface: [
			"language",
			"normalizedSurface",
			"spelling",
			"surfaceKind",
			"surfaceFeatures",
			"inflectionalFeatures",
			"lemma",
		],
		Lemma: [
			"language",
			"canonicalForm",
			"family",
			"lemmaKind",
			"coreFeatures",
		],
	} as const;
	const variantsByKind = new Map(
		routeUnion.value.map((variant) => [
			variant.value.kind?.fieldType.value as string,
			variant,
		]),
	);
	expect([...variantsByKind.keys()]).toEqual([
		"Attestation",
		"Surface",
		"Lemma",
	]);
	for (const [noteKind, variant] of variantsByKind) {
		expect(variant.type).toBe("object");
		if (noteKind === "Surface") {
			expect(variant.value.presented).toBeUndefined();
			expect(variant.value.analyses?.fieldType.type).toBe("array");
		} else {
			expect(variant.value.presented?.optional).not.toBe(true);
			expect(variant.value.presented?.fieldType.type).toBe("object");
		}
		for (const field of duplicatedEntityFields[
			noteKind as keyof typeof duplicatedEntityFields
		]) {
			expect(variant.value[field]).toBeUndefined();
		}
	}
});

test("Route Note query locators retain table-specific Convex IDs", () => {
	const args = exportedArgs(getRouteNote);
	expect(args).toContain('"attestationId"');
	expect(args).toContain('"tableName":"attestations"');
	expect(args).toContain('"lemmaId"');
	expect(args).toContain('"tableName":"lemmas"');
	expect(args).toContain('"activeAnalysisKey"');
	expect(args).toContain('"tableName":"surfaces"');
});

test("the persistence adapter does not load exhaustive domain schemas", async () => {
	const storageSources = await Promise.all(
		[
			"../convex/model/validators.ts",
			"../convex/model/readingKnowledge.ts",
			"../convex/model/dumdictTransaction.ts",
			"../convex/dumdictStorage/contextRequest.ts",
			"../convex/dumdictStorage/dictionaryPlan.ts",
			"../convex/dumdictStorage/queries.ts",
			"../convex/dumdictStorage/storage.ts",
			"../convex/dumdictStorage/transaction.ts",
			"../convex/persistence.ts",
		].map((path) => Bun.file(new URL(path, import.meta.url)).text()),
	);
	const storageSource = storageSources.join("\n");

	// Types only: storage never loads the segmenter.
	expect(storageSource).not.toMatch(/^import (?!type )[^;]*from "dumgen"/mu);
	expect(storageSource).not.toContain('from "dumdict/schema"');
	expect(storageSource).not.toContain('from "dumdict"');
	expect(storageSource).not.toContain("zodOutputToConvex");
});

test("operational application modules use package-owned lightweight parsers", async () => {
	const operationalSources = await Promise.all(
		[
			"../convex/modules/notes/projections.ts",
			"../convex/modules/notes/relations.ts",
			"../convex/orchestration.ts",
			"../server/linguisticOrchestration.ts",
		].map((path) => Bun.file(new URL(path, import.meta.url)).text()),
	);
	const operationalSource = operationalSources.join("\n");

	expect(operationalSource).not.toMatch(
		/from ["'](?:dumdict|dumgen|dumling|dumrel)\/(?:schema|dangerously-heavy-schema-tree|model-authoring)["']/u,
	);
});

test("Dumdict's Convex envelope stays compact", () => {
	expect(
		JSON.stringify(validatorJson(dumdictPlannedChangeValidator)).length,
	).toBeLessThan(10_000);
});

test("persistence result validators retain table-specific Convex IDs", () => {
	expect(fieldType(reusableAttestationValidator, "attestationId")).toEqual({
		type: "id",
		tableName: "attestations",
	});
	expect(fieldType(unresolvedClickCommitValidator, "encounterId")).toEqual({
		type: "id",
		tableName: "visitorEncounters",
	});
});

test("Dumgen's segmenter runs without package-relative file I/O", async () => {
	const child = Bun.spawn(
		[
			process.execPath,
			"-e",
			`
 const original = process.getBuiltinModule.bind(process);
 process.getBuiltinModule = id => id === "node:fs" ? {...original(id), readFileSync() {throw Error("filesystem unavailable");}} : original(id);
 const {DumgenLive, JevTransport, LunaTransport, operations} = await import("dumgen");
 const {provide, runPromise} = await import("effect/Effect");
 const dumgen = DumgenLive({jev: JevTransport.fromAsk(async () => {throw Error("controlled provider failure");}), luna: LunaTransport.fromAsk(async () => {throw Error("segmentation asked Luna");})});
 const text = await runPromise(provide(operations.segment.inUnits({language: "de", paragraphs: [{sentences: ["Die Banken sind geöffnet."]}]}), dumgen));
 if (!text.paragraphs[0]?.sentences[0]?.failed) throw Error("Expected the controlled failure's mark");
 `,
		],
		{
			cwd: new URL("..", import.meta.url).pathname,
			stdout: "pipe",
			stderr: "pipe",
		},
	);
	const [code, stderr] = await Promise.all([
		child.exited,
		new Response(child.stderr).text(),
	]);
	expect(stderr).toBe("");
	expect(code).toBe(0);
});
