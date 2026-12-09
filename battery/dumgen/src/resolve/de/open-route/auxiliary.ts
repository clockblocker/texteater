import {
	type AuthoredMember,
	authoredRealizations,
	auxiliarySurfaceFeatures,
	germanAuxiliaryReadings,
} from "dumcorpus/inventories";
import { auxiliaryUses } from "../prompts.js";
import type { Member } from "../target.js";
import { type AuxiliaryEvidence, fold, spellingOf } from "./shape.js";

/** The features one auxiliary use sets, as dumcorpus authors them. */
export type AuxiliaryFeatures =
	(typeof auxiliarySurfaceFeatures)[number]["features"];

/** An authored AUX Reading's use, by Canonical Form and Emoji Description (`werden 🔄`). */
export const auxiliaryUse = ({ lemma, reading }: AuthoredMember) =>
	`${lemma.canonicalForm} ${reading.emojiDescription}`;

/**
 * The authored AUX uses a member's word realizes, by Canonical Form and
 * Emoji Description: a fused piece's word is the one its Segment stands
 * for (the Bis of Biste is bist, #1342).
 */
export function auxiliaryUsesOf(member: Member): readonly string[] {
	const spelled = fold(spellingOf(member));
	return [
		...new Set(
			authoredRealizations
				.filter(
					(realization) =>
						realization.member.lemma.kind === "AUX" &&
						fold(realization.spelled) === spelled,
				)
				.map(({ member: authored }) => auxiliaryUse(authored)),
		),
	].filter((use) => use in auxiliaryUses);
}

/**
 * The Surface features an auxiliary's use makes (ADR 0022, ADR 0026), by
 * use, as dumcorpus authors them for its AUX members.
 */
export const auxiliaryFeatures: ReadonlyMap<string, AuxiliaryFeatures> =
	new Map(
		auxiliarySurfaceFeatures.map(({ member, features }) => [
			auxiliaryUse(member),
			features,
		]),
	);

const isGermanAuxiliaryCanonicalForm = (
	value: string,
): value is AuxiliaryEvidence["canonicalForm"] =>
	value === "haben" ||
	value === "sein" ||
	value === "werden" ||
	value === "bekommen" ||
	value === "lassen";

/**
 * Each authored German AUX Reading's structured evidence entry, keyed by its
 * `auxiliaryUse` (`werden 💭`, `haben 📌`, etc.), so every judged auxiliary —
 * including periphrastic uses that set no Surface feature — is preserved.
 */
export const auxiliaryEvidenceByUse: ReadonlyMap<string, AuxiliaryEvidence> =
	new Map(
		germanAuxiliaryReadings.flatMap((member) => {
			const { canonicalForm } = member.lemma;
			if (!isGermanAuxiliaryCanonicalForm(canonicalForm)) return [];
			return [
				[
					auxiliaryUse(member),
					{
						canonicalForm,
						emojiDescription: member.reading.emojiDescription,
					},
				] as const,
			];
		}),
	);
