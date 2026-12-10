import { v } from "convex/values";
import type * as Dumrel from "dumrel/types";
import { resolveGuideCopy } from "../../../shared/guide-matcher";
import type {
	CompiledAuthoredGuide,
	CompiledTargetSpan,
	GuideExample,
	GuideTaxonomy,
	ReferenceTable,
} from "../../../shared/guide-types";
import { explanationLanguageValidator } from "../../model/coreValidators";
import { guideEncounterValidator } from "./guideEncounters";

const highlightRoleValidator = v.union(
	v.literal("trigger"),
	v.literal("effect"),
	v.literal("contrast"),
	v.literal("masculine"),
	v.literal("feminine"),
	v.literal("neuter"),
	v.literal("common"),
);

const referenceTableToneValidator = v.union(
	v.literal("neutral"),
	v.literal("trigger"),
	v.literal("effect"),
	v.literal("contrast"),
	v.literal("masculine"),
	v.literal("feminine"),
	v.literal("neuter"),
	v.literal("common"),
);

const exampleSegmentValidator = v.object({
	text: v.string(),
	reading: v.optional(v.string()),
	readingMark: v.optional(
		v.object({
			start: v.number(),
			end: v.number(),
			role: highlightRoleValidator,
		}),
	),
	role: v.optional(highlightRoleValidator),
});

const morphHintValidator = v.union(
	v.object({
		kind: v.literal("root"),
		root: v.string(),
		pattern: v.optional(v.string()),
	}),
	v.object({
		kind: v.literal("decomp"),
		expr: v.string(),
	}),
);

const exampleTokenValidator = v.object({
	text: v.string(),
	role: v.optional(highlightRoleValidator),
	segments: v.optional(v.array(exampleSegmentValidator)),
	morphHint: v.optional(morphHintValidator),
	pitch: v.optional(v.string()),
});

const compiledTargetSpanValidator = v.object({
	tokens: v.array(exampleTokenValidator),
	plain: v.optional(v.string()),
});

const baseGuideExampleFields = {
	tokens: v.array(exampleTokenValidator),
	plainTarget: v.optional(v.string()),
	translit: v.optional(v.string()),
	literal: v.optional(v.string()),
	gloss: v.string(),
	variety: v.optional(v.string()),
	ungrammatical: v.optional(v.literal(true)),
};

const guideExampleValidator = v.object({
	...baseGuideExampleFields,
	contrast: v.optional(v.object(baseGuideExampleFields)),
});

const referenceTableColumnValidator = v.object({
	label: v.string(),
	shortHeader: v.optional(v.string()),
	sublabel: v.optional(v.string()),
	tone: v.optional(referenceTableToneValidator),
});

const referenceTableCellValidator = v.object({
	text: v.optional(v.string()),
	target: v.optional(compiledTargetSpanValidator),
	plain: v.optional(v.string()),
	translit: v.optional(v.string()),
	unvoweledVisibility: v.optional(
		v.union(v.literal("visible"), v.literal("hidden")),
	),
	sublabel: v.optional(v.string()),
	emphasis: v.optional(
		v.union(
			v.literal("baseline"),
			v.literal("changed"),
			v.literal("accent"),
			v.literal("note"),
			v.literal("masculine"),
			v.literal("feminine"),
			v.literal("neuter"),
			v.literal("common"),
		),
	),
	colSpan: v.optional(v.number()),
	targetGuideId: v.optional(v.string()),
});

const referenceTableRowValidator = v.object({
	label: v.optional(v.string()),
	sublabel: v.optional(v.string()),
	tone: v.optional(referenceTableToneValidator),
	rowGroup: v.optional(v.string()),
	targetGuideId: v.optional(v.string()),
	cells: v.array(referenceTableCellValidator),
});

