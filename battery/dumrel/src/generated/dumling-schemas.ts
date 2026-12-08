// Generated from Dumling concrete schema exports. Run bun run generate.
import { normalizeForm } from "dumling";
import * as Route0 from "dumling/schema/de/foreign/foreign";
import * as Route1 from "dumling/schema/de/lexeme/adjective";
import * as Route2 from "dumling/schema/de/lexeme/adposition";
import * as Route3 from "dumling/schema/de/lexeme/adverb";
import * as Route4 from "dumling/schema/de/lexeme/auxiliary";
import * as Route5 from "dumling/schema/de/lexeme/coordinating-conjunction";
import * as Route6 from "dumling/schema/de/lexeme/determiner";
import * as Route7 from "dumling/schema/de/lexeme/interjection";
import * as Route8 from "dumling/schema/de/lexeme/noun";
import * as Route9 from "dumling/schema/de/lexeme/numeral";
import * as Route10 from "dumling/schema/de/lexeme/particle";
import * as Route11 from "dumling/schema/de/lexeme/pronoun";
import * as Route12 from "dumling/schema/de/lexeme/proper-noun";
import * as Route13 from "dumling/schema/de/lexeme/punctuation";
import * as Route14 from "dumling/schema/de/lexeme/subordinating-conjunction";
import * as Route15 from "dumling/schema/de/lexeme/symbol";
import * as Route16 from "dumling/schema/de/lexeme/verb";
import * as Route17 from "dumling/schema/de/locution/adjective";
import * as Route18 from "dumling/schema/de/locution/adposition";
import * as Route19 from "dumling/schema/de/locution/adverb";
import * as Route20 from "dumling/schema/de/locution/coordinating-conjunction";
import * as Route21 from "dumling/schema/de/locution/determiner";
import * as Route22 from "dumling/schema/de/locution/interjection";
import * as Route23 from "dumling/schema/de/locution/noun";
import * as Route24 from "dumling/schema/de/locution/numeral";
import * as Route25 from "dumling/schema/de/locution/pronoun";
import * as Route26 from "dumling/schema/de/locution/subordinating-conjunction";
import * as Route27 from "dumling/schema/de/locution/verb";
import * as Route28 from "dumling/schema/de/morpheme/circumfix";
import * as Route29 from "dumling/schema/de/morpheme/duplifix";
import * as Route30 from "dumling/schema/de/morpheme/ending";
import * as Route31 from "dumling/schema/de/morpheme/infix";
import * as Route32 from "dumling/schema/de/morpheme/interfix";
import * as Route33 from "dumling/schema/de/morpheme/prefix";
import * as Route34 from "dumling/schema/de/morpheme/root";
import * as Route35 from "dumling/schema/de/morpheme/suffix";
import * as Route36 from "dumling/schema/de/morpheme/suffixoid";
import * as Route37 from "dumling/schema/de/saying/saying";
import * as Route38 from "dumling/schema/en/foreign/foreign";
import * as Route39 from "dumling/schema/en/lexeme/adjective";
import * as Route40 from "dumling/schema/en/lexeme/adposition";
import * as Route41 from "dumling/schema/en/lexeme/adverb";
import * as Route42 from "dumling/schema/en/lexeme/auxiliary";
import * as Route43 from "dumling/schema/en/lexeme/coordinating-conjunction";
import * as Route44 from "dumling/schema/en/lexeme/determiner";
import * as Route45 from "dumling/schema/en/lexeme/interjection";
import * as Route46 from "dumling/schema/en/lexeme/noun";
import * as Route47 from "dumling/schema/en/lexeme/numeral";
import * as Route48 from "dumling/schema/en/lexeme/particle";
import * as Route49 from "dumling/schema/en/lexeme/pronoun";
import * as Route50 from "dumling/schema/en/lexeme/proper-noun";
import * as Route51 from "dumling/schema/en/lexeme/punctuation";
import * as Route52 from "dumling/schema/en/lexeme/subordinating-conjunction";
import * as Route53 from "dumling/schema/en/lexeme/symbol";
import * as Route54 from "dumling/schema/en/lexeme/verb";
import * as Route55 from "dumling/schema/en/locution/adposition";
import * as Route56 from "dumling/schema/en/locution/adverb";
import * as Route57 from "dumling/schema/en/locution/interjection";
import * as Route58 from "dumling/schema/en/locution/noun";
import * as Route59 from "dumling/schema/en/locution/subordinating-conjunction";
import * as Route60 from "dumling/schema/en/locution/verb";
import * as Route61 from "dumling/schema/en/morpheme/circumfix";
import * as Route62 from "dumling/schema/en/morpheme/duplifix";
import * as Route63 from "dumling/schema/en/morpheme/infix";
import * as Route64 from "dumling/schema/en/morpheme/interfix";
import * as Route65 from "dumling/schema/en/morpheme/prefix";
import * as Route66 from "dumling/schema/en/morpheme/root";
import * as Route67 from "dumling/schema/en/morpheme/suffix";
import * as Route68 from "dumling/schema/en/morpheme/suffixoid";
import * as Route69 from "dumling/schema/en/saying/saying";
import * as Route70 from "dumling/schema/he/foreign/foreign";
import * as Route71 from "dumling/schema/he/lexeme/adjective";
import * as Route72 from "dumling/schema/he/lexeme/adposition";
import * as Route73 from "dumling/schema/he/lexeme/adverb";
import * as Route74 from "dumling/schema/he/lexeme/auxiliary";
import * as Route75 from "dumling/schema/he/lexeme/coordinating-conjunction";
import * as Route76 from "dumling/schema/he/lexeme/determiner";
import * as Route77 from "dumling/schema/he/lexeme/interjection";
import * as Route78 from "dumling/schema/he/lexeme/noun";
import * as Route79 from "dumling/schema/he/lexeme/numeral";
import * as Route80 from "dumling/schema/he/lexeme/particle";
import * as Route81 from "dumling/schema/he/lexeme/pronoun";
import * as Route82 from "dumling/schema/he/lexeme/proper-noun";
import * as Route83 from "dumling/schema/he/lexeme/punctuation";
import * as Route84 from "dumling/schema/he/lexeme/subordinating-conjunction";
import * as Route85 from "dumling/schema/he/lexeme/symbol";
import * as Route86 from "dumling/schema/he/lexeme/verb";
import * as Route87 from "dumling/schema/he/locution/adverb";
import * as Route88 from "dumling/schema/he/locution/interjection";
import * as Route89 from "dumling/schema/he/morpheme/circumfix";
import * as Route90 from "dumling/schema/he/morpheme/duplifix";
import * as Route91 from "dumling/schema/he/morpheme/infix";
import * as Route92 from "dumling/schema/he/morpheme/interfix";
import * as Route93 from "dumling/schema/he/morpheme/prefix";
import * as Route94 from "dumling/schema/he/morpheme/root";
import * as Route95 from "dumling/schema/he/morpheme/suffix";
import * as Route96 from "dumling/schema/he/morpheme/suffixoid";
import * as Route97 from "dumling/schema/he/morpheme/transfix";
import * as Route98 from "dumling/schema/he/saying/saying";
import * as Route99 from "dumling/schema/nl/foreign/foreign";
import * as Route100 from "dumling/schema/nl/lexeme/adjective";
import * as Route101 from "dumling/schema/nl/lexeme/adposition";
import * as Route102 from "dumling/schema/nl/lexeme/adverb";
import * as Route103 from "dumling/schema/nl/lexeme/auxiliary";
import * as Route104 from "dumling/schema/nl/lexeme/coordinating-conjunction";
import * as Route105 from "dumling/schema/nl/lexeme/determiner";
import * as Route106 from "dumling/schema/nl/lexeme/interjection";
import * as Route107 from "dumling/schema/nl/lexeme/noun";
import * as Route108 from "dumling/schema/nl/lexeme/numeral";
import * as Route109 from "dumling/schema/nl/lexeme/particle";
import * as Route110 from "dumling/schema/nl/lexeme/pronoun";
import * as Route111 from "dumling/schema/nl/lexeme/proper-noun";
import * as Route112 from "dumling/schema/nl/lexeme/punctuation";
import * as Route113 from "dumling/schema/nl/lexeme/subordinating-conjunction";
import * as Route114 from "dumling/schema/nl/lexeme/symbol";
import * as Route115 from "dumling/schema/nl/lexeme/verb";
import * as Route116 from "dumling/schema/nl/locution/adjective";
import * as Route117 from "dumling/schema/nl/locution/adposition";
import * as Route118 from "dumling/schema/nl/locution/adverb";
import * as Route119 from "dumling/schema/nl/locution/coordinating-conjunction";
import * as Route120 from "dumling/schema/nl/locution/determiner";
import * as Route121 from "dumling/schema/nl/locution/interjection";
import * as Route122 from "dumling/schema/nl/locution/noun";
import * as Route123 from "dumling/schema/nl/locution/numeral";
import * as Route124 from "dumling/schema/nl/locution/pronoun";
import * as Route125 from "dumling/schema/nl/locution/subordinating-conjunction";
import * as Route126 from "dumling/schema/nl/locution/verb";
import * as Route127 from "dumling/schema/nl/morpheme/circumfix";
import * as Route128 from "dumling/schema/nl/morpheme/duplifix";
import * as Route129 from "dumling/schema/nl/morpheme/ending";
import * as Route130 from "dumling/schema/nl/morpheme/infix";
import * as Route131 from "dumling/schema/nl/morpheme/interfix";
import * as Route132 from "dumling/schema/nl/morpheme/prefix";
import * as Route133 from "dumling/schema/nl/morpheme/root";
import * as Route134 from "dumling/schema/nl/morpheme/suffix";
import * as Route135 from "dumling/schema/nl/morpheme/suffixoid";
import * as Route136 from "dumling/schema/nl/saying/saying";
import type * as Dumling from "dumling/types";
import { type ZodType, z } from "zod";
import type { UnitShadow } from "./types.js";

