import type * as Dumling from "dumling/types";
import type { z } from "zod";
import { germanValencyComplementSchema } from "./de/schema.js";
import { englishValencyComplementSchema } from "./en/schema.js";
import { hebrewValencyComplementSchema } from "./he/schema.js";
import { dutchValencyComplementSchema } from "./nl/schema.js";

/**
 * Authoring-only Zod valency complement schemas per language. Kept separate
 * from `languages/registry.ts` so the operational runtime entrypoint never
 * imports Zod.
 */
export const valencyComplementSchemasByLanguage = {
	de: germanValencyComplementSchema,
	en: englishValencyComplementSchema,
	he: hebrewValencyComplementSchema,
	nl: dutchValencyComplementSchema,
} as const satisfies { readonly [L in Dumling.Language]: z.ZodType };
