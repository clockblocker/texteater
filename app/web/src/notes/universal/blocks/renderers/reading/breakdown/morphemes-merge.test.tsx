import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { morphemeLabel } from "./morpheme-marks";
import { MorphemesLine } from "./morphemes-line";

describe("Case 2 Breakdown UI: Postfix, Transfix, and 1-level Merge atoms (#1394)", () => {
	test("labels Postfix, Transfix, and Merge atoms accessibly", () => {
		expect(
			morphemeLabel({
				letters: "ся",
				kind: "Postfix",
				target: {
					canonicalForm: "-ся",
					family: "Morpheme",
					kind: "Postfix",
					state: "Authored",
					link: null,
				},
			}),
		).toBe("ся, postfix");
		expect(
			morphemeLabel({
				letters: "ספר",
				kind: "Merge",
				target: null,
				parts: [
					{
						canonicalForm: "ס-פ-ר",
						family: "Morpheme",
						kind: "Root",
						state: "Unmet",
						link: null,
					},
					{
						canonicalForm: "קֶטֶל",
						family: "Morpheme",
						kind: "Transfix",
						state: "Authored",
						link: null,
					},
				],
			}),
		).toBe("ספר, ס-פ-ר (root) and קֶטֶל (pattern)");
	});

	test("renders hybrid Hebrew Merge word continuously at rest (ספרייה)", () => {
		const html = renderToStaticMarkup(
			<MorphemesLine
				owner="test-he-library"
				language="he"
				follow={() => {}}
				pieces={[
					{
						letters: "ספר",
						kind: "Merge",
						target: null,
						parts: [
							{
								canonicalForm: "ס-פ-ר",
								family: "Morpheme",
								kind: "Root",
								state: "Unmet",
								link: null,
							},
							{
								canonicalForm: "קֶטֶל",
								family: "Morpheme",
								kind: "Transfix",
								state: "Authored",
								link: null,
							},
						],
					},
					{
						letters: "ייה",
						kind: "Suffix",
						target: {
							canonicalForm: "-ייה",
							family: "Morpheme",
							kind: "Suffix",
							state: "Authored",
							link: null,
						},
					},
				]}
			/>,
		);
		expect(html).toContain('data-kind="Merge"');
		expect(html).toContain("ספר");
		expect(html).toContain("ייה");
		// At rest, no merge chip strip is expanded yet.
		expect(html).not.toContain("data-merge-parts");
	});
});
