import type * as Dumling from "dumling/types";
import { dumrelLanguagePacks } from "./languages/registry.js";
import { lookupLanguageRoute } from "./route-policy.js";
import type { ValencyComplement } from "./types.js";

type ComplementKind = ValencyComplement["kind"];

/**
 * The complement kinds a Reading of this Lemma's route may hold; empty takes
 * no frame. Each language declares its policy in `languages/<L>/pack.ts`.
 */
export function allowedComplementKinds(
	lemma: Dumling.LemmaRoute,
): readonly ComplementKind[] {
	const pack = dumrelLanguagePacks[lemma.language];
	return (
		lookupLanguageRoute<readonly ComplementKind[]>(
			pack.valency.policy,
			lemma,
		) ?? []
	);
}
