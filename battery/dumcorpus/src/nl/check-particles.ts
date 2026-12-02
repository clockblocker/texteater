import type * as Dumling from "dumling/types";
import { dutchParticleMember } from "../inventories/nl/particles.js";

type ParticleIssue = {
	readonly path: string;
	readonly message: string;
};

/**
 * Dutch `PART` is closed (nl/ADR-0008): `niet`, infinitival `te`, and the
 * authored modal particles. Any unlisted Dutch `PART` fails this check.
 */
export function dutchParticleIssues(
	attestation: Dumling.Attestation<"nl">,
): ParticleIssue[] {
	const { lemma } = attestation.surface;
	if (lemma.family !== "Lexeme" || lemma.kind !== "PART") return [];
	if (dutchParticleMember(lemma)) return [];
	return [
		{
			path: "surface.lemma",
			message: `No authored Dutch PART is ${lemma.canonicalForm} ${JSON.stringify(lemma.coreFeatures)}; Dutch PART is niet, infinitival te, and the authored modal particles (nl/closed-part-inventory)`,
		},
	];
}
