import { translationLanguageValues } from "dumrel";
import type { AuthoredMember } from "../inventories/member.js";
import type { MorphemeCatalogEntry } from "../inventories/morpheme-catalog-types.js";
import type {
	CompiledAuthoredGuide,
	ExampleToken,
	GuideAnchor,
	GuideExample,
	GuidePredicate,
	ReferenceTable,
} from "./types.js";
import {
	checkGuideAccumulatorBands,
	validateMorphemeFormalCues,
} from "./validate-accumulators.js";

/** Maximum character length of a Card-safe Guide `oneLiner` (ADR 0058). */
export const MAX_GUIDE_ONE_LINER_LENGTH = 120;

/** Maximum character length of a localized Note chip label (`chipLabel`). */
export const MAX_GUIDE_CHIP_LABEL_LENGTH = 24;

/** Maximum character length of a closed-class `AuthoredMember.usageTip` (ADR 0058). */
export const MAX_USAGE_TIP_LENGTH = 140;

/** Maximum columns allowed in a ReferenceTable (ADR 0060). */
export const MAX_REFERENCE_TABLE_COLUMNS = 5;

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

/** Languages where `lemma:` triggers require Option A+ homograph narrowing (ADR 0058 / ADR 0060). */
const HOMOGRAPH_GUARDED_LANGUAGES = new Set(["he", "ar", "ru", "ja"]);

/** Languages where sub-word `segments` are CI-banned (ADR 0058). */
const NO_SEGMENT_LANGUAGES = new Set(["ar", "he"]);

/** Click-1 banned async fields in triggers/predicates. */
const CLICK1_BANNED_KEY_PARTS = ["displayForm", "LemmaParadigm", "paradigm"];

