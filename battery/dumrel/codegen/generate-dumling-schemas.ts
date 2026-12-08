import { fileURLToPath } from "node:url";
import { defineCodegen, formatTypeScript, runCodegenCommand } from "codegen";
import { dumlingRoutes } from "dumling/codegen";

const imports = dumlingRoutes.map(
	(route, index) =>
		`import * as Route${index} from "dumling/schema/${route.schemaPath}";`,
);
const schemas = (symbol: "lemmaSchema" | "readingSchema") =>
	dumlingRoutes.map((_, index) => `Route${index}.${symbol}`).join(",");
const shadows = () =>
	dumlingRoutes
		.map(
			(_, index) =>
				`z.strictObject({language:Route${index}.lemmaSchema.shape.language,canonicalForm:normalizedTextSchema,family:Route${index}.lemmaSchema.shape.family,kind:Route${index}.lemmaSchema.shape.kind})`,
		)
		.join(",");
// Spelled out per route: omitting canonicalForm from the union's options
// makes the checker resolve omit against every option at once.
const knowledgeRoutes = () =>
	dumlingRoutes
		.map(
			(_, index) =>
				`z.strictObject({language:Route${index}.lemmaSchema.shape.language,family:Route${index}.lemmaSchema.shape.family,kind:Route${index}.lemmaSchema.shape.kind})`,
		)
		.join(",");
// Keyed by language so each language's complement vocabulary names its own
// ADP Lemmas.
const adpositionLemmas = () =>
	dumlingRoutes
		.map((route, index) => ({ ...route, index }))
		.filter(({ family, kind }) => family === "Lexeme" && kind === "ADP")
		.map(
			({ language, index }) =>
				`${language}:Route${index}.lemmaSchema as unknown as ZodType<Dumling.Lemma<${JSON.stringify(language)},"Lexeme","ADP">>`,
		)
		.join(",");
const source = `// Generated from Dumling concrete schema exports. Run bun run generate.
import { normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import { type ZodType, z } from "zod";
${imports.join("\n")}
import type { UnitShadow } from "./types.js";
const normalizedTextSchema = z.string().overwrite(normalizeForm).min(1);
export type UnitShadowOption = z.ZodObject<{
	language: ZodType;
	canonicalForm: ZodType;
	family: ZodType;
	kind: ZodType;
}>;
export interface UnitShadowSchema extends ZodType<UnitShadow> {
	readonly options: readonly UnitShadowOption[];
}
// Generated from Dumling's route catalog, so each route's schema belongs to T without evaluating 137-branch ZodObject/ZodUnion assignability.
function unionOf<T>(schemas: readonly unknown[]): ZodType<T> {
	return z.union(schemas as readonly [z.core.$ZodType, ...z.core.$ZodType[]]) as unknown as ZodType<T>;
}
export const lemmaSchema: ZodType<Dumling.Lemma> = unionOf<Dumling.Lemma>([${schemas("lemmaSchema")}]);
export const readingSchema: ZodType<Dumling.Reading> = unionOf<Dumling.Reading>([${schemas("readingSchema")}]);
export const adpositionLemmaSchemas = {${adpositionLemmas()}};
export const unitShadowSchema: UnitShadowSchema = unionOf<UnitShadow>([${shadows()}]) as UnitShadowSchema;
export const knowledgeRouteSchema: ZodType<Dumling.LemmaRoute> = unionOf<Dumling.LemmaRoute>([${knowledgeRoutes()}]);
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
