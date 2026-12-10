/**
 * Shared validation for consolidated Beat 2 Knowledge responses (`meaning`:
 * definition + translations, and multi-language `translations`). Each aspect
 * and translation language leaf is validated independently so one malformed
 * field records an `InvalidModelOutput` failure without dropping its valid
 * siblings.
 */
import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import { InvalidModelOutput } from "../errors.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import { type AspectContext, checkedChanges, textOf } from "./context.js";
import type { AspectOutput } from "./produce-engine.js";
import { translationsOf } from "./translation-output.js";
import type { KnowledgeChange, KnowledgeFailure } from "./types.js";

function validateLanguageTranslations<L extends SegmentLanguage>(
	context: AspectContext<L>,
	rawTranslations: unknown,
	languages: readonly Dumrel.TranslationLanguage[],
): {
	readonly changes: KnowledgeChange<L>[];
	readonly failures: KnowledgeFailure[];
} {
	const byLanguage = isRecord(rawTranslations) ? rawTranslations : undefined;
	const changes: KnowledgeChange<L>[] = [];
	const failures: KnowledgeFailure[] = [];
	for (const language of languages) {
		const parsed = translationsOf(
			"translations",
			byLanguage?.[language],
			3,
		);
		if (!Array.isArray(parsed)) {
			failures.push({
				aspect: "translations",
				leaf: language,
				code: "InvalidModelOutput",
				message: parsed.message,
			});
			continue;
		}
		const checked = checkedChanges(context, "translations", [
			{
				kind: "Contribute",
				aspect: "translations",
				language,
				value: parsed,
			},
		]);
		if (!Array.isArray(checked)) {
			failures.push({
				aspect: "translations",
				leaf: language,
				code: "InvalidModelOutput",
				message: checked.message,
			});
			continue;
		}
		changes.push(...checked);
	}
	return { changes, failures };
}

/** Validates a multi-language `translations` response leaf-by-leaf. */
export function checkMultiLanguageTranslations<L extends SegmentLanguage>(
	context: AspectContext<L>,
	output: unknown,
	languages: readonly Dumrel.TranslationLanguage[],
): AspectOutput<L> | InvalidModelOutput {
	if (!isRecord(output)) {
		return new InvalidModelOutput({
			stage: "translations",
			message: `Luna answered no object for translations: ${JSON.stringify(output)?.slice(0, 80)}`,
		});
	}
	const { changes, failures } = validateLanguageTranslations(
		context,
		output.translations,
		languages,
	);
	return { changes, failures };
}

/** Validates a combined Beat 2 `meaning` response (definition + requested languages) field-by-field. */
export function checkMeaningOutput<L extends SegmentLanguage>(
	context: AspectContext<L>,
	output: unknown,
	languages: readonly Dumrel.TranslationLanguage[],
	options: { readonly definitionFirst: boolean },
): AspectOutput<L> | InvalidModelOutput {
	if (!isRecord(output)) {
		return new InvalidModelOutput({
			stage: "meaning",
			message: `Luna answered no object for meaning: ${JSON.stringify(output)?.slice(0, 80)}`,
		});
	}
	const definitionChanges: KnowledgeChange<L>[] = [];
	const definitionFailures: KnowledgeFailure[] = [];
	const text = textOf("definition", output.definition);
	if (typeof text !== "string") {
		definitionFailures.push({
			aspect: "definition",
			code: "InvalidModelOutput",
			message: text.message,
		});
	} else {
		const checked = checkedChanges(context, "definition", [
			{ kind: "Contribute", aspect: "definition", value: text },
		]);
		if (!Array.isArray(checked)) {
			definitionFailures.push({
				aspect: "definition",
				code: "InvalidModelOutput",
				message: checked.message,
			});
		} else {
			definitionChanges.push(...checked);
		}
	}
	const translations = validateLanguageTranslations(
		context,
		output.translations,
		languages,
	);
	return options.definitionFirst
		? {
				changes: [...definitionChanges, ...translations.changes],
				failures: [...definitionFailures, ...translations.failures],
			}
		: {
				changes: [...translations.changes, ...definitionChanges],
				failures: [...translations.failures, ...definitionFailures],
			};
}
