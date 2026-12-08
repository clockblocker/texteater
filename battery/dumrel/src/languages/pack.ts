import type { ParsingError } from "common-utils/validation";
import type * as Dumling from "dumling/types";
import type { Path } from "../issue.js";
import type { LanguageParadigm } from "../paradigm-policy-types.js";
import type { RoutePolicy } from "../route-policy.js";
import type {
	KnowledgeRequestMask,
	ValencyComplement,
	ValencyPattern,
} from "../types.js";

/**
 * One language's Knowledge Policy: the aspects each source route requests,
 * keyed by its Families and Kinds, so a key that names no route fails to
 * type-check.
 */
export type KnowledgePolicy<L extends Dumling.Language> = RoutePolicy<
	L,
	KnowledgeRequestMask
>;

/** Per-language complement shape check over the shared `ValencyComplement` union. */
type ComplementLanguageCheck = (
	complement: ValencyComplement,
	path: Path,
) => ParsingError | undefined;

/** Per-language pattern-level invariant check (e.g. German `Nom` stands only first). */
type PatternLanguageCheck = (
	pattern: ValencyPattern,
	path: Path,
) => ParsingError | undefined;

/** A language's valency route policy and runtime shape/pattern validators. */
export type ValencyPack<
	L extends Dumling.Language,
	Kind extends ValencyComplement<L>["kind"] = ValencyComplement<L>["kind"],
> = {
	readonly policy: RoutePolicy<L, readonly Kind[]>;
	readonly checkComplement: ComplementLanguageCheck;
	readonly checkPattern?: PatternLanguageCheck;
};

/**
 * The single Zod-free runtime seam a language registers in `languages/registry.ts`
 * to plug its Knowledge Policy, Paradigm dimensions/rules, and Valency rules
 * into Dumrel. Authoring Zod schemas stay in `languages/<L>/schema.ts` so the
 * operational entrypoint never imports Zod.
 */
export type DumrelLanguagePack<
	L extends Dumling.Language,
	D extends string = string,
> = {
	readonly language: L;
	readonly knowledgePolicy?: KnowledgePolicy<L>;
	readonly paradigm?: LanguageParadigm<L, D>;
	readonly valency: ValencyPack<L>;
};

export function defineDumrelLanguagePack<
	const L extends Dumling.Language,
	const D extends string = never,
>(pack: DumrelLanguagePack<L, D>): DumrelLanguagePack<L, D> {
	return pack;
}