const referenceTableValidator = v.object({
	id: v.optional(v.string()),
	caption: v.optional(v.string()),
	scriptMode: v.optional(
		v.union(v.literal("pointed-toggle"), v.literal("dual-inline")),
	),
	collapsible: v.optional(
		v.object({
			label: v.string(),
			defaultOpen: v.optional(v.boolean()),
		}),
	),
	groupHeaders: v.optional(
		v.array(v.object({ label: v.string(), colSpan: v.number() })),
	),
	columns: v.array(referenceTableColumnValidator),
	rows: v.array(referenceTableRowValidator),
	takeaway: v.optional(v.string()),
	calloutChips: v.optional(v.array(compiledTargetSpanValidator)),
});

export const guideTaxonomyValidator = v.object({
	role: v.union(
		v.literal("category"),
		v.literal("group"),
		v.literal("feature"),
	),
	parentId: v.optional(v.string()),
	secondaryParentIds: v.optional(v.array(v.string())),
	order: v.number(),
	nativeTerm: v.optional(v.string()),
	nativeTermTranslit: v.optional(v.string()),
	shortCode: v.optional(v.string()),
});

const guideExternalLinkValidator = v.object({
	label: v.string(),
	url: v.string(),
	source: v.string(),
	language: v.optional(v.string()),
});

const guideLevelValidator = v.union(
	v.literal("A1"),
	v.literal("A2"),
	v.literal("B1"),
	v.literal("B2"),
	v.literal("C1"),
);

export const guideStatusValidator = v.union(
	v.literal("New"),
	v.literal("Seen"),
	v.literal("Dismissed"),
	v.literal("Reopened"),
);

const guideBeatValidator = v.object({
	heading: v.string(),
	body: v.string(),
});

const relatedGuideSummaryValidator = v.object({
	guideId: v.string(),
	title: v.string(),
	oneLiner: v.string(),
	level: v.optional(v.string()),
});

const breadcrumbItemValidator = v.object({
	guideId: v.string(),
	title: v.string(),
	nativeTerm: v.optional(v.string()),
});

const siblingItemValidator = v.object({
	guideId: v.string(),
	title: v.string(),
	shortCode: v.optional(v.string()),
	nativeTerm: v.optional(v.string()),
	isCurrent: v.boolean(),
});

const childGuideItemValidator = v.object({
	guideId: v.string(),
	title: v.string(),
	oneLiner: v.string(),
	level: v.optional(v.string()),
	nativeTerm: v.optional(v.string()),
	shortCode: v.optional(v.string()),
	isSecondary: v.boolean(),
	encounterCount: v.number(),
	encounterFacet: v.optional(v.string()),
});

export const guideDetailValidator = v.object({
	guideId: v.string(),
	language: v.string(),
	scope: v.union(
		v.literal("LexicalUsage"),
		v.literal("Grammar"),
		v.literal("Orthography"),
		v.literal("Contrast"),
	),
	level: v.optional(guideLevelValidator),
	hasAnchors: v.boolean(),
	taxonomy: v.optional(guideTaxonomyValidator),
	locale: explanationLanguageValidator,
	title: v.string(),
	oneLiner: v.string(),
	beats: v.array(guideBeatValidator),
	tables: v.optional(v.array(referenceTableValidator)),
	examples: v.array(guideExampleValidator),
	l1Contrast: v.optional(v.string()),
	externalLinks: v.optional(v.array(guideExternalLinkValidator)),
	relatedGuides: v.array(relatedGuideSummaryValidator),
	breadcrumb: v.array(breadcrumbItemValidator),
	siblings: v.array(siblingItemValidator),
	children: v.array(childGuideItemValidator),
	encounters: v.array(guideEncounterValidator),
	personalAnnotation: v.string(),
	status: guideStatusValidator,
	seenCount: v.number(),
});

function cloneTokens(tokens: CompiledTargetSpan["tokens"]) {
	return tokens.map((t) => ({
		text: t.text,
		...(t.role !== undefined ? { role: t.role } : {}),
		...(t.segments ? { segments: t.segments.map((s) => ({ ...s })) } : {}),
		...(t.morphHint ? { morphHint: { ...t.morphHint } } : {}),
		...(t.pitch !== undefined ? { pitch: t.pitch } : {}),
	}));
}

