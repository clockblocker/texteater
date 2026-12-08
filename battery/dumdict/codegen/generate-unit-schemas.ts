import { fileURLToPath } from "node:url";
import { defineCodegen, formatTypeScript } from "codegen";
import { dumlingRoutes as routes } from "dumling/codegen";

const languages = [
	...new Set(routes.map((route) => route.language)),
].toSorted();
const imports = routes
	.map(
		(route, index) =>
			`import * as R${index} from "dumling/schema/${route.schemaPath}";`,
	)
	.join("\n");
const unitTypes = {
	lemma: "Lemma",
	reading: "Reading",
	surface: "Surface",
	attestation: "Attestation",
} as const;
const schemas = languages
	.map(
		(language) =>
			`${language}:{${(["lemma", "reading", "surface", "attestation"] as const).map((unit) => `${unit}:unionOf<Dumling.${unitTypes[unit]}<${JSON.stringify(language)}>>([${routes.flatMap((route, index) => (route.language === language ? [`R${index}.${unit}Schema`] : [])).join(",")}])`).join(",")}}`,
	)
	.join(",");
const generated = new URL("../src/generated/", import.meta.url);
export const unitSchemasRecipe = defineCodegen({
	inputs: {},
	outputs: { generated: { root: fileURLToPath(generated) } },
	build: async () => [
		{
			id: "languages",
			to: { target: "generated", path: "languages.ts" },
			content: await formatTypeScript(
				`// Generated from Dumling's concrete schema exports.\nimport type * as Dumling from "dumling/types";\nexport const dumdictLanguages = ${JSON.stringify(languages)} as const satisfies readonly Dumling.Language[];\n`,
				new URL("languages.ts", generated),
			),
			provenance: [],
			meta: null,
		},
		{
			id: "unit-schemas",
			to: { target: "generated", path: "unit-schemas.ts" },
			content: await formatTypeScript(
				`// Generated from Dumling's concrete schema exports.\nimport type * as Dumling from "dumling/types";\nimport {type ZodType,z} from "zod";\n${imports}\ntype UnitSchemas<L extends Dumling.Language>={lemma:ZodType<Dumling.Lemma<L>>;reading:ZodType<Dumling.Reading<L>>;surface:ZodType<Dumling.Surface<L>>;attestation:ZodType<Dumling.Attestation<L>>};\n// Generated from Dumling's route catalog, so each route's schema belongs to T without evaluating 38-branch ZodObject/ZodUnion assignability.\nfunction unionOf<T>(schemas:readonly unknown[]):ZodType<T>{return z.union(schemas as readonly [z.core.$ZodType,...z.core.$ZodType[]]) as unknown as ZodType<T>;}\nexport const unitSchemas:{[L in Dumling.Language]:UnitSchemas<L>}={${schemas}};\n`,
				new URL("unit-schemas.ts", generated),
			),
			provenance: [],
			meta: null,
		},
	],
});
