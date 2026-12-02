import { normalizeForm } from "../../semantics.js";
import type { LanguageNormalization } from "../types.js";

/** Fold Dutch Unicode digraph ligatures Ĳ/ĳ (U+0132/U+0133) to `ij` (nl/ADR-0008). */
function foldDutchLigatures(value: string): string {
	return value.replaceAll("\u0132", "ij").replaceAll("\u0133", "ij");
}

/** Dutch case-folding and Canonical Form key hooks. */
export const nlNormalization: LanguageNormalization = {
	foldCase: (value) => foldDutchLigatures(value).toLocaleLowerCase("nl"),
	canonicalFormKey: (value) =>
		foldDutchLigatures(normalizeForm(value)).toLocaleLowerCase("nl"),
};
