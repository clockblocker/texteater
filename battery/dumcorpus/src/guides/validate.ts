import { translationLanguageValues } from "dumrel";
import type { AuthoredMember } from "../inventories/member.js";
import type {
	CompiledAuthoredGuide,
	GuideAnchor,
	GuideExample,
	GuidePredicate,
} from "./types.js";

/** Maximum character length of a Card-safe Guide `oneLiner` (ADR 0058). */
export const MAX_GUIDE_ONE_LINER_LENGTH = 120;

/** Maximum character length of a closed-class `AuthoredMember.usageTip` (ADR 0058). */
export const MAX_USAGE_TIP_LENGTH = 140;

const ALLOWED_TRIGGER_PREFIXES = new Set([
	"reading",
	"lemma",
	"fusion",
	"fusionComponent",
	"fusionCombo",
	"articleEvidence",
	"orthography",
	"relation",
	"morpheme",
	"valency",
	"feature",
	"tag",
	"route",
]);

/** Languages where `lemma:` triggers require Option A+ homograph narrowing. */
const HOMOGRAPH_GUARDED_LANGUAGES = new Set(["he", "ar", "ru"]);

/** Languages where sub-word `segments` are CI-banned (ADR 0058). */
const NO_SEGMENT_LANGUAGES = new Set(["ar", "he"]);

/** Click-1 banned async fields in triggers/predicates. */
const CLICK1_BANNED_KEY_PARTS = ["displayForm", "LemmaParadigm", "paradigm"];

function hasHomographNarrowing(predicate: GuidePredicate | undefined): boolean {
	if (!predicate) return false;
	if (
		predicate.lemma?.coreFeatures &&
		Object.keys(predicate.lemma.coreFeatures).length > 0
	) {
		return true;
	}
	return Boolean(
		predicate.allOf?.some((child) => hasHomographNarrowing(child)),
	);
}

function checkExample(
	guideId: string,
	language: string,
	locale: string,
	example: GuideExample,
	issues: string[],
): void {
	if (example.tokens.length === 0) {
		issues.push(`${guideId} (${locale}): example must have >= 1 token`);
	}
	if (NO_SEGMENT_LANGUAGES.has(language)) {
		checkSemiticExample(guideId, language, locale, example, issues);
	}
	if (example.contrast) {
		checkExample(guideId, language, locale, example.contrast, issues);
	}
}

function checkSemiticExample(
	guideId: string,
	language: string,
	locale: string,
	example: GuideExample,
	issues: string[],
): void {
	for (const token of example.tokens) {
		if (token.segments && token.segments.length > 0) {
			issues.push(
				`${guideId} (${locale}): sub-word segments are forbidden on ${language} token "${token.text}" (ADR 0058)`,
			);
		}
		if (language === "he" && token.text.includes("·")) {
			issues.push(
				`${guideId} (${locale}): inline middle-dot forbidden in Hebrew token "${token.text}"`,
			);
		}
	}
	if (language === "he" && !example.plainTarget) {
		issues.push(
			`${guideId} (${locale}): Hebrew example requires explicit ktiv male plainTarget (ADR 0058)`,
		);
	}
}

function checkGuideCopy(guide: CompiledAuthoredGuide, issues: string[]): void {
	for (const [locale, copy] of Object.entries(guide.copy)) {
		if (!copy) continue;
		if (copy.title.trim().length === 0) {
			issues.push(`${guide.id} (${locale}): empty title`);
		}
		if (copy.oneLiner.trim().length === 0) {
			issues.push(`${guide.id} (${locale}): empty oneLiner`);
		}
		if (copy.oneLiner.length > MAX_GUIDE_ONE_LINER_LENGTH) {
			issues.push(
				`${guide.id} (${locale}): oneLiner length ${copy.oneLiner.length} exceeds ${MAX_GUIDE_ONE_LINER_LENGTH}`,
			);
		}
		if (copy.beats.length === 0 || copy.beats.length > 4) {
			issues.push(
				`${guide.id} (${locale}): expected 1..4 beats, got ${copy.beats.length}`,
			);
		}
		for (const example of copy.examples) {
			checkExample(guide.id, guide.language, locale, example, issues);
		}
	}
}