function cloneTargetSpan(span: CompiledTargetSpan) {
	return {
		tokens: cloneTokens(span.tokens),
		...(span.plain !== undefined ? { plain: span.plain } : {}),
	};
}

type GuideExampleBaseInput = {
	readonly tokens: GuideExample["tokens"];
	readonly plainTarget?: string;
	readonly translit?: string;
	readonly literal?: string;
	readonly gloss: string;
	readonly variety?: string;
	readonly ungrammatical?: true;
};

export function cloneGuideExampleBase(ex: GuideExampleBaseInput) {
	return {
		tokens: cloneTokens(ex.tokens),
		...(ex.plainTarget !== undefined
			? { plainTarget: ex.plainTarget }
			: {}),
		...(ex.translit !== undefined ? { translit: ex.translit } : {}),
		...(ex.literal !== undefined ? { literal: ex.literal } : {}),
		gloss: ex.gloss,
		...(ex.variety !== undefined ? { variety: ex.variety } : {}),
		...(ex.ungrammatical ? { ungrammatical: true as const } : {}),
	};
}

function cloneReferenceTableCell(
	cell: ReferenceTable["rows"][number]["cells"][number],
) {
	return {
		...(cell.text !== undefined ? { text: cell.text } : {}),
		...(cell.target ? { target: cloneTargetSpan(cell.target) } : {}),
		...(cell.plain !== undefined ? { plain: cell.plain } : {}),
		...(cell.translit !== undefined ? { translit: cell.translit } : {}),
		...(cell.unvoweledVisibility !== undefined
			? { unvoweledVisibility: cell.unvoweledVisibility }
			: {}),
		...(cell.sublabel !== undefined ? { sublabel: cell.sublabel } : {}),
		...(cell.emphasis !== undefined ? { emphasis: cell.emphasis } : {}),
		...(cell.colSpan !== undefined ? { colSpan: cell.colSpan } : {}),
		...(cell.targetGuideId !== undefined
			? { targetGuideId: cell.targetGuideId }
			: {}),
	};
}

function cloneReferenceTableRow(row: ReferenceTable["rows"][number]) {
	return {
		...(row.label !== undefined ? { label: row.label } : {}),
		...(row.sublabel !== undefined ? { sublabel: row.sublabel } : {}),
		...(row.tone !== undefined ? { tone: row.tone } : {}),
		...(row.rowGroup !== undefined ? { rowGroup: row.rowGroup } : {}),
		...(row.targetGuideId !== undefined
			? { targetGuideId: row.targetGuideId }
			: {}),
		cells: row.cells.map(cloneReferenceTableCell),
	};
}

export function cloneReferenceTable(table: ReferenceTable) {
	return {
		...(table.id !== undefined ? { id: table.id } : {}),
		...(table.caption !== undefined ? { caption: table.caption } : {}),
		...(table.scriptMode !== undefined
			? { scriptMode: table.scriptMode }
			: {}),
		...(table.collapsible ? { collapsible: { ...table.collapsible } } : {}),
		...(table.groupHeaders
			? { groupHeaders: table.groupHeaders.map((g) => ({ ...g })) }
			: {}),
		columns: table.columns.map((c) => ({ ...c })),
		rows: table.rows.map(cloneReferenceTableRow),
		...(table.takeaway !== undefined ? { takeaway: table.takeaway } : {}),
		...(table.calloutChips
			? { calloutChips: table.calloutChips.map(cloneTargetSpan) }
			: {}),
	};
}