const normalizedTextSchema = z.string().overwrite(normalizeForm).min(1);
export const dumrelLanguages = [
	"de",
	"en",
	"he",
	"nl",
] as const satisfies readonly Dumling.Language[];
type UnitShadowOption = z.ZodObject<{
	language: ZodType;
	canonicalForm: ZodType;
	family: ZodType;
	kind: ZodType;
}>;
export interface UnitShadowSchema<L extends Dumling.Language = Dumling.Language>
	extends ZodType<UnitShadow<L>> {
	readonly options: readonly UnitShadowOption[];
}
// Generated from Dumling's route catalog, so each route's schema belongs to T without evaluating 137-branch ZodObject/ZodUnion assignability.
function unionOf<T>(schemas: readonly unknown[]): ZodType<T> {
	return z.union(
		schemas as readonly [z.core.$ZodType, ...z.core.$ZodType[]],
	) as unknown as ZodType<T>;
}
const lemmaOptionsDe = [
	Route0.lemmaSchema,
	Route1.lemmaSchema,
	Route2.lemmaSchema,
	Route3.lemmaSchema,
	Route4.lemmaSchema,
	Route5.lemmaSchema,
	Route6.lemmaSchema,
	Route7.lemmaSchema,
	Route8.lemmaSchema,
	Route9.lemmaSchema,
	Route10.lemmaSchema,
	Route11.lemmaSchema,
	Route12.lemmaSchema,
	Route13.lemmaSchema,
	Route14.lemmaSchema,
	Route15.lemmaSchema,
	Route16.lemmaSchema,
	Route17.lemmaSchema,
	Route18.lemmaSchema,
	Route19.lemmaSchema,
	Route20.lemmaSchema,
	Route21.lemmaSchema,
	Route22.lemmaSchema,
	Route23.lemmaSchema,
	Route24.lemmaSchema,
	Route25.lemmaSchema,
	Route26.lemmaSchema,
	Route27.lemmaSchema,
	Route28.lemmaSchema,
	Route29.lemmaSchema,
	Route30.lemmaSchema,
	Route31.lemmaSchema,
	Route32.lemmaSchema,
	Route33.lemmaSchema,
	Route34.lemmaSchema,
	Route35.lemmaSchema,
	Route36.lemmaSchema,
	Route37.lemmaSchema,
];
const readingOptionsDe = [
	Route0.readingSchema,
	Route1.readingSchema,
	Route2.readingSchema,
	Route3.readingSchema,
	Route4.readingSchema,
	Route5.readingSchema,
	Route6.readingSchema,
	Route7.readingSchema,
	Route8.readingSchema,
	Route9.readingSchema,
	Route10.readingSchema,
	Route11.readingSchema,
	Route12.readingSchema,
	Route13.readingSchema,
	Route14.readingSchema,
	Route15.readingSchema,
	Route16.readingSchema,
	Route17.readingSchema,
	Route18.readingSchema,
	Route19.readingSchema,
	Route20.readingSchema,
	Route21.readingSchema,
	Route22.readingSchema,
	Route23.readingSchema,
	Route24.readingSchema,
	Route25.readingSchema,
	Route26.readingSchema,
	Route27.readingSchema,
	Route28.readingSchema,
	Route29.readingSchema,
	Route30.readingSchema,
	Route31.readingSchema,
	Route32.readingSchema,
	Route33.readingSchema,
	Route34.readingSchema,
	Route35.readingSchema,
	Route36.readingSchema,
	Route37.readingSchema,
];
const unitShadowOptionsDe = [
	z.strictObject({
		language: Route0.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route0.lemmaSchema.shape.family,
		kind: Route0.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route1.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route1.lemmaSchema.shape.family,
		kind: Route1.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route2.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route2.lemmaSchema.shape.family,
		kind: Route2.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route3.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route3.lemmaSchema.shape.family,
		kind: Route3.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route4.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route4.lemmaSchema.shape.family,
		kind: Route4.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route5.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route5.lemmaSchema.shape.family,
		kind: Route5.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route6.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route6.lemmaSchema.shape.family,
		kind: Route6.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route7.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route7.lemmaSchema.shape.family,
		kind: Route7.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route8.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route8.lemmaSchema.shape.family,
		kind: Route8.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route9.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route9.lemmaSchema.shape.family,
		kind: Route9.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route10.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route10.lemmaSchema.shape.family,
		kind: Route10.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route11.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route11.lemmaSchema.shape.family,
		kind: Route11.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route12.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route12.lemmaSchema.shape.family,
		kind: Route12.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route13.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route13.lemmaSchema.shape.family,
		kind: Route13.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route14.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route14.lemmaSchema.shape.family,
		kind: Route14.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route15.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route15.lemmaSchema.shape.family,
		kind: Route15.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route16.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route16.lemmaSchema.shape.family,
		kind: Route16.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route17.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route17.lemmaSchema.shape.family,
		kind: Route17.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route18.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route18.lemmaSchema.shape.family,
		kind: Route18.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route19.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route19.lemmaSchema.shape.family,
		kind: Route19.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route20.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route20.lemmaSchema.shape.family,
		kind: Route20.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route21.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route21.lemmaSchema.shape.family,
		kind: Route21.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route22.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route22.lemmaSchema.shape.family,
		kind: Route22.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route23.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route23.lemmaSchema.shape.family,
		kind: Route23.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route24.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route24.lemmaSchema.shape.family,
		kind: Route24.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route25.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route25.lemmaSchema.shape.family,
		kind: Route25.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route26.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route26.lemmaSchema.shape.family,
		kind: Route26.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route27.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route27.lemmaSchema.shape.family,
		kind: Route27.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route28.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route28.lemmaSchema.shape.family,
		kind: Route28.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route29.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route29.lemmaSchema.shape.family,
		kind: Route29.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route30.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route30.lemmaSchema.shape.family,
		kind: Route30.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route31.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route31.lemmaSchema.shape.family,
		kind: Route31.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route32.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route32.lemmaSchema.shape.family,
		kind: Route32.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route33.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route33.lemmaSchema.shape.family,
		kind: Route33.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route34.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route34.lemmaSchema.shape.family,
		kind: Route34.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route35.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route35.lemmaSchema.shape.family,
		kind: Route35.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route36.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route36.lemmaSchema.shape.family,
		kind: Route36.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route37.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route37.lemmaSchema.shape.family,
		kind: Route37.lemmaSchema.shape.kind,
	}),
];
const knowledgeRouteOptionsDe = [
	z.strictObject({
		language: Route0.lemmaSchema.shape.language,
		family: Route0.lemmaSchema.shape.family,
		kind: Route0.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route1.lemmaSchema.shape.language,
		family: Route1.lemmaSchema.shape.family,
		kind: Route1.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route2.lemmaSchema.shape.language,
		family: Route2.lemmaSchema.shape.family,
		kind: Route2.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route3.lemmaSchema.shape.language,
		family: Route3.lemmaSchema.shape.family,
		kind: Route3.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route4.lemmaSchema.shape.language,
		family: Route4.lemmaSchema.shape.family,
		kind: Route4.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route5.lemmaSchema.shape.language,
		family: Route5.lemmaSchema.shape.family,
		kind: Route5.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route6.lemmaSchema.shape.language,
		family: Route6.lemmaSchema.shape.family,
		kind: Route6.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route7.lemmaSchema.shape.language,
		family: Route7.lemmaSchema.shape.family,
		kind: Route7.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route8.lemmaSchema.shape.language,
		family: Route8.lemmaSchema.shape.family,
		kind: Route8.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route9.lemmaSchema.shape.language,
		family: Route9.lemmaSchema.shape.family,
		kind: Route9.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route10.lemmaSchema.shape.language,
		family: Route10.lemmaSchema.shape.family,
		kind: Route10.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route11.lemmaSchema.shape.language,
		family: Route11.lemmaSchema.shape.family,
		kind: Route11.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route12.lemmaSchema.shape.language,
		family: Route12.lemmaSchema.shape.family,
		kind: Route12.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route13.lemmaSchema.shape.language,
		family: Route13.lemmaSchema.shape.family,
		kind: Route13.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route14.lemmaSchema.shape.language,
		family: Route14.lemmaSchema.shape.family,
		kind: Route14.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route15.lemmaSchema.shape.language,
		family: Route15.lemmaSchema.shape.family,
		kind: Route15.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route16.lemmaSchema.shape.language,
		family: Route16.lemmaSchema.shape.family,
		kind: Route16.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route17.lemmaSchema.shape.language,
		family: Route17.lemmaSchema.shape.family,
		kind: Route17.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route18.lemmaSchema.shape.language,
		family: Route18.lemmaSchema.shape.family,
		kind: Route18.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route19.lemmaSchema.shape.language,
		family: Route19.lemmaSchema.shape.family,
		kind: Route19.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route20.lemmaSchema.shape.language,
		family: Route20.lemmaSchema.shape.family,
		kind: Route20.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route21.lemmaSchema.shape.language,
		family: Route21.lemmaSchema.shape.family,
		kind: Route21.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route22.lemmaSchema.shape.language,
		family: Route22.lemmaSchema.shape.family,
		kind: Route22.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route23.lemmaSchema.shape.language,
		family: Route23.lemmaSchema.shape.family,
		kind: Route23.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route24.lemmaSchema.shape.language,
		family: Route24.lemmaSchema.shape.family,
		kind: Route24.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route25.lemmaSchema.shape.language,
		family: Route25.lemmaSchema.shape.family,
		kind: Route25.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route26.lemmaSchema.shape.language,
		family: Route26.lemmaSchema.shape.family,
		kind: Route26.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route27.lemmaSchema.shape.language,
		family: Route27.lemmaSchema.shape.family,
		kind: Route27.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route28.lemmaSchema.shape.language,
		family: Route28.lemmaSchema.shape.family,
		kind: Route28.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route29.lemmaSchema.shape.language,
		family: Route29.lemmaSchema.shape.family,
		kind: Route29.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route30.lemmaSchema.shape.language,
		family: Route30.lemmaSchema.shape.family,
		kind: Route30.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route31.lemmaSchema.shape.language,
		family: Route31.lemmaSchema.shape.family,
		kind: Route31.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route32.lemmaSchema.shape.language,
		family: Route32.lemmaSchema.shape.family,
		kind: Route32.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route33.lemmaSchema.shape.language,
		family: Route33.lemmaSchema.shape.family,
		kind: Route33.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route34.lemmaSchema.shape.language,
		family: Route34.lemmaSchema.shape.family,
		kind: Route34.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route35.lemmaSchema.shape.language,
		family: Route35.lemmaSchema.shape.family,
		kind: Route35.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route36.lemmaSchema.shape.language,
		family: Route36.lemmaSchema.shape.family,
		kind: Route36.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route37.lemmaSchema.shape.language,
		family: Route37.lemmaSchema.shape.family,
		kind: Route37.lemmaSchema.shape.kind,
	}),
];
const lemmaOptionsEn = [
	Route38.lemmaSchema,
	Route39.lemmaSchema,
	Route40.lemmaSchema,
	Route41.lemmaSchema,
	Route42.lemmaSchema,
	Route43.lemmaSchema,
	Route44.lemmaSchema,
	Route45.lemmaSchema,
	Route46.lemmaSchema,
	Route47.lemmaSchema,
	Route48.lemmaSchema,
	Route49.lemmaSchema,
	Route50.lemmaSchema,
	Route51.lemmaSchema,
	Route52.lemmaSchema,
	Route53.lemmaSchema,
	Route54.lemmaSchema,
	Route55.lemmaSchema,
	Route56.lemmaSchema,
	Route57.lemmaSchema,
	Route58.lemmaSchema,
	Route59.lemmaSchema,
	Route60.lemmaSchema,
	Route61.lemmaSchema,
	Route62.lemmaSchema,
	Route63.lemmaSchema,
	Route64.lemmaSchema,
	Route65.lemmaSchema,
	Route66.lemmaSchema,
	Route67.lemmaSchema,
	Route68.lemmaSchema,
	Route69.lemmaSchema,
];
const readingOptionsEn = [
	Route38.readingSchema,
	Route39.readingSchema,
	Route40.readingSchema,
	Route41.readingSchema,
	Route42.readingSchema,
	Route43.readingSchema,
	Route44.readingSchema,
	Route45.readingSchema,
	Route46.readingSchema,
	Route47.readingSchema,
	Route48.readingSchema,
	Route49.readingSchema,
	Route50.readingSchema,
	Route51.readingSchema,
	Route52.readingSchema,
	Route53.readingSchema,
	Route54.readingSchema,
	Route55.readingSchema,
	Route56.readingSchema,
	Route57.readingSchema,
	Route58.readingSchema,
	Route59.readingSchema,
	Route60.readingSchema,
	Route61.readingSchema,
	Route62.readingSchema,
	Route63.readingSchema,
	Route64.readingSchema,
	Route65.readingSchema,
	Route66.readingSchema,
	Route67.readingSchema,
	Route68.readingSchema,
	Route69.readingSchema,
];
const unitShadowOptionsEn = [
	z.strictObject({
		language: Route38.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route38.lemmaSchema.shape.family,
		kind: Route38.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route39.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route39.lemmaSchema.shape.family,
		kind: Route39.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route40.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route40.lemmaSchema.shape.family,
		kind: Route40.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route41.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route41.lemmaSchema.shape.family,
		kind: Route41.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route42.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route42.lemmaSchema.shape.family,
		kind: Route42.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route43.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route43.lemmaSchema.shape.family,
		kind: Route43.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route44.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route44.lemmaSchema.shape.family,
		kind: Route44.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route45.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route45.lemmaSchema.shape.family,
		kind: Route45.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route46.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route46.lemmaSchema.shape.family,
		kind: Route46.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route47.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route47.lemmaSchema.shape.family,
		kind: Route47.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route48.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route48.lemmaSchema.shape.family,
		kind: Route48.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route49.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route49.lemmaSchema.shape.family,
		kind: Route49.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route50.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route50.lemmaSchema.shape.family,
		kind: Route50.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route51.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route51.lemmaSchema.shape.family,
		kind: Route51.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route52.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route52.lemmaSchema.shape.family,
		kind: Route52.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route53.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route53.lemmaSchema.shape.family,
		kind: Route53.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route54.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route54.lemmaSchema.shape.family,
		kind: Route54.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route55.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route55.lemmaSchema.shape.family,
		kind: Route55.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route56.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route56.lemmaSchema.shape.family,
		kind: Route56.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route57.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route57.lemmaSchema.shape.family,
		kind: Route57.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route58.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route58.lemmaSchema.shape.family,
		kind: Route58.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route59.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route59.lemmaSchema.shape.family,
		kind: Route59.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route60.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route60.lemmaSchema.shape.family,
		kind: Route60.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route61.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route61.lemmaSchema.shape.family,
		kind: Route61.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route62.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route62.lemmaSchema.shape.family,
		kind: Route62.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route63.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route63.lemmaSchema.shape.family,
		kind: Route63.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route64.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route64.lemmaSchema.shape.family,
		kind: Route64.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route65.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route65.lemmaSchema.shape.family,
		kind: Route65.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route66.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route66.lemmaSchema.shape.family,
		kind: Route66.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route67.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route67.lemmaSchema.shape.family,
		kind: Route67.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route68.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route68.lemmaSchema.shape.family,
		kind: Route68.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route69.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route69.lemmaSchema.shape.family,
		kind: Route69.lemmaSchema.shape.kind,
	}),
];
const knowledgeRouteOptionsEn = [
	z.strictObject({
		language: Route38.lemmaSchema.shape.language,
		family: Route38.lemmaSchema.shape.family,
		kind: Route38.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route39.lemmaSchema.shape.language,
		family: Route39.lemmaSchema.shape.family,
		kind: Route39.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route40.lemmaSchema.shape.language,
		family: Route40.lemmaSchema.shape.family,
		kind: Route40.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route41.lemmaSchema.shape.language,
		family: Route41.lemmaSchema.shape.family,
		kind: Route41.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route42.lemmaSchema.shape.language,
		family: Route42.lemmaSchema.shape.family,
		kind: Route42.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route43.lemmaSchema.shape.language,
		family: Route43.lemmaSchema.shape.family,
		kind: Route43.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route44.lemmaSchema.shape.language,
		family: Route44.lemmaSchema.shape.family,
		kind: Route44.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route45.lemmaSchema.shape.language,
		family: Route45.lemmaSchema.shape.family,
		kind: Route45.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route46.lemmaSchema.shape.language,
		family: Route46.lemmaSchema.shape.family,
		kind: Route46.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route47.lemmaSchema.shape.language,
		family: Route47.lemmaSchema.shape.family,
		kind: Route47.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route48.lemmaSchema.shape.language,
		family: Route48.lemmaSchema.shape.family,
		kind: Route48.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route49.lemmaSchema.shape.language,
		family: Route49.lemmaSchema.shape.family,
		kind: Route49.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route50.lemmaSchema.shape.language,
		family: Route50.lemmaSchema.shape.family,
		kind: Route50.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route51.lemmaSchema.shape.language,
		family: Route51.lemmaSchema.shape.family,
		kind: Route51.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route52.lemmaSchema.shape.language,
		family: Route52.lemmaSchema.shape.family,
		kind: Route52.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route53.lemmaSchema.shape.language,
		family: Route53.lemmaSchema.shape.family,
		kind: Route53.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route54.lemmaSchema.shape.language,
		family: Route54.lemmaSchema.shape.family,
		kind: Route54.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route55.lemmaSchema.shape.language,
		family: Route55.lemmaSchema.shape.family,
		kind: Route55.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route56.lemmaSchema.shape.language,
		family: Route56.lemmaSchema.shape.family,
		kind: Route56.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route57.lemmaSchema.shape.language,
		family: Route57.lemmaSchema.shape.family,
		kind: Route57.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route58.lemmaSchema.shape.language,
		family: Route58.lemmaSchema.shape.family,
		kind: Route58.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route59.lemmaSchema.shape.language,
		family: Route59.lemmaSchema.shape.family,
		kind: Route59.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route60.lemmaSchema.shape.language,
		family: Route60.lemmaSchema.shape.family,
		kind: Route60.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route61.lemmaSchema.shape.language,
		family: Route61.lemmaSchema.shape.family,
		kind: Route61.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route62.lemmaSchema.shape.language,
		family: Route62.lemmaSchema.shape.family,
		kind: Route62.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route63.lemmaSchema.shape.language,
		family: Route63.lemmaSchema.shape.family,
		kind: Route63.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route64.lemmaSchema.shape.language,
		family: Route64.lemmaSchema.shape.family,
		kind: Route64.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route65.lemmaSchema.shape.language,
		family: Route65.lemmaSchema.shape.family,
		kind: Route65.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route66.lemmaSchema.shape.language,
		family: Route66.lemmaSchema.shape.family,
		kind: Route66.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route67.lemmaSchema.shape.language,
		family: Route67.lemmaSchema.shape.family,
		kind: Route67.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route68.lemmaSchema.shape.language,
		family: Route68.lemmaSchema.shape.family,
		kind: Route68.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route69.lemmaSchema.shape.language,
		family: Route69.lemmaSchema.shape.family,
		kind: Route69.lemmaSchema.shape.kind,
	}),
];
const lemmaOptionsHe = [
	Route70.lemmaSchema,
	Route71.lemmaSchema,
	Route72.lemmaSchema,
	Route73.lemmaSchema,
	Route74.lemmaSchema,
	Route75.lemmaSchema,
	Route76.lemmaSchema,
	Route77.lemmaSchema,
	Route78.lemmaSchema,
	Route79.lemmaSchema,
	Route80.lemmaSchema,
	Route81.lemmaSchema,
	Route82.lemmaSchema,
	Route83.lemmaSchema,
	Route84.lemmaSchema,
	Route85.lemmaSchema,
	Route86.lemmaSchema,
	Route87.lemmaSchema,
	Route88.lemmaSchema,
	Route89.lemmaSchema,
	Route90.lemmaSchema,
	Route91.lemmaSchema,
	Route92.lemmaSchema,
	Route93.lemmaSchema,
	Route94.lemmaSchema,
	Route95.lemmaSchema,
	Route96.lemmaSchema,
	Route97.lemmaSchema,
	Route98.lemmaSchema,
];
const readingOptionsHe = [
	Route70.readingSchema,
	Route71.readingSchema,
	Route72.readingSchema,
	Route73.readingSchema,
	Route74.readingSchema,
	Route75.readingSchema,
	Route76.readingSchema,
	Route77.readingSchema,
	Route78.readingSchema,
	Route79.readingSchema,
	Route80.readingSchema,
	Route81.readingSchema,
	Route82.readingSchema,
	Route83.readingSchema,
	Route84.readingSchema,
	Route85.readingSchema,
	Route86.readingSchema,
	Route87.readingSchema,
	Route88.readingSchema,
	Route89.readingSchema,
	Route90.readingSchema,
	Route91.readingSchema,
	Route92.readingSchema,
	Route93.readingSchema,
	Route94.readingSchema,
	Route95.readingSchema,
	Route96.readingSchema,
	Route97.readingSchema,
	Route98.readingSchema,
];
const unitShadowOptionsHe = [
	z.strictObject({
		language: Route70.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route70.lemmaSchema.shape.family,
		kind: Route70.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route71.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route71.lemmaSchema.shape.family,
		kind: Route71.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route72.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route72.lemmaSchema.shape.family,
		kind: Route72.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route73.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route73.lemmaSchema.shape.family,
		kind: Route73.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route74.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route74.lemmaSchema.shape.family,
		kind: Route74.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route75.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route75.lemmaSchema.shape.family,
		kind: Route75.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route76.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route76.lemmaSchema.shape.family,
		kind: Route76.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route77.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route77.lemmaSchema.shape.family,
		kind: Route77.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route78.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route78.lemmaSchema.shape.family,
		kind: Route78.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route79.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route79.lemmaSchema.shape.family,
		kind: Route79.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route80.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route80.lemmaSchema.shape.family,
		kind: Route80.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route81.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route81.lemmaSchema.shape.family,
		kind: Route81.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route82.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route82.lemmaSchema.shape.family,
		kind: Route82.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route83.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route83.lemmaSchema.shape.family,
		kind: Route83.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route84.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route84.lemmaSchema.shape.family,
		kind: Route84.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route85.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route85.lemmaSchema.shape.family,
		kind: Route85.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route86.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route86.lemmaSchema.shape.family,
		kind: Route86.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route87.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route87.lemmaSchema.shape.family,
		kind: Route87.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route88.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route88.lemmaSchema.shape.family,
		kind: Route88.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route89.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route89.lemmaSchema.shape.family,
		kind: Route89.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route90.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route90.lemmaSchema.shape.family,
		kind: Route90.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route91.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route91.lemmaSchema.shape.family,
		kind: Route91.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route92.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route92.lemmaSchema.shape.family,
		kind: Route92.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route93.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route93.lemmaSchema.shape.family,
		kind: Route93.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route94.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route94.lemmaSchema.shape.family,
		kind: Route94.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route95.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route95.lemmaSchema.shape.family,
		kind: Route95.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route96.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route96.lemmaSchema.shape.family,
		kind: Route96.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route97.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route97.lemmaSchema.shape.family,
		kind: Route97.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route98.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route98.lemmaSchema.shape.family,
		kind: Route98.lemmaSchema.shape.kind,
	}),
];
const knowledgeRouteOptionsHe = [
	z.strictObject({
		language: Route70.lemmaSchema.shape.language,
		family: Route70.lemmaSchema.shape.family,
		kind: Route70.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route71.lemmaSchema.shape.language,
		family: Route71.lemmaSchema.shape.family,
		kind: Route71.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route72.lemmaSchema.shape.language,
		family: Route72.lemmaSchema.shape.family,
		kind: Route72.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route73.lemmaSchema.shape.language,
		family: Route73.lemmaSchema.shape.family,
		kind: Route73.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route74.lemmaSchema.shape.language,
		family: Route74.lemmaSchema.shape.family,
		kind: Route74.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route75.lemmaSchema.shape.language,
		family: Route75.lemmaSchema.shape.family,
		kind: Route75.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route76.lemmaSchema.shape.language,
		family: Route76.lemmaSchema.shape.family,
		kind: Route76.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route77.lemmaSchema.shape.language,
		family: Route77.lemmaSchema.shape.family,
		kind: Route77.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route78.lemmaSchema.shape.language,
		family: Route78.lemmaSchema.shape.family,
		kind: Route78.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route79.lemmaSchema.shape.language,
		family: Route79.lemmaSchema.shape.family,
		kind: Route79.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route80.lemmaSchema.shape.language,
		family: Route80.lemmaSchema.shape.family,
		kind: Route80.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route81.lemmaSchema.shape.language,
		family: Route81.lemmaSchema.shape.family,
		kind: Route81.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route82.lemmaSchema.shape.language,
		family: Route82.lemmaSchema.shape.family,
		kind: Route82.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route83.lemmaSchema.shape.language,
		family: Route83.lemmaSchema.shape.family,
		kind: Route83.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route84.lemmaSchema.shape.language,
		family: Route84.lemmaSchema.shape.family,
		kind: Route84.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route85.lemmaSchema.shape.language,
		family: Route85.lemmaSchema.shape.family,
		kind: Route85.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route86.lemmaSchema.shape.language,
		family: Route86.lemmaSchema.shape.family,
		kind: Route86.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route87.lemmaSchema.shape.language,
		family: Route87.lemmaSchema.shape.family,
		kind: Route87.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route88.lemmaSchema.shape.language,
		family: Route88.lemmaSchema.shape.family,
		kind: Route88.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route89.lemmaSchema.shape.language,
		family: Route89.lemmaSchema.shape.family,
		kind: Route89.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route90.lemmaSchema.shape.language,
		family: Route90.lemmaSchema.shape.family,
		kind: Route90.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route91.lemmaSchema.shape.language,
		family: Route91.lemmaSchema.shape.family,
		kind: Route91.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route92.lemmaSchema.shape.language,
		family: Route92.lemmaSchema.shape.family,
		kind: Route92.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route93.lemmaSchema.shape.language,
		family: Route93.lemmaSchema.shape.family,
		kind: Route93.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route94.lemmaSchema.shape.language,
		family: Route94.lemmaSchema.shape.family,
		kind: Route94.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route95.lemmaSchema.shape.language,
		family: Route95.lemmaSchema.shape.family,
		kind: Route95.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route96.lemmaSchema.shape.language,
		family: Route96.lemmaSchema.shape.family,
		kind: Route96.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route97.lemmaSchema.shape.language,
		family: Route97.lemmaSchema.shape.family,
		kind: Route97.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route98.lemmaSchema.shape.language,
		family: Route98.lemmaSchema.shape.family,
		kind: Route98.lemmaSchema.shape.kind,
	}),
];
const lemmaOptionsNl = [
	Route99.lemmaSchema,
	Route100.lemmaSchema,
	Route101.lemmaSchema,
	Route102.lemmaSchema,
	Route103.lemmaSchema,
	Route104.lemmaSchema,
	Route105.lemmaSchema,
	Route106.lemmaSchema,
	Route107.lemmaSchema,
	Route108.lemmaSchema,
	Route109.lemmaSchema,
	Route110.lemmaSchema,
	Route111.lemmaSchema,
	Route112.lemmaSchema,
	Route113.lemmaSchema,
	Route114.lemmaSchema,
	Route115.lemmaSchema,
	Route116.lemmaSchema,
	Route117.lemmaSchema,
	Route118.lemmaSchema,
	Route119.lemmaSchema,
	Route120.lemmaSchema,
	Route121.lemmaSchema,
	Route122.lemmaSchema,
	Route123.lemmaSchema,
	Route124.lemmaSchema,
	Route125.lemmaSchema,
	Route126.lemmaSchema,
	Route127.lemmaSchema,
	Route128.lemmaSchema,
	Route129.lemmaSchema,
	Route130.lemmaSchema,
	Route131.lemmaSchema,
	Route132.lemmaSchema,
	Route133.lemmaSchema,
	Route134.lemmaSchema,
	Route135.lemmaSchema,
	Route136.lemmaSchema,
];
const readingOptionsNl = [
	Route99.readingSchema,
	Route100.readingSchema,
	Route101.readingSchema,
	Route102.readingSchema,
	Route103.readingSchema,
	Route104.readingSchema,
	Route105.readingSchema,
	Route106.readingSchema,
	Route107.readingSchema,
	Route108.readingSchema,
	Route109.readingSchema,
	Route110.readingSchema,
	Route111.readingSchema,
	Route112.readingSchema,
	Route113.readingSchema,
	Route114.readingSchema,
	Route115.readingSchema,
	Route116.readingSchema,
	Route117.readingSchema,
	Route118.readingSchema,
	Route119.readingSchema,
	Route120.readingSchema,
	Route121.readingSchema,
	Route122.readingSchema,
	Route123.readingSchema,
	Route124.readingSchema,
	Route125.readingSchema,
	Route126.readingSchema,
	Route127.readingSchema,
	Route128.readingSchema,
	Route129.readingSchema,
	Route130.readingSchema,
	Route131.readingSchema,
	Route132.readingSchema,
	Route133.readingSchema,
	Route134.readingSchema,
	Route135.readingSchema,
	Route136.readingSchema,
];
const unitShadowOptionsNl = [
	z.strictObject({
		language: Route99.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route99.lemmaSchema.shape.family,
		kind: Route99.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route100.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route100.lemmaSchema.shape.family,
		kind: Route100.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route101.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route101.lemmaSchema.shape.family,
		kind: Route101.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route102.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route102.lemmaSchema.shape.family,
		kind: Route102.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route103.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route103.lemmaSchema.shape.family,
		kind: Route103.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route104.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route104.lemmaSchema.shape.family,
		kind: Route104.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route105.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route105.lemmaSchema.shape.family,
		kind: Route105.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route106.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route106.lemmaSchema.shape.family,
		kind: Route106.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route107.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route107.lemmaSchema.shape.family,
		kind: Route107.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route108.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route108.lemmaSchema.shape.family,
		kind: Route108.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route109.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route109.lemmaSchema.shape.family,
		kind: Route109.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route110.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route110.lemmaSchema.shape.family,
		kind: Route110.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route111.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route111.lemmaSchema.shape.family,
		kind: Route111.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route112.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route112.lemmaSchema.shape.family,
		kind: Route112.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route113.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route113.lemmaSchema.shape.family,
		kind: Route113.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route114.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route114.lemmaSchema.shape.family,
		kind: Route114.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route115.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route115.lemmaSchema.shape.family,
		kind: Route115.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route116.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route116.lemmaSchema.shape.family,
		kind: Route116.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route117.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route117.lemmaSchema.shape.family,
		kind: Route117.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route118.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route118.lemmaSchema.shape.family,
		kind: Route118.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route119.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route119.lemmaSchema.shape.family,
		kind: Route119.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route120.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route120.lemmaSchema.shape.family,
		kind: Route120.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route121.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route121.lemmaSchema.shape.family,
		kind: Route121.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route122.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route122.lemmaSchema.shape.family,
		kind: Route122.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route123.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route123.lemmaSchema.shape.family,
		kind: Route123.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route124.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route124.lemmaSchema.shape.family,
		kind: Route124.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route125.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route125.lemmaSchema.shape.family,
		kind: Route125.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route126.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route126.lemmaSchema.shape.family,
		kind: Route126.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route127.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route127.lemmaSchema.shape.family,
		kind: Route127.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route128.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route128.lemmaSchema.shape.family,
		kind: Route128.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route129.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route129.lemmaSchema.shape.family,
		kind: Route129.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route130.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route130.lemmaSchema.shape.family,
		kind: Route130.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route131.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route131.lemmaSchema.shape.family,
		kind: Route131.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route132.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route132.lemmaSchema.shape.family,
		kind: Route132.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route133.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route133.lemmaSchema.shape.family,
		kind: Route133.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route134.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route134.lemmaSchema.shape.family,
		kind: Route134.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route135.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route135.lemmaSchema.shape.family,
		kind: Route135.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route136.lemmaSchema.shape.language,
		canonicalForm: normalizedTextSchema,
		family: Route136.lemmaSchema.shape.family,
		kind: Route136.lemmaSchema.shape.kind,
	}),
];
const knowledgeRouteOptionsNl = [
	z.strictObject({
		language: Route99.lemmaSchema.shape.language,
		family: Route99.lemmaSchema.shape.family,
		kind: Route99.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route100.lemmaSchema.shape.language,
		family: Route100.lemmaSchema.shape.family,
		kind: Route100.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route101.lemmaSchema.shape.language,
		family: Route101.lemmaSchema.shape.family,
		kind: Route101.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route102.lemmaSchema.shape.language,
		family: Route102.lemmaSchema.shape.family,
		kind: Route102.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route103.lemmaSchema.shape.language,
		family: Route103.lemmaSchema.shape.family,
		kind: Route103.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route104.lemmaSchema.shape.language,
		family: Route104.lemmaSchema.shape.family,
		kind: Route104.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route105.lemmaSchema.shape.language,
		family: Route105.lemmaSchema.shape.family,
		kind: Route105.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route106.lemmaSchema.shape.language,
		family: Route106.lemmaSchema.shape.family,
		kind: Route106.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route107.lemmaSchema.shape.language,
		family: Route107.lemmaSchema.shape.family,
		kind: Route107.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route108.lemmaSchema.shape.language,
		family: Route108.lemmaSchema.shape.family,
		kind: Route108.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route109.lemmaSchema.shape.language,
		family: Route109.lemmaSchema.shape.family,
		kind: Route109.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route110.lemmaSchema.shape.language,
		family: Route110.lemmaSchema.shape.family,
		kind: Route110.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route111.lemmaSchema.shape.language,
		family: Route111.lemmaSchema.shape.family,
		kind: Route111.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route112.lemmaSchema.shape.language,
		family: Route112.lemmaSchema.shape.family,
		kind: Route112.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route113.lemmaSchema.shape.language,
		family: Route113.lemmaSchema.shape.family,
		kind: Route113.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route114.lemmaSchema.shape.language,
		family: Route114.lemmaSchema.shape.family,
		kind: Route114.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route115.lemmaSchema.shape.language,
		family: Route115.lemmaSchema.shape.family,
		kind: Route115.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route116.lemmaSchema.shape.language,
		family: Route116.lemmaSchema.shape.family,
		kind: Route116.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route117.lemmaSchema.shape.language,
		family: Route117.lemmaSchema.shape.family,
		kind: Route117.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route118.lemmaSchema.shape.language,
		family: Route118.lemmaSchema.shape.family,
		kind: Route118.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route119.lemmaSchema.shape.language,
		family: Route119.lemmaSchema.shape.family,
		kind: Route119.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route120.lemmaSchema.shape.language,
		family: Route120.lemmaSchema.shape.family,
		kind: Route120.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route121.lemmaSchema.shape.language,
		family: Route121.lemmaSchema.shape.family,
		kind: Route121.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route122.lemmaSchema.shape.language,
		family: Route122.lemmaSchema.shape.family,
		kind: Route122.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route123.lemmaSchema.shape.language,
		family: Route123.lemmaSchema.shape.family,
		kind: Route123.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route124.lemmaSchema.shape.language,
		family: Route124.lemmaSchema.shape.family,
		kind: Route124.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route125.lemmaSchema.shape.language,
		family: Route125.lemmaSchema.shape.family,
		kind: Route125.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route126.lemmaSchema.shape.language,
		family: Route126.lemmaSchema.shape.family,
		kind: Route126.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route127.lemmaSchema.shape.language,
		family: Route127.lemmaSchema.shape.family,
		kind: Route127.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route128.lemmaSchema.shape.language,
		family: Route128.lemmaSchema.shape.family,
		kind: Route128.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route129.lemmaSchema.shape.language,
		family: Route129.lemmaSchema.shape.family,
		kind: Route129.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route130.lemmaSchema.shape.language,
		family: Route130.lemmaSchema.shape.family,
		kind: Route130.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route131.lemmaSchema.shape.language,
		family: Route131.lemmaSchema.shape.family,
		kind: Route131.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route132.lemmaSchema.shape.language,
		family: Route132.lemmaSchema.shape.family,
		kind: Route132.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route133.lemmaSchema.shape.language,
		family: Route133.lemmaSchema.shape.family,
		kind: Route133.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route134.lemmaSchema.shape.language,
		family: Route134.lemmaSchema.shape.family,
		kind: Route134.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route135.lemmaSchema.shape.language,
		family: Route135.lemmaSchema.shape.family,
		kind: Route135.lemmaSchema.shape.kind,
	}),
	z.strictObject({
		language: Route136.lemmaSchema.shape.language,
		family: Route136.lemmaSchema.shape.family,
		kind: Route136.lemmaSchema.shape.kind,
	}),
];
export const lemmaSchemasByLanguage: {
	readonly [L in Dumling.Language]: ZodType<Dumling.Lemma<L>>;
} = {
	de: unionOf<Dumling.Lemma<"de">>(lemmaOptionsDe),
	en: unionOf<Dumling.Lemma<"en">>(lemmaOptionsEn),
	he: unionOf<Dumling.Lemma<"he">>(lemmaOptionsHe),
	nl: unionOf<Dumling.Lemma<"nl">>(lemmaOptionsNl),
};
export const readingSchemasByLanguage: {
	readonly [L in Dumling.Language]: ZodType<Dumling.Reading<L>>;
} = {
	de: unionOf<Dumling.Reading<"de">>(readingOptionsDe),
	en: unionOf<Dumling.Reading<"en">>(readingOptionsEn),
	he: unionOf<Dumling.Reading<"he">>(readingOptionsHe),
	nl: unionOf<Dumling.Reading<"nl">>(readingOptionsNl),
};
export const unitShadowSchemasByLanguage: {
	readonly [L in Dumling.Language]: UnitShadowSchema<L>;
} = {
	de: unionOf<UnitShadow<"de">>(
		unitShadowOptionsDe,
	) as UnitShadowSchema<"de">,
	en: unionOf<UnitShadow<"en">>(
		unitShadowOptionsEn,
	) as UnitShadowSchema<"en">,
	he: unionOf<UnitShadow<"he">>(
		unitShadowOptionsHe,
	) as UnitShadowSchema<"he">,
	nl: unionOf<UnitShadow<"nl">>(
		unitShadowOptionsNl,
	) as UnitShadowSchema<"nl">,
};
export const knowledgeRouteSchemasByLanguage: {
	readonly [L in Dumling.Language]: ZodType<
		Extract<Dumling.LemmaRoute, { language: L }>
	>;
} = {
	de: unionOf<Extract<Dumling.LemmaRoute, { language: "de" }>>(
		knowledgeRouteOptionsDe,
	),
	en: unionOf<Extract<Dumling.LemmaRoute, { language: "en" }>>(
		knowledgeRouteOptionsEn,
	),
	he: unionOf<Extract<Dumling.LemmaRoute, { language: "he" }>>(
		knowledgeRouteOptionsHe,
	),
	nl: unionOf<Extract<Dumling.LemmaRoute, { language: "nl" }>>(
		knowledgeRouteOptionsNl,
	),
};
export const lemmaSchema: ZodType<Dumling.Lemma> = unionOf<Dumling.Lemma>([
	...lemmaOptionsDe,
	...lemmaOptionsEn,
	...lemmaOptionsHe,
	...lemmaOptionsNl,
]);
export const readingSchema: ZodType<Dumling.Reading> = unionOf<Dumling.Reading>(
	[
		...readingOptionsDe,
		...readingOptionsEn,
		...readingOptionsHe,
		...readingOptionsNl,
	],
);
export const adpositionLemmaSchemas = {
	de: Route2.lemmaSchema as unknown as ZodType<
		Dumling.Lemma<"de", "Lexeme", "ADP">
	>,
	en: Route40.lemmaSchema as unknown as ZodType<
		Dumling.Lemma<"en", "Lexeme", "ADP">
	>,
	he: Route72.lemmaSchema as unknown as ZodType<
		Dumling.Lemma<"he", "Lexeme", "ADP">
	>,
	nl: Route101.lemmaSchema as unknown as ZodType<
		Dumling.Lemma<"nl", "Lexeme", "ADP">
	>,
};
export const unitShadowSchema: UnitShadowSchema = unionOf<UnitShadow>([
	...unitShadowOptionsDe,
	...unitShadowOptionsEn,
	...unitShadowOptionsHe,
	...unitShadowOptionsNl,
]) as UnitShadowSchema;
export const knowledgeRouteSchema: ZodType<Dumling.LemmaRoute> =
	unionOf<Dumling.LemmaRoute>([
		...knowledgeRouteOptionsDe,
		...knowledgeRouteOptionsEn,
		...knowledgeRouteOptionsHe,
		...knowledgeRouteOptionsNl,
	]);