const COMBINING_MARK_START_RE = /^\p{Mn}/u;
const HEBREW_NIQQUD_RE = /[\u0591-\u05C7]/u;
const UNPARSED_GENDER_BRACE_RE = /\{[mfnc]:/u;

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

/**
 * Validates Russian token invariants (ADR 0060): NFC normalization, no
 * redundant combining acute accent on `ё`/`Ё`, and no segment starting with a
 * combining mark (`\p{Mn}`).
 */
export function checkRussianTokens(
	contextLabel: string,
	tokens: readonly ExampleToken[],
	issues: string[],
): void {
	for (const token of tokens) {
		if (token.text !== token.text.normalize("NFC")) {
			issues.push(
				`${contextLabel}: Russian token "${token.text}" is not NFC-normalized`,
			);
		}
		if (token.text.includes("ё\u0301") || token.text.includes("Ё\u0301")) {
			issues.push(
				`${contextLabel}: Russian token "${token.text}" puts redundant stress accent on ё`,
			);
		}
		for (const segment of token.segments ?? []) {
			if (segment.text !== segment.text.normalize("NFC")) {
				issues.push(
					`${contextLabel}: Russian segment "${segment.text}" is not NFC-normalized`,
				);
			}
			if (
				segment.text.includes("ё\u0301") ||
				segment.text.includes("Ё\u0301")
			) {
				issues.push(
					`${contextLabel}: Russian segment "${segment.text}" puts redundant stress accent on ё`,
				);
			}
			if (COMBINING_MARK_START_RE.test(segment.text)) {
				issues.push(
					`${contextLabel}: Russian segment "${segment.text}" starts with a combining mark`,
				);
			}
		}
	}
}

function checkTokenSafety(
	contextLabel: string,
	language: string,
	tokens: readonly ExampleToken[],
	issues: string[],
): void {
	for (const token of tokens) {
		if (UNPARSED_GENDER_BRACE_RE.test(token.text)) {
			issues.push(
				`${contextLabel}: unparsed gender highlight brace in token "${token.text}"`,
			);
		}
		if (NO_SEGMENT_LANGUAGES.has(language)) {
			if (token.segments && token.segments.length > 0) {
				issues.push(
					`${contextLabel}: sub-word segments are forbidden on ${language} token "${token.text}" (ADR 0058)`,
				);
			}
			if (language === "he" && token.text.includes("·")) {
				issues.push(
					`${contextLabel}: inline middle-dot forbidden in Hebrew token "${token.text}"`,
				);
			}
		}
		for (const segment of token.segments ?? []) {
			if (COMBINING_MARK_START_RE.test(segment.text)) {
				issues.push(
					`${contextLabel}: segment "${segment.text}" starts with a combining mark (ADR 0060)`,
				);
			}
		}
	}
	if (language === "ru") {
		checkRussianTokens(contextLabel, tokens, issues);
	}
}

function checkExample(
	guideId: string,
	language: string,
	locale: string,
	example: GuideExample,
	issues: string[],
): void {
	const contextLabel = `${guideId} (${locale})`;
	if (example.tokens.length === 0) {
		issues.push(`${contextLabel}: example must have >= 1 token`);
	}
	checkTokenSafety(contextLabel, language, example.tokens, issues);
	if (language === "he" && !example.plainTarget) {
		issues.push(
			`${contextLabel}: Hebrew example requires explicit ktiv male plainTarget (ADR 0058)`,
		);
	}
	if (example.contrast) {
		checkExample(guideId, language, locale, example.contrast, issues);
	}
}

function checkReferenceTableCell(
	cellLabel: string,
	language: string,
	cell: ReferenceTable["rows"][number]["cells"][number],
	byId: ReadonlyMap<string, CompiledAuthoredGuide<string>>,
	issues: string[],
): number {
	const span = cell.colSpan ?? 1;
	if (!Number.isInteger(span) || span < 1) {
		issues.push(`${cellLabel}: invalid colSpan ${span}`);
	}
	if (cell.targetGuideId !== undefined && !byId.has(cell.targetGuideId)) {
		issues.push(
			`${cellLabel}: targetGuideId "${cell.targetGuideId}" references unknown guide`,
		);
	}
	if (cell.target) {
		checkTokenSafety(cellLabel, language, cell.target.tokens, issues);
		if (
			language === "he" &&
			cell.target.tokens.some((token) =>
				HEBREW_NIQQUD_RE.test(token.text),
			) &&
			!cell.plain &&
			!cell.target.plain
		) {
			issues.push(
				`${cellLabel}: vocalized Hebrew cell requires explicit ktiv male plain form (ADR 0060)`,
			);
		}
	}
	return span;
}

function checkReferenceTable(
	guideId: string,
	language: string,
	locale: string,
	table: ReferenceTable,
	byId: ReadonlyMap<string, CompiledAuthoredGuide<string>>,
	issues: string[],
): void {
	const label = `${guideId} (${locale})${table.id ? ` table:${table.id}` : ""}`;
	if (
		table.columns.length === 0 ||
		table.columns.length > MAX_REFERENCE_TABLE_COLUMNS
	) {
		issues.push(
			`${label}: ReferenceTable must have 1..${MAX_REFERENCE_TABLE_COLUMNS} columns, got ${table.columns.length} (ADR 0060)`,
		);
	}
	if (table.groupHeaders) {
		const groupSpan = table.groupHeaders.reduce(
			(sum, header) => sum + header.colSpan,
			0,
		);
		if (groupSpan !== table.columns.length) {
			issues.push(
				`${label}: groupHeaders colSpan sum ${groupSpan} does not match ${table.columns.length} columns`,
			);
		}
	}
	for (const [rowIdx, row] of table.rows.entries()) {
		if (row.targetGuideId !== undefined && !byId.has(row.targetGuideId)) {
			issues.push(
				`${label} row ${rowIdx}: targetGuideId "${row.targetGuideId}" references unknown guide`,
			);
		}
		let colSum = 0;
		for (const [cellIdx, cell] of row.cells.entries()) {
			colSum += checkReferenceTableCell(
				`${label} row ${rowIdx} cell ${cellIdx}`,
				language,
				cell,
				byId,
				issues,
			);
		}
		if (colSum !== table.columns.length) {
			issues.push(
				`${label} row ${rowIdx}: cell colSpan sum ${colSum} does not match ${table.columns.length} columns`,
			);
		}
	}
	for (const [chipIdx, chip] of (table.calloutChips ?? []).entries()) {
		checkTokenSafety(
			`${label} calloutChip ${chipIdx}`,
			language,
			chip.tokens,
			issues,
		);
	}
}

function checkGuideChipLabel(
	guide: CompiledAuthoredGuide<string>,
	locale: string,
	chipLabel: string | undefined,
	issues: string[],
): void {
	if (chipLabel === undefined) {
		if (guide.taxonomy?.role === "feature") {
			issues.push(
				`${guide.id} (${locale}): feature guide requires localized chipLabel (<= ${MAX_GUIDE_CHIP_LABEL_LENGTH} chars)`,
			);
		}
		return;
	}
	if (chipLabel.trim().length === 0) {
		issues.push(`${guide.id} (${locale}): empty chipLabel`);
	} else if (chipLabel.length > MAX_GUIDE_CHIP_LABEL_LENGTH) {
		issues.push(
			`${guide.id} (${locale}): chipLabel length ${chipLabel.length} exceeds ${MAX_GUIDE_CHIP_LABEL_LENGTH}`,
		);
	}
}

function checkGuideCopy(
	guide: CompiledAuthoredGuide<string>,
	byId: ReadonlyMap<string, CompiledAuthoredGuide<string>>,
	issues: string[],
): void {
	const isHub =
		guide.taxonomy?.role === "category" || guide.taxonomy?.role === "group";
	const hasAnchors = guide.anchors.length > 0;
	if (!isHub && guide.level === undefined) {
		issues.push(
			`${guide.id}: non-hub guide requires explicit CEFR level (ADR 0060)`,
		);
	}
	for (const [locale, copy] of Object.entries(guide.copy)) {
		if (!copy) continue;
		if (copy.title.trim().length === 0) {
			issues.push(`${guide.id} (${locale}): empty title`);
		}
		checkGuideChipLabel(guide, locale, copy.chipLabel, issues);
		if (copy.oneLiner.trim().length === 0) {
			issues.push(`${guide.id} (${locale}): empty oneLiner`);
		}
		if (copy.oneLiner.length > MAX_GUIDE_ONE_LINER_LENGTH) {
			issues.push(
				`${guide.id} (${locale}): oneLiner length ${copy.oneLiner.length} exceeds ${MAX_GUIDE_ONE_LINER_LENGTH}`,
			);
		}
		const minBeats = hasAnchors ? 1 : 0;
		if (copy.beats.length < minBeats || copy.beats.length > 4) {
			issues.push(
				`${guide.id} (${locale}): expected ${minBeats}..4 beats, got ${copy.beats.length}`,
			);
		}
		for (const table of copy.tables ?? []) {
			checkReferenceTable(
				guide.id,
				guide.language,
				locale,
				table,
				byId,
				issues,
			);
		}
		for (const example of copy.examples) {
			checkExample(guide.id, guide.language, locale, example, issues);
		}
	}
}

function checkExternalLinks(
	guide: CompiledAuthoredGuide<string>,
	issues: string[],
): void {
	for (const link of guide.externalLinks ?? []) {
		if (!link.url.startsWith("https://")) {
			issues.push(
				`${guide.id}: externalLink "${link.url}" must use https:// (ADR 0060)`,
			);
		}
		if (link.url.includes("canoo.net")) {
			issues.push(
				`${guide.id}: externalLink "${link.url}" uses retired canoo.net domain (ADR 0060)`,
			);
		}
		if (link.label.trim().length === 0) {
			issues.push(`${guide.id}: externalLink has empty label`);
		}
		if (link.source.trim().length === 0) {
			issues.push(`${guide.id}: externalLink has empty source`);
		}
	}
}

function checkGuideAnchor(
	guide: CompiledAuthoredGuide<string>,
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

function checkSingleGuideTaxonomy(
	guide: CompiledAuthoredGuide<string>,
	byId: ReadonlyMap<string, CompiledAuthoredGuide<string>>,
	issues: string[],
): void {
	const tax = guide.taxonomy;
	if (!tax) return;
	if (tax.parentId === guide.id) {
		issues.push(`${guide.id}: taxonomy.parentId cannot reference self`);
	} else if (tax.parentId !== undefined) {
		const parent = byId.get(tax.parentId);
		if (!parent) {
			issues.push(
				`${guide.id}: taxonomy.parentId references unknown guide "${tax.parentId}"`,
			);
		} else if (parent.language !== guide.language) {
			issues.push(
				`${guide.id}: taxonomy.parentId "${tax.parentId}" belongs to language "${parent.language}"`,
			);
		}
	}
	for (const secId of tax.secondaryParentIds ?? []) {
		if (secId === guide.id || secId === tax.parentId) {
			issues.push(
				`${guide.id}: taxonomy.secondaryParentIds cannot repeat self or parentId ("${secId}")`,
			);
			continue;
		}
		const secParent = byId.get(secId);
		if (!secParent) {
			issues.push(
				`${guide.id}: taxonomy.secondaryParentIds references unknown guide "${secId}"`,
			);
		} else if (secParent.language !== guide.language) {
			issues.push(
				`${guide.id}: taxonomy.secondaryParentIds "${secId}" belongs to language "${secParent.language}"`,
			);
		}
	}
}

function checkGuideTaxonomy(
	guides: readonly CompiledAuthoredGuide<string>[],
	byId: ReadonlyMap<string, CompiledAuthoredGuide<string>>,
	issues: string[],
): void {
	for (const guide of guides) {
		checkSingleGuideTaxonomy(guide, byId, issues);
	}
	const visiting = new Set<string>();
	const visited = new Set<string>();
	const visitParent = (id: string) => {
		if (visited.has(id)) return;
		if (visiting.has(id)) {
			issues.push(
				`Cycle detected in taxonomy.parentId tree involving "${id}"`,
			);
			return;
		}
		visiting.add(id);
		const parentId = byId.get(id)?.taxonomy?.parentId;
		if (parentId !== undefined && byId.has(parentId)) {
			visitParent(parentId);
		}
		visiting.delete(id);
		visited.add(id);
	};
	for (const guide of guides) {
		if (guide.taxonomy) visitParent(guide.id);
	}
}

function checkGuideGraph(
	guides: readonly CompiledAuthoredGuide<string>[],
	byId: ReadonlyMap<string, CompiledAuthoredGuide<string>>,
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

	checkGuideTaxonomy(guides, byId, issues);
}

function checkMemberUsageTips(
	members: readonly AuthoredMember[],
	byId: ReadonlyMap<string, CompiledAuthoredGuide<string>>,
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
 * `AuthoredMember.usageTip` / `seeGuideId` declarations against ADR 0058 &
 * ADR 0060 CI gates: unique IDs, acyclic `supersedes` DAG, acyclic `taxonomy`
 * tree, valid references, `oneLiner` & `usageTip` length caps, ReferenceTable
 * column/colSpan/script invariants, trigger prefixes, Click-1 bans, homograph
 * guards, Russian token checks, and `https://` external links.
 */
export function validateGuideCatalog(
	guides: readonly CompiledAuthoredGuide<string>[],
	members: readonly AuthoredMember[] = [],
	morphemes: readonly MorphemeCatalogEntry[] = [],
): readonly string[] {
	const issues: string[] = [];
	const byId = new Map<string, CompiledAuthoredGuide<string>>();

	for (const guide of guides) {
		if (byId.has(guide.id)) {
			issues.push(`Duplicate guide id: ${guide.id}`);
		} else {
			byId.set(guide.id, guide);
		}
	}

	for (const guide of guides) {
		checkGuideCopy(guide, byId, issues);
		checkGuideAccumulatorBands(guide, issues);
		checkExternalLinks(guide, issues);
		for (const anchor of guide.anchors) {
			checkGuideAnchor(guide, anchor, issues);
		}
	}

	checkGuideGraph(guides, byId, issues);
	checkMemberUsageTips(members, byId, issues);
	if (morphemes.length > 0) {
		issues.push(...validateMorphemeFormalCues(guides, morphemes));
	}

	return issues;
}
