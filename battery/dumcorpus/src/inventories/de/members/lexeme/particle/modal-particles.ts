import type * as Dumling from "dumling/types";
import { type AuthoredMember, textTranslations } from "../../../../member.js";
import { modalParticleFacets } from "./modal-particle-facets.js";
import { modalParticleUsageTips } from "./modal-particle-usage-tips.js";
import {
	type ModalParticle,
	type ModalSense,
	modalParticleEntries,
} from "./modal-particles-data.js";

/** A modal particle's Lemma: PART with partType Mod (#734). */
export function modalParticleLemma(canonicalForm: string) {
	return {
		language: "de",
		family: "Lexeme",
		kind: "PART",
		canonicalForm,
		coreFeatures: {
			partType: "Mod",
			polarity: null,
		},
		unitKind: "Lemma",
	} satisfies Dumling.Lemma<"de">;
}

const exactModalReadingTargets: Readonly<Record<string, string>> = {
	mal: "🤏",
	eben: "🤷",
};

function resolveExactModalReadings(
	forms: readonly string[] | undefined,
): Dumling.Reading<"de", "Lexeme", "PART">[] | undefined {
	if (!forms?.length) return undefined;
	const resolved: Dumling.Reading<"de", "Lexeme", "PART">[] = [];
	for (const form of forms) {
		const emoji = exactModalReadingTargets[form];
		if (emoji) {
			resolved.push({
				unitKind: "Reading",
				emojiDescription: emoji,
				lemma: modalParticleLemma(form),
			});
		}
	}
	return resolved.length > 0 ? resolved : undefined;
}

function buildModalRelations(sense: ModalSense) {
	const synonymReadings = resolveExactModalReadings(sense.synonym);
	const nearSynonymReadings = resolveExactModalReadings(sense.nearSynonym);
	if (synonymReadings || nearSynonymReadings) {
		return {
			targetKind: "reading" as const,
			semanticRelations: {
				targetKind: "reading" as const,
				...(synonymReadings ? { synonym: synonymReadings } : {}),
				...(nearSynonymReadings
					? { nearSynonym: nearSynonymReadings }
					: {}),
			},
		};
	}
	const synonym = sense.synonym?.length
		? sense.synonym.map(modalParticleLemma)
		: undefined;
	const nearSynonym = sense.nearSynonym?.length
		? sense.nearSynonym.map(modalParticleLemma)
		: undefined;
	if (!synonym && !nearSynonym) return undefined;
	return {
		targetKind: "lemma" as const,
		semanticRelations: {
			...(synonym ? { synonym } : {}),
			...(nearSynonym ? { nearSynonym } : {}),
		},
	};
}

function modalMember(
	particle: ModalParticle,
	sense: ModalSense,
): AuthoredMember<"de"> {
	const lemma = modalParticleLemma(particle.text);
	const relations = buildModalRelations(sense);
	const key = `${particle.text}/${sense.emoji}`;
	const usageTip = modalParticleUsageTips[key];
	const facets = modalParticleFacets[key] ?? {
		clauseTypes: ["Declarative"] as const,
		pragmaticTone: "Emphasis" as const,
	};
	const isColloquial =
		particle.text === "halt" || key === "einfach/🤩" || key === "schon/😤";
	return {
		lemma,
		reading: { unitKind: "Reading", emojiDescription: sense.emoji, lemma },
		knowledge: {
			transcription: particle.ipa,
			definition: sense.definition,
			translations: {
				en: textTranslations(sense.en),
				ru: textTranslations(sense.ru),
			},
			...(isColloquial ? { register: "Colloquial" as const } : {}),
			...(relations
				? { semanticRelations: relations.semanticRelations }
				: {}),
		},
		functionalFacets: {
			kind: "modalParticle",
			clauseTypes: facets.clauseTypes,
			pragmaticTone: facets.pragmaticTone,
		},
		coverage: {
			transcription: "Authored",
			definition: "Authored",
			translations: { en: "Authored", ru: "Authored" },
			semanticRelationTargetKind: relations?.targetKind ?? "lemma",
			semanticRelations: {
				synonym: sense.synonym?.length ? "Authored" : "ReviewedEmpty",
				nearSynonym: sense.nearSynonym?.length
					? "Authored"
					: "ReviewedEmpty",
				antonym: "ReviewedEmpty",
				nearAntonym: "ReviewedEmpty",
			},
		},
		...(usageTip ? { usageTip } : {}),
		seeGuideId: "de/modal-particles",
	};
}

/**
 * The authored German modal particles other than mal, one member per
 * Reading: PART with partType Mod (#734, Rule de/modal-particle-is-part).
 */
export const modalParticles: readonly AuthoredMember<"de">[] =
	modalParticleEntries.flatMap((particle) =>
		particle.senses.map((sense) => modalMember(particle, sense)),
	);