export function cloneTaxonomy(taxonomy: GuideTaxonomy) {
	return {
		role: taxonomy.role,
		order: taxonomy.order,
		...(taxonomy.parentId !== undefined
			? { parentId: taxonomy.parentId }
			: {}),
		...(taxonomy.secondaryParentIds !== undefined
			? { secondaryParentIds: [...taxonomy.secondaryParentIds] }
			: {}),
		...(taxonomy.nativeTerm !== undefined
			? { nativeTerm: taxonomy.nativeTerm }
			: {}),
		...(taxonomy.nativeTermTranslit !== undefined
			? { nativeTermTranslit: taxonomy.nativeTermTranslit }
			: {}),
		...(taxonomy.shortCode !== undefined
			? { shortCode: taxonomy.shortCode }
			: {}),
	};
}

export function buildGuideBreadcrumb(
	guide: CompiledAuthoredGuide,
	byId: ReadonlyMap<string, CompiledAuthoredGuide>,
	explanationLanguage: Dumrel.TranslationLanguage,
) {
	const trail: {
		readonly guideId: string;
		readonly title: string;
		readonly nativeTerm?: string;
	}[] = [];
	const visited = new Set<string>([guide.id]);
	let parentId = guide.taxonomy?.parentId;
	while (parentId !== undefined && !visited.has(parentId)) {
		visited.add(parentId);
		const parent = byId.get(parentId);
		if (!parent) break;
		const { copy } = resolveGuideCopy(parent, explanationLanguage);
		trail.unshift({
			guideId: parent.id,
			title: copy.title,
			...(parent.taxonomy?.nativeTerm !== undefined
				? { nativeTerm: parent.taxonomy.nativeTerm }
				: {}),
		});
		parentId = parent.taxonomy?.parentId;
	}
	return trail;
}

export function buildGuideSiblings(
	guide: CompiledAuthoredGuide,
	allGuides: readonly CompiledAuthoredGuide[],
	explanationLanguage: Dumrel.TranslationLanguage,
) {
	const parentId = guide.taxonomy?.parentId;
	if (parentId === undefined) return [];
	return allGuides
		.filter((candidate) => candidate.taxonomy?.parentId === parentId)
		.sort(
			(a, b) =>
				(a.taxonomy?.order ?? 999) - (b.taxonomy?.order ?? 999) ||
				a.id.localeCompare(b.id),
		)
		.map((sibling) => {
			const { copy } = resolveGuideCopy(sibling, explanationLanguage);
			return {
				guideId: sibling.id,
				title: copy.title,
				...(sibling.taxonomy?.shortCode !== undefined
					? { shortCode: sibling.taxonomy.shortCode }
					: {}),
				...(sibling.taxonomy?.nativeTerm !== undefined
					? { nativeTerm: sibling.taxonomy.nativeTerm }
					: {}),
				isCurrent: sibling.id === guide.id,
			};
		});
}

export function collectChildGuides(
	guide: CompiledAuthoredGuide,
	allGuides: readonly CompiledAuthoredGuide[],
) {
	const isHub =
		guide.taxonomy?.role === "category" || guide.taxonomy?.role === "group";
	if (!isHub) return [];
	return allGuides
		.filter(
			(candidate) =>
				candidate.taxonomy?.parentId === guide.id ||
				candidate.taxonomy?.secondaryParentIds?.includes(guide.id) ===
					true,
		)
		.sort((a, b) => {
			const aSec = a.taxonomy?.parentId !== guide.id ? 1 : 0;
			const bSec = b.taxonomy?.parentId !== guide.id ? 1 : 0;
			if (aSec !== bSec) return aSec - bSec;
			return (
				(a.taxonomy?.order ?? 999) - (b.taxonomy?.order ?? 999) ||
				a.id.localeCompare(b.id)
			);
		});
}

export function sumFacetCounts(
	facetKeys: readonly string[] | undefined,
	countsByFacet: ReadonlyMap<string, number>,
): number {
	let total = 0;
	for (const key of facetKeys ?? []) {
		total += countsByFacet.get(key) ?? 0;
	}
	return total;
}
