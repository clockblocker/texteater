import type * as Dumling from "dumling/types";
import {
	type ArticleAgreement,
	type ArticleAgreementIssue,
	attestedArticle,
	headAgreement,
} from "../article-evidence.js";
import {
	dutchArticleCell,
	dutchArticleSpellings,
} from "../inventories/nl/articles.js";

function describe(head: ArticleAgreement): string {
	const gender =
		typeof head.gender === "string" || head.gender === null
			? head.gender
			: head.gender.join("|");
	const marked = [gender, head.number].filter((value) => value !== null);
	return marked.length > 0 ? marked.join(".") : "any cell";
}

/**
 * Checks that a Dutch Attestation's owned or shared article agrees with its
 * Head (`de` for Com Sing or any Plur, `het` for Neut Sing, `een` for any
 * Sing; mixed Com/Neut nouns accept both `de` and `het`; nl/ADR-0008).
 */
export function dutchArticleAgreementIssues(
	attestation: Dumling.Attestation<"nl">,
): ArticleAgreementIssue[] {
	const found = attestedArticle(attestation);
	if (found === undefined) return [];
	const { article, path } = found;
	const { surface } = attestation;
	const rawHead = headAgreement(surface);
	// Dutch plural agreement has no gender distinction.
	const head: ArticleAgreement =
		rawHead.number === "Plur" ? { ...rawHead, gender: null } : rawHead;
	if (
		found.kind === "Owned" &&
		surface.lemma.kind === "PROPN" &&
		head.number !== "Plur" &&
		head.gender === null
	)
		return [
			{
				path: "surface.inflectionalFeatures.gender",
				message: `${surface.lemma.canonicalForm} owns ${article.attested}, so its Surface marks the gender the article shows`,
			},
		];
	if (dutchArticleSpellings(article) === undefined) return [];
	return dutchArticleCell(article, head) === undefined
		? [
				{
					path,
					message: `${article.attested} names no Dutch article cell (de, het, een) for ${describe(head)}`,
				},
			]
		: [];
}
