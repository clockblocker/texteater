import { normalizeForm } from "../../semantics.js";
import type { LanguageNormalization } from "../types.js";

const HEBREW_NIQQUD_AND_CANTILLATION = /[\u0591-\u05C7]/gu;

/**
 * Hebrew case-folding and Canonical Form key hooks. Hebrew has no letter case
 * and folds to itself; `plainFormKey` strips optional niqqud/cantillation
 * marks so pointed clicks still reach the unpointed Spelling Crossroad.
 */
export const heNormalization: LanguageNormalization = {
	foldCase: (value) => value.toLocaleLowerCase("he"),
	canonicalFormKey: (value) => normalizeForm(value).toLocaleLowerCase("he"),
	plainFormKey: (value) =>
		normalizeForm(
			value.replace(HEBREW_NIQQUD_AND_CANTILLATION, ""),
		).toLocaleLowerCase("he"),
};
