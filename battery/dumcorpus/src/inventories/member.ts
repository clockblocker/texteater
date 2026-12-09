import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";

/**
 * The languages with an Authored Inventory. Registering a language's
 * inventory in `registry.ts` adds it here.
 */
export type InventoryLanguage = "de" | "nl";

/** An authored unit is closed-class, never Foreign, so its Reading has an Emoji Description. */
type AuthoredFamily<L extends Dumling.Language> = Exclude<
	Dumling.Family<L>,
	"Foreign"
>;

/**
 * An authored member of language `L`'s inventory. dumcorpus's inventory tests
 * check every member with Dumling and Dumrel and against its route's
 * Knowledge policy (ADR 0021).
 */
export type AuthoredMember<L extends InventoryLanguage = InventoryLanguage> =
	L extends InventoryLanguage
		? {
				readonly lemma: Dumling.Lemma<L, AuthoredFamily<L>>;
				readonly reading: Dumling.Reading<L, AuthoredFamily<L>>;
				readonly knowledge: Dumrel.ReadingKnowledge;
				/**
				 * Optional one-line L1 pragmatic hint (<= 140 chars, complete across
				 * supported L1s when present; ADR 0058). Excluded from Dumrel's
				 * Knowledge Policy and superseded when an Authored Guide matches.
				 */
				readonly usageTip?: Readonly<
					Record<Dumrel.TranslationLanguage, string>
				>;
				/** Optional Authored Guide slug linked alongside `usageTip` (ADR 0058). */
				readonly seeGuideId?: string;
				readonly coverage: {
					readonly transcription: string;
					readonly definition: string;
					readonly translations: Readonly<Record<string, string>>;
					readonly semanticRelations: Readonly<
						Record<string, string>
					>;
					readonly semanticRelationTargetKind: string;
					/** A Locution's Locution Type: Authored, or ReviewedEmpty when it has none (ADR 0039). */
					readonly locutionType?: string;
				};
			}
		: never;

/**
 * The Translations of a closed-class table's glosses: each gloss one Text
 * piece, since none governs a preposition or takes a Slot (ADR 0055).
 */
export const textTranslations = (
	glosses: readonly string[],
): Dumrel.Translation[] => glosses.map((text) => [{ kind: "Text", text }]);
