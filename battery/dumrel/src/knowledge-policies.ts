import type * as Dumling from "dumling/types";
import { dumrelLanguagePacks } from "./languages/registry.js";
import { lookupLanguageRoute } from "./route-policy.js";
import type { KnowledgeRequestMask } from "./types.js";

/**
 * The aspects the Knowledge Policy applies to a source route, or undefined
 * where no policy covers it. Each language declares its policy in
 * `languages/<L>/pack.ts`.
 */
export function knowledgePolicyMask(
	route: Dumling.LemmaRoute,
): KnowledgeRequestMask | undefined {
	const pack = dumrelLanguagePacks[route.language];
	return "knowledgePolicy" in pack
		? lookupLanguageRoute(pack.knowledgePolicy, route)
		: undefined;
}
