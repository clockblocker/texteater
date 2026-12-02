import type { AttestationCheck } from "../attestation-checks.js";
import { dutchArticleAgreementIssues } from "./check-article-agreement.js";
import { dutchExpletiveSpellingIssues } from "./check-expletive-spelling.js";
import { dutchParticleIssues } from "./check-particles.js";
import { dutchPluralOnlyIssues } from "./check-plural-only.js";
import { dutchReflexiveSpellingIssues } from "./check-reflexive-spelling.js";

/** The Dutch Attestation checks, in the order a record reports them. */
export const dutchAttestationChecks: readonly AttestationCheck<"nl">[] = [
	{ check: "ArticleAgreement", issues: dutchArticleAgreementIssues },
	{ check: "ExpletiveSpelling", issues: dutchExpletiveSpellingIssues },
	{ check: "ReflexiveSpelling", issues: dutchReflexiveSpellingIssues },
	{ check: "ClosedPart", issues: dutchParticleIssues },
	{ check: "PluralOnly", issues: dutchPluralOnlyIssues },
];
