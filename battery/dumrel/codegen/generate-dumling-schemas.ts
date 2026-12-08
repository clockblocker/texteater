import { fileURLToPath } from "node:url";
import { defineCodegen, formatTypeScript, runCodegenCommand } from "codegen";
import { dumlingRoutes } from "dumling/codegen";

const imports = dumlingRoutes.map(
	(route, index) =>
		`import * as Route${index} from "dumling/schema/${route.schemaPath}";`,
);
const languages = [
	...new Set(dumlingRoutes.map((route) => route.language)),
].toSorted();
const indexedRoutes = dumlingRoutes.map((route, index) => ({
	...route,
	index,
}));
const routesFor = (language: string) =>
	indexedRoutes.filter((route) => route.language === language);
const pascal = (language: string) =>
	`${language[0]?.toUpperCase()}${language.slice(1)}`;
const routeRefs = (
	routes: readonly { readonly index: number }[],
	symbol: "lemmaSchema" | "readingSchema",
) => routes.map(({ index }) => `Route${index}.${symbol}`).join(",");
const shadowExprs = (routes: readonly { readonly index: number }[]) =>
	routes
		.map(
			({ index }) =>
				`z.strictObject({language:Route${index}.lemmaSchema.shape.language,canonicalForm:normalizedTextSchema,family:Route${index}.lemmaSchema.shape.family,kind:Route${index}.lemmaSchema.shape.kind})`,
		)
		.join(",");
// Spelled out per route: omitting canonicalForm from the union's options
// makes the checker resolve omit against every option at once.
const knowledgeRouteExprs = (routes: readonly { readonly index: number }[]) =>
	routes
		.map(
			({ index }) =>
				`z.strictObject({language:Route${index}.lemmaSchema.shape.language,family:Route${index}.lemmaSchema.shape.family,kind:Route${index}.lemmaSchema.shape.kind})`,
		)
		.join(",");
// Keyed by language so each language's complement vocabulary names its own
// ADP Lemmas.
const adpositionLemmas = () =>
	indexedRoutes
		.filter(({ family, kind }) => family === "Lexeme" && kind === "ADP")
		.map(
			({ language, index }) =>
				`${language}:Route${index}.lemmaSchema as unknown as ZodType<Dumling.Lemma<${JSON.stringify(language)},"Lexeme","ADP">>`,
		)
		.join(",");
const perLanguageOptionArrays = languages
	.map((language) => {
		const routes = routesFor(language);
		const tag = pascal(language);
		return [
			`const lemmaOptions${tag} = [${routeRefs(routes, "lemmaSchema")}];`,
			`const readingOptions${tag} = [${routeRefs(routes, "readingSchema")}];`,
			`const unitShadowOptions${tag} = [${shadowExprs(routes)}];`,
			`const knowledgeRouteOptions${tag} = [${knowledgeRouteExprs(routes)}];`,
		].join("\n");
	})
	.join("\n");
const perLanguageRecord = (
	kind: "lemma" | "reading" | "unitShadow" | "knowledgeRoute",
) =>
	languages
		.map((language) => {
			const tag = pascal(language);
			const lit = JSON.stringify(language);
			if (kind === "lemma")
				return `${language}:unionOf<Dumling.Lemma<${lit}>>(lemmaOptions${tag})`;
			if (kind === "reading")
				return `${language}:unionOf<Dumling.Reading<${lit}>>(readingOptions${tag})`;
			if (kind === "unitShadow")
				return `${language}:unionOf<UnitShadow<${lit}>>(unitShadowOptions${tag}) as UnitShadowSchema<${lit}>`;
			return `${language}:unionOf<Extract<Dumling.LemmaRoute,{language:${lit}}>>(knowledgeRouteOptions${tag})`;
		})
		.join(",");
const spreadAll = (prefix: string) =>
	languages.map((language) => `...${prefix}${pascal(language)}`).join(",");
const source = `// Generated from Dumling concrete schema exports. Run bun run generate.
import { normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import { type ZodType, z } from "zod";
${imports.join("\n")}
import type { UnitShadow } from "./types.js";
const normalizedTextSchema = z.string().overwrite(normalizeForm).min(1);
export const dumrelLanguages = [${languages.map((language) => JSON.stringify(language)).join(",")}] as const satisfies readonly Dumling.Language[];
type UnitShadowOption = z.ZodObject<{
	language: ZodType;
	canonicalForm: ZodType;
	family: ZodType;
	kind: ZodType;
}>;
export interface UnitShadowSchema<L extends Dumling.Language = Dumling.Language> extends ZodType<UnitShadow<L>> {
	readonly options: readonly UnitShadowOption[];
}
// Generated from Dumling's route catalog, so each route's schema belongs to T without evaluating 137-branch ZodObject/ZodUnion assignability.
function unionOf<T>(schemas: readonly unknown[]): ZodType<T> {
	return z.union(schemas as readonly [z.core.$ZodType, ...z.core.$ZodType[]]) as unknown as ZodType<T>;
}
${perLanguageOptionArrays}
export const lemmaSchemasByLanguage: { readonly [L in Dumling.Language]: ZodType<Dumling.Lemma<L>> } = {${perLanguageRecord("lemma")}};
export const readingSchemasByLanguage: { readonly [L in Dumling.Language]: ZodType<Dumling.Reading<L>> } = {${perLanguageRecord("reading")}};
export const unitShadowSchemasByLanguage: { readonly [L in Dumling.Language]: UnitShadowSchema<L> } = {${perLanguageRecord("unitShadow")}};
export const knowledgeRouteSchemasByLanguage: { readonly [L in Dumling.Language]: ZodType<Extract<Dumling.LemmaRoute, { language: L }>> } = {${perLanguageRecord("knowledgeRoute")}};
export const lemmaSchema: ZodType<Dumling.Lemma> = unionOf<Dumling.Lemma>([${spreadAll("lemmaOptions")}]);
export const readingSchema: ZodType<Dumling.Reading> = unionOf<Dumling.Reading>([${spreadAll("readingOptions")}]);
export const adpositionLemmaSchemas = {${adpositionLemmas()}};
export const unitShadowSchema: UnitShadowSchema = unionOf<UnitShadow>([${spreadAll("unitShadowOptions")}]) as UnitShadowSchema;
export const knowledgeRouteSchema: ZodType<Dumling.LemmaRoute> = unionOf<Dumling.LemmaRoute>([${spreadAll("knowledgeRouteOptions")}]);
`;
const generated = new URL("../src/generated/", import.meta.url);
const recipe = defineCodegen({
	inputs: {},
	outputs: { generated: { root: fileURLToPath(generated) } },
	build: async () => [
		{
			id: "dumling-schemas",
			to: { target: "generated", path: "dumling-schemas.ts" },
			content: await formatTypeScript(
				source,
				new URL("dumling-schemas.ts", generated),
			),
			provenance: [],
			meta: null,
		},
	],
});
await runCodegenCommand(recipe, { label: "Dumrel Dumling schemas" });
