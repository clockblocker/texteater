import { translationLanguageValues } from "dumrel";
import type {
	MorphemeCatalogEntry,
	MorphemeFormalCue,
} from "../inventories/morpheme-catalog-types.js";
import type { CompiledAuthoredGuide, GuideAccumulatorBand } from "./types.js";

/** UI budget cap: at most 2 formal morphosyntactic cue pills per morpheme sense (ADR 0061). */
const MAX_FORMAL_CUES_PER_SENSE = 2;

function checkLocalizedMap(
	context: string,
	field: string,
	copy: Readonly<Record<string, string | undefined>>,
	issues: string[],
): void {
	for (const lang of translationLanguageValues) {
		const value = copy[lang];
		if (!value || value.trim().length === 0) {
			issues.push(`${context}: ${field}.${lang} must be non-empty`);
		}
	}
}

/** Validates `accumulatorBands` declarations on one Authored Guide (ADR 0061). */
export function checkGuideAccumulatorBands(
	guide: CompiledAuthoredGuide<string>,
	issues: string[],
): void {
	const bands = guide.accumulatorBands;
	if (!bands || bands.length === 0) return;

	const seenBandIds = new Set<string>();
	for (const band of bands) {
		const ctx = `${guide.id} accumulatorBand "${band.id}"`;
		if (band.id.trim().length === 0) {
			issues.push(`${guide.id}: accumulatorBand has empty id`);
			continue;
		}
		if (seenBandIds.has(band.id)) {
			issues.push(
				`${guide.id}: duplicate accumulatorBand id "${band.id}"`,
			);
		} else {
			seenBandIds.add(band.id);
		}
		if (
			band.source === "facet" &&
			(!band.facetKey || band.facetKey.trim().length === 0)
		) {
			issues.push(
				`${ctx}: facet-sourced band requires non-empty facetKey`,
			);
		}
		if (band.source === "morpheme" && band.facetKey !== undefined) {
			issues.push(`${ctx}: morpheme-sourced band must not set facetKey`);
		}
		checkLocalizedMap(ctx, "label", band.label, issues);
		checkLocalizedMap(ctx, "shortLabel", band.shortLabel, issues);
		if (band.note !== undefined) {
			checkLocalizedMap(ctx, "note", band.note, issues);
		}
	}
}

function checkSingleFormalCue(input: {
	readonly entry: MorphemeCatalogEntry;
	readonly senseIndex: number;
	readonly derivedGender?: string;
	readonly cue: MorphemeFormalCue;
	readonly guideById: ReadonlyMap<string, CompiledAuthoredGuide<string>>;
	readonly bandByKey: ReadonlyMap<string, GuideAccumulatorBand>;
	readonly seenTargets: Set<string>;
	readonly issues: string[];
}): void {
	const {
		entry,
		senseIndex,
		derivedGender,
		cue,
		guideById,
		bandByKey,
		seenTargets,
		issues,
	} = input;
	const ctx = `${entry.language}:${entry.kind}:${entry.canonicalForm}[sense ${senseIndex}] cue (${cue.guideId}#${cue.bandId})`;
	const targetKey = `${cue.guideId}#${cue.bandId}`;
	if (seenTargets.has(targetKey)) {
		issues.push(`${ctx}: duplicate formalCue target on same sense`);
	} else {
		seenTargets.add(targetKey);
	}

	const guide = guideById.get(cue.guideId);
	if (!guide) {
		issues.push(`${ctx}: references unknown guide "${cue.guideId}"`);
		return;
	}
	if (guide.language !== entry.language) {
		issues.push(
			`${ctx}: guide language "${guide.language}" does not match morpheme language "${entry.language}"`,
		);
	}
	const band = bandByKey.get(targetKey);
	if (!band) {
		issues.push(
			`${ctx}: references unknown accumulatorBand "${cue.bandId}" on guide "${cue.guideId}"`,
		);
		return;
	}
	if (band.source !== "morpheme") {
		issues.push(
			`${ctx}: morpheme formalCue must target a morpheme-sourced band (got "${band.source}")`,
		);
	}
	if (cue.label !== undefined) {
		checkLocalizedMap(ctx, "label", cue.label, issues);
	}
	if (cue.condition !== undefined) {
		checkLocalizedMap(ctx, "condition", cue.condition, issues);
	}
	if (
		derivedGender !== undefined &&
		(cue.certainty === "always" || cue.certainty === "usually") &&
		band.expectedMatch?.feature === "gender" &&
		band.expectedMatch.value !== derivedGender
	) {
		issues.push(
			`${ctx}: band expectedMatch gender "${String(band.expectedMatch.value)}" contradicts sense.derivedGender "${derivedGender}"`,
		);
	}
}

/**
 * Validates per-sense `formalCues` across the curated morpheme catalog against
 * authored Guide `accumulatorBands` (ADR 0061).
 */
export function validateMorphemeFormalCues(
	guides: readonly CompiledAuthoredGuide<string>[],
	morphemes: readonly MorphemeCatalogEntry[],
): readonly string[] {
	const issues: string[] = [];
	const guideById = new Map<string, CompiledAuthoredGuide<string>>();
	const bandByKey = new Map<string, GuideAccumulatorBand>();
	for (const guide of guides) {
		guideById.set(guide.id, guide);
		for (const band of guide.accumulatorBands ?? []) {
			bandByKey.set(`${guide.id}#${band.id}`, band);
		}
	}

	for (const entry of morphemes) {
		for (const [senseIndex, sense] of entry.senses.entries()) {
			const cues = sense.formalCues;
			if (!cues || cues.length === 0) continue;
			if (cues.length > MAX_FORMAL_CUES_PER_SENSE) {
				issues.push(
					`${entry.language}:${entry.kind}:${entry.canonicalForm}[sense ${senseIndex}]: formalCues count ${cues.length} exceeds cap ${MAX_FORMAL_CUES_PER_SENSE}`,
				);
			}
			const seenTargets = new Set<string>();
			for (const cue of cues) {
				checkSingleFormalCue({
					entry,
					senseIndex,
					...(sense.derivedGender !== undefined
						? { derivedGender: sense.derivedGender }
						: {}),
					cue,
					guideById,
					bandByKey,
					seenTargets,
					issues,
				});
			}
		}
	}

	return issues;
}
