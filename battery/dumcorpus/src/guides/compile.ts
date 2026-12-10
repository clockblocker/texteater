import type * as Dumrel from "dumrel/types";
import { compileGuideExample, compileTargetTokens } from "./example-dsl.js";
import type {
	AuthoredGuide,
	AuthorReferenceTable,
	AuthorReferenceTableCell,
	CompiledAuthoredGuide,
	CompiledLocalizedGuideCopy,
	ReferenceTable,
	ReferenceTableCell,
} from "./types.js";

function compileReferenceTableCell(
	language: string,
	cell: AuthorReferenceTableCell,
): ReferenceTableCell {
	const { targetDsl, morphHints, pitches, ...rest } = cell;
	if (targetDsl === undefined) {
		return rest;
	}
	const compiledTarget = compileTargetTokens(language, targetDsl, {
		...(rest.plain !== undefined ? { plain: rest.plain } : {}),
		...(morphHints !== undefined ? { morphHints } : {}),
		...(pitches !== undefined ? { pitches } : {}),
	});
	const plain = rest.plain ?? compiledTarget.plain;
	return {
		...rest,
		target: compiledTarget,
		...(plain !== undefined ? { plain } : {}),
	};
}

/** Compiles one authored `ReferenceTable` into static, script-safe tokens (ADR 0060). */
function compileReferenceTable(
	language: string,
	table: AuthorReferenceTable,
): ReferenceTable {
	const { rows, calloutChipsDsl, ...rest } = table;
	return {
		...rest,
		rows: rows.map((row) => ({
			...row,
			cells: row.cells.map((cell) =>
				compileReferenceTableCell(language, cell),
			),
		})),
		...(calloutChipsDsl !== undefined
			? {
					calloutChips: calloutChipsDsl.map((chipDsl) =>
						compileTargetTokens(language, chipDsl),
					),
				}
			: {}),
	};
}

/** Compiles one `AuthoredGuide`'s DSL examples and ReferenceTables into static script-safe tokens. */
export function compileAuthoredGuide<L extends string>(
	guide: AuthoredGuide<L>,
): CompiledAuthoredGuide<L> {
	const compiledEntries = Object.entries(guide.copy).flatMap(
		([locale, localized]) => {
			if (!localized) return [];
			const compiled: CompiledLocalizedGuideCopy = {
				title: localized.title,
				...(localized.chipLabel !== undefined
					? { chipLabel: localized.chipLabel }
					: {}),
				oneLiner: localized.oneLiner,
				beats: localized.beats,
				...(localized.tables !== undefined
					? {
							tables: localized.tables.map((table) =>
								compileReferenceTable(guide.language, table),
							),
						}
					: {}),
				examples: localized.examples.map((example) =>
					compileGuideExample(guide.language, example),
				),
				...(localized.l1Contrast !== undefined
					? { l1Contrast: localized.l1Contrast }
					: {}),
			};
			return [[locale, compiled] as const];
		},
	);
	const compiledCopy = Object.fromEntries(compiledEntries) as Readonly<
		{ readonly en: CompiledLocalizedGuideCopy } & Partial<
			Record<Dumrel.TranslationLanguage, CompiledLocalizedGuideCopy>
		>
	>;
	return {
		...guide,
		copy: compiledCopy,
	};
}

/** Compiles an array of authored guides into static token form. */
export function compileAuthoredGuides<L extends string>(
	guides: readonly AuthoredGuide<L>[],
): readonly CompiledAuthoredGuide<L>[] {
	return guides.map((guide) => compileAuthoredGuide(guide));
}
