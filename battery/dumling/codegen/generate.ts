import { fileURLToPath } from "node:url";
import { defineCodegen, formatTypeScript, runCodegenCommand } from "codegen";
import {
	compileZodValidationArtifacts,
	emitLinkedValidationRegistry,
} from "common-utils/validation-compiler";
import { UnitKindSchema } from "../src/schemas/unit-parts.js";
import { mergeEncodedValidationArtifacts } from "../src/validation/merge-artifacts.js";
import { inflectionalVocabulary } from "./inflectional-vocabulary.js";
import { registrations } from "./operations.js";
import { loadRoutes } from "./routes.js";
import {
	buildLanguageUnits,
	buildUnitParts,
	buildUnitsIndex,
	collectRouteDomains,
	type LanguageUnitMetadata,
} from "./unit-types.js";

const kinds = UnitKindSchema.options;
const routes = await loadRoutes();
const languages = [
	...new Set(routes.map((route) => route.language)),
].toSorted();
// Every Dumling operation keeps its input's structural type.
const typePreservingOperations = registrations.map(({ name }) => name);
const { families, allKinds, familyKinds } = collectRouteDomains(routes);
const unitParts = buildUnitParts({
	kinds,
	families,
	allKinds,
	familyKinds,
	typePreservingOperations,
});

const languageOutputs: Record<string, string> = {};
const languageEncodedArtifacts: (readonly [string, string])[] = [];
const languageMeta = new Map<string, LanguageUnitMetadata>();

for (const language of languages) {
	const languageRoutes = routes.filter(
		(route) => route.language === language,
	);
	const languageSchemas = Object.fromEntries(
		languageRoutes.flatMap((route) =>
			kinds.map((kind) => [`${kind}/${route.key}`, route.schemas[kind]]),
		),
	);
	const languageCompiled = compileZodValidationArtifacts({
		schemas: languageSchemas,
		operations: registrations,
	});
	const encodedLanguageValidation = JSON.stringify(languageCompiled);
	languageEncodedArtifacts.push([language, encodedLanguageValidation]);

	const languageUnits = buildLanguageUnits({
		language,
		languageRoutes,
		kinds,
		families,
		allKinds,
		familyKinds,
		languageCompiled,
		externalParts: unitParts.externalParts,
		externalShapes: unitParts.externalShapes,
		typePreservingOperations,
	});
	languageMeta.set(language, languageUnits.metadata);
	languageOutputs[`languages/${language}/units.ts`] = languageUnits.source;
	languageOutputs[`languages/${language}/inflectional-features.ts`] =
		`// Generated from canonical Zod unit schemas. Run bun run generate.\nexport const inflectionalFeatures: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = ${JSON.stringify(
			Object.fromEntries(
				languageRoutes.flatMap((route) => {
					const bag: unknown = route.bag.shape.inflectional;
					return bag === undefined
						? []
						: [[route.key, inflectionalVocabulary(bag)]];
				}),
			),
		)};\n`;
	languageOutputs[`languages/${language}/validation.ts`] =
		`// Generated from canonical Zod schemas. Run bun run generate.\nexport const encodedValidation: string = ${JSON.stringify(encodedLanguageValidation)};\n`;
	languageOutputs[`languages/${language}/linked-validation.ts`] =
		emitLinkedValidationRegistry([
			{ owner: `dumling/${language}`, registry: languageCompiled },
		]);
}

const mergedEncodedValidation = mergeEncodedValidationArtifacts(
	languageEncodedArtifacts,
);
const mergedValidation = JSON.parse(mergedEncodedValidation);

const needsNoFamilyGrid = languages.some((language) => {
	const meta = languageMeta.get(language);
	return !meta?.hasLemmaSyncretism || !meta?.hasSurfaceSyncretism;
});
const types = buildUnitsIndex({
	languages,
	routes,
	kinds,
	families,
	languageMeta,
	needsNoFamilyGrid,
});

const inflectionalImports = languages
	.map(
		(language) =>
			`import { inflectionalFeatures as ${language}InflectionalFeatures } from "./languages/${language}/inflectional-features.js";`,
	)
	.join("\n");
const inflectionalSpreads = languages
	.map((language) => `...${language}InflectionalFeatures,`)
	.join("\n");

