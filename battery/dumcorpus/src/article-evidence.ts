import type * as Dumling from "dumling/types";
import { inflectionalBagOf } from "./inflectional-bag.js";

/**
 * An article as its Head's Attestation records it: an owned member, or the
 * shared article of `articleEvidence`. A Fused piece names the Fusion
 * component it realizes (`m` of `im`).
 */
export type ArticleMember = {
	readonly attested: string;
	readonly orthography: string;
	readonly fusion?: {
		readonly components: readonly { readonly surface: string }[];
	};
	readonly component?: number;
};

/**
 * The Head's coordinates its article agrees with. A null coordinate is one
 * the Head does not mark, and any cell matches it. A noun in free gender
 * variation lists its genders, and a cell of any of them agrees: `das` and
 * `der` both agree with *Balg*, Masc and Neut, and `die` does not.
 */
export type ArticleAgreement = {
	readonly case: string | null;
	readonly number: string | null;
	readonly gender: string | readonly string[] | null;
};

/** An article that does not agree with its Head, at a path inside the checked Attestation. */
export type ArticleAgreementIssue = {
	readonly path: string;
	readonly message: string;
};

type ArticleEvidence =
	| { readonly kind: "Owned"; readonly member: number }
	| { readonly kind: "Shared"; readonly article: ArticleMember }
	| { readonly kind: "Hidden" };

/**
 * The case, number and gender a Head shows, whether its Surface or its Core
 * marks them: a noun's or name's gender is its Lemma's, or its Surface's when
 * the Lemma has none (`der Reisende`, `der junge Schwarzkopf`). A noun with a
 * gender set (German `{ mixed: [...] }` or Hebrew `["Fem", "Masc"]`) shows
 * every gender in that set. Languages whose plural drops gender (such as
 * German) discard plural gender in their own checker.
 */
export function headAgreement(surface: Dumling.Surface): ArticleAgreement {
	const core: Readonly<Record<string, unknown>> = surface.lemma.coreFeatures;
	const bag = inflectionalBagOf(surface) ?? {};
	const coordinate = (name: string) => {
		const value = bag[name] ?? core[name];
		return typeof value === "string" ? value : null;
	};
	return {
		case: coordinate("case"),
		number: coordinate("number"),
		gender: genderShown(bag.gender ?? core.gender),
	};
}

function genderShown(value: unknown): string | readonly string[] | null {
	if (typeof value === "string") return value;
	if (
		Array.isArray(value) &&
		value.every((gender) => typeof gender === "string")
	)
		return value;
	if (typeof value !== "object" || value === null || !("mixed" in value))
		return null;
	const { mixed } = value;
	return Array.isArray(mixed) &&
		mixed.every((gender) => typeof gender === "string")
		? mixed
		: null;
}

/**
 * The article a Head's Attestation names as its evidence, owned or shared,
 * with its path inside the Attestation. A NOUN Locution may leave its article
 * evidence out, and a hidden Fusion component spells no article to read.
 */
export function attestedArticle(attestation: Dumling.Attestation):
	| {
			readonly article: ArticleMember;
			readonly path: string;
			readonly kind: "Owned" | "Shared";
	  }
	| undefined {
	if (!("articleEvidence" in attestation)) return undefined;
	const evidence: ArticleEvidence | null | undefined =
		attestation.articleEvidence;
	if (!evidence || evidence.kind === "Hidden") return undefined;
	const [article, path] =
		evidence.kind === "Owned"
			? [
					attestation.members[evidence.member],
					`members.${evidence.member}`,
				]
			: [evidence.article, "articleEvidence.article"];
	if (article === undefined) return undefined;
	return { article, path, kind: evidence.kind };
}
