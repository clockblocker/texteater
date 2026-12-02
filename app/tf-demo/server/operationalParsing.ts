import { parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../shared/supported-target-language";

/**
 * Parses a Dumling unit and checks its unit kind and, when `language` is
 * given, its language. Dumling's `parseUnit` with an `expected` route cannot
 * serve: that route also fixes the Family and Kind.
 */
export function parseUnitAs<
	U extends Dumling.UnitKind,
	L extends Dumling.Language = Dumling.Language,
>(input: unknown, unitKind: U, language?: L): Dumling.Unit<U, L> {
	const parsed = parseUnit(input);
	if (!parsed.success) throw parsed.error;
	if (
		parsed.chain.unitKind !== unitKind ||
		(language !== undefined && parsed.chain.language !== language)
	)
		throw new Error(
			`Expected a Dumling ${unitKind}${language ? ` in ${language}` : ""}.`,
		);
	// Runtime unitKind and language checks cannot narrow the generic Unit<U, L>.
	return parsed.chain.value as Dumling.Unit<U, L>;
}

/**
 * Parses a Dumling unit and checks both its `unitKind` and that its language
 * is one of tf-demo's supported target languages.
 */
function parseSupportedUnitAs<U extends Dumling.UnitKind>(
	input: unknown,
	unitKind: U,
): Dumling.Unit<U, SupportedTargetLanguage> {
	const parsed = parseUnit(input);
	if (!parsed.success) throw parsed.error;
	if (
		parsed.chain.unitKind !== unitKind ||
		!isSupportedTargetLanguage(parsed.chain.language)
	)
		throw new Error(
			`Expected a Dumling ${unitKind} in a supported target language.`,
		);
	return parsed.chain.value as Dumling.Unit<U, SupportedTargetLanguage>;
}

export function parseSupportedLemma(
	input: unknown,
): Dumling.Lemma<SupportedTargetLanguage> {
	return parseSupportedUnitAs(input, "Lemma");
}
export function parseSupportedReading(
	input: unknown,
): Dumling.Reading<SupportedTargetLanguage> {
	return parseSupportedUnitAs(input, "Reading");
}
export function parseSupportedAttestation(
	input: unknown,
): Dumling.Attestation<SupportedTargetLanguage> {
	return parseSupportedUnitAs(input, "Attestation");
}

export function parseGermanReading(input: unknown): Dumling.Reading<"de"> {
	return parseUnitAs(input, "Reading", "de");
}
export function parseGermanSurface(input: unknown): Dumling.Surface<"de"> {
	return parseUnitAs(input, "Surface", "de");
}
export function parseGermanAttestation(
	input: unknown,
): Dumling.Attestation<"de"> {
	return parseUnitAs(input, "Attestation", "de");
}