function checkGuideAnchor(
	guide: CompiledAuthoredGuide,
	anchor: GuideAnchor,
	issues: string[],
): void {
	const prefix = anchor.triggerKey.split(":")[0] ?? "";
	if (!ALLOWED_TRIGGER_PREFIXES.has(prefix)) {
		issues.push(
			`${guide.id}: unsupported triggerKey prefix "${prefix}" in "${anchor.triggerKey}"`,
		);
	}
	if (anchor.noteScopes.length === 0) {
		issues.push(
			`${guide.id}: anchor "${anchor.triggerKey}" must declare at least one noteScope`,
		);
	}
	const whereJson = JSON.stringify(anchor.where ?? null);
	for (const banned of CLICK1_BANNED_KEY_PARTS) {
		if (anchor.triggerKey.includes(banned) || whereJson.includes(banned)) {
			issues.push(
				`${guide.id}: Click-1 banned async field "${banned}" in anchor "${anchor.triggerKey}"`,
			);
		}
	}
	if (
		prefix === "lemma" &&
		HOMOGRAPH_GUARDED_LANGUAGES.has(guide.language) &&
		!hasHomographNarrowing(anchor.where)
	) {
		issues.push(
			`${guide.id}: lemma anchor "${anchor.triggerKey}" on ${guide.language} requires coreFeatures narrowing (ADR 0058)`,
		);
	}
}

function checkGuideGraph(
	guides: readonly CompiledAuthoredGuide[],
	byId: ReadonlyMap<string, CompiledAuthoredGuide>,
	issues: string[],
): void {
	for (const guide of guides) {
		for (const target of guide.supersedes ?? []) {
			if (!byId.has(target)) {
				issues.push(
					`${guide.id}: supersedes unknown guide "${target}"`,
				);
			}
		}
		for (const related of guide.relatedGuides ?? []) {
			if (!byId.has(related)) {
				issues.push(
					`${guide.id}: relatedGuides references unknown guide "${related}"`,
				);
			}
		}
	}

	const visiting = new Set<string>();
	const visited = new Set<string>();
	const visit = (id: string) => {
		if (visited.has(id)) return;
		if (visiting.has(id)) {
			issues.push(`Cycle detected in supersedes DAG involving "${id}"`);
			return;
		}
		visiting.add(id);
		const guide = byId.get(id);
		for (const next of guide?.supersedes ?? []) {
			if (byId.has(next)) visit(next);
		}
		visiting.delete(id);
		visited.add(id);
	};
	for (const guide of guides) visit(guide.id);
}

function checkMemberUsageTips(
	members: readonly AuthoredMember[],
	byId: ReadonlyMap<string, CompiledAuthoredGuide>,
	issues: string[],
): void {
	for (const member of members) {
		const label = `${member.lemma.language}/${member.lemma.kind}/${member.lemma.canonicalForm} ${member.reading.emojiDescription}`;
		if (member.usageTip !== undefined) {
			for (const lang of translationLanguageValues) {
				const tip = member.usageTip[lang];
				if (!tip || tip.trim().length === 0) {
					issues.push(
						`AuthoredMember ${label}: usageTip missing required language "${lang}" (ADR 0021 / ADR 0058)`,
					);
				} else if (tip.length > MAX_USAGE_TIP_LENGTH) {
					issues.push(
						`AuthoredMember ${label}: usageTip.${lang} length ${tip.length} exceeds ${MAX_USAGE_TIP_LENGTH}`,
					);
				}
			}
		}
		if (member.seeGuideId !== undefined && !byId.has(member.seeGuideId)) {
			issues.push(
				`AuthoredMember ${label}: seeGuideId "${member.seeGuideId}" references unknown guide`,
			);
		}
	}
}

/**
 * Validates the complete compiled Authored Guide catalog and any
 * `AuthoredMember.usageTip` / `seeGuideId` declarations against ADR 0058 CI
 * gates: unique IDs, acyclic `supersedes` DAG, valid references, `oneLiner` &
 * `usageTip` length caps, trigger prefixes, Click-1 bans, homograph guards,
 * and script-safe example invariants.
 */
export function validateGuideCatalog(
	guides: readonly CompiledAuthoredGuide[],
	members: readonly AuthoredMember[] = [],
): readonly string[] {
	const issues: string[] = [];
	const byId = new Map<string, CompiledAuthoredGuide>();

	for (const guide of guides) {
		if (byId.has(guide.id)) {
			issues.push(`Duplicate guide id: ${guide.id}`);
		} else {
			byId.set(guide.id, guide);
		}
		checkGuideCopy(guide, issues);
		for (const anchor of guide.anchors) {
			checkGuideAnchor(guide, anchor, issues);
		}
	}

	checkGuideGraph(guides, byId, issues);
	checkMemberUsageTips(members, byId, issues);

	return issues;
}