const validationImports = languages
	.map(
		(language) =>
			`import { encodedValidation as ${language}EncodedValidation } from "./languages/${language}/validation.js";`,
	)
	.join("\n");
const validationEntries = languages
	.map(
		(language) =>
			`[${JSON.stringify(language)}, ${language}EncodedValidation],`,
	)
	.join("\n");

const outputs = {
	...languageOutputs,
	"linked-validation.ts": emitLinkedValidationRegistry([
		{ owner: "dumling", registry: mergedValidation },
	]),
	"unit-parts.ts": unitParts.emitSource(needsNoFamilyGrid),
	"units.ts": types,
	"inflectional-features.ts": `// Generated from canonical Zod unit schemas. Run bun run generate.\n${inflectionalImports}\n/**\n * Each inflecting route's inflectional bag as plain data: every feature it\n * may mark and every value it may mark it with, over all of the bag's\n * branches. A route whose Surfaces don't inflect is absent.\n */\nexport const inflectionalFeatures: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {\n${inflectionalSpreads}\n};\n`,
	"validation.ts": `// Generated from canonical Zod schemas. Run bun run generate.\nimport { mergeEncodedValidationArtifacts } from "../validation/merge-artifacts.js";\n${validationImports}\nexport const encodedValidation: string = mergeEncodedValidationArtifacts([\n${validationEntries}\n]);\n`,
	...Object.fromEntries(
		routes.map((route) => [
			`schemas/${route.modulePath.replace(/\.js$/, ".ts")}`,
			`// Generated concrete schemas. Run bun run generate.\nimport type {Assert} from "common-utils";\nimport type {z} from "zod";\nimport {${route.exportName} as featureBags} from "../../../../schemas/concrete-language/${route.modulePath}";\nimport type {IsUniversalFeatureBags} from "../../../../schemas/universal/features/catalog.js";\nimport {${route.language}RoutePolicy as routePolicy} from "../../../../schemas/concrete-language/${route.language}/route-policy.js";\nimport {buildUnitSchemas} from "../../../../schemas/units.js";\n// The route's Feature Bags draw only on the Feature Pool (system ADR 0032).\nexport type _InFeaturePool=Assert<IsUniversalFeatureBags<z.infer<typeof featureBags>>>;\nconst schemas=buildUnitSchemas(routePolicy,${JSON.stringify({ language: route.language, family: route.family, kind: route.kind })},featureBags.shape.core,${Object.hasOwn(route.bag.shape, "inflectional") ? "featureBags.shape.inflectional" : "undefined"});\nexport const lemmaSchema=schemas.Lemma;\nexport const surfaceSchema=schemas.Surface;\nexport const readingSchema=schemas.Reading;\nexport const attestationSchema=schemas.Attestation;\n`,
		]),
	),
};
// The `dumling/codegen` route manifest: every route as plain data, so sibling
// generators enumerate routes without reading this package's file tree.
const manifest = `// Generated from Dumling's concrete-language schemas. Run bun run generate.\nexport const routes=[${routes.map((route) => JSON.stringify({ language: route.language, family: route.family, kind: route.kind, schemaPath: route.modulePath.replace(/\.js$/, "") })).join(",")}] as const;\n`;
const roots = {
	generated: new URL("../src/generated/", import.meta.url),
	manifest: new URL("generated/", import.meta.url),
};
const emitted: { target: keyof typeof roots; path: string; source: string }[] =
	[
		...Object.entries(outputs).map(([path, source]) => ({
			target: "generated" as const,
			path,
			source,
		})),
		{ target: "manifest", path: "routes.ts", source: manifest },
	];
const recipe = defineCodegen({
	inputs: {},
	outputs: {
		generated: {
			root: fileURLToPath(roots.generated),
			// Ownership retires the schema module of a removed route.
			ownership: {
				manifest: fileURLToPath(
					new URL("src-generated.ownership.json", roots.manifest),
				),
			},
		},
		manifest: { root: fileURLToPath(roots.manifest) },
	},
	build: () =>
		Promise.all(
			emitted.map(async ({ target, path, source }) => ({
				id: `${target}/${path}`,
				to: { target, path },
				content: await formatTypeScript(
					source,
					new URL(path, roots[target]),
				),
				provenance: [],
				meta: null,
			})),
		),
});
await runCodegenCommand(recipe, { label: "Dumling" });
