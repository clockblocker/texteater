import { expect, test } from "bun:test";
import {
	escapeXmlText,
	hasTargetStyleMarkup,
	parseDecoratedTranslation,
	stripTranslationMarkup,
	unescapeXmlText,
} from "../../src/translate/markup.js";

test("escapeXmlText and unescapeXmlText round-trip XML syntax characters", () => {
	const raw = "A & B < C > D";
	const escaped = escapeXmlText(raw);
	expect(escaped).toBe("A &amp; B &lt; C &gt; D");
	expect(unescapeXmlText(escaped)).toBe(raw);
});

test("parseDecoratedTranslation preserves bold, italic, and resolved anchors including discontinuous & nested spans", () => {
	const validIds = new Set(["1", "2"]);
	const runs = parseDecoratedTranslation(
		'You <r id="1">go <i>along</i></r> with <b>her</b> and <r id="1"><r id="2"><b>agree</b></r></r>.',
		validIds,
	);
	expect(runs).toEqual([
		{ text: "You ", bold: false, italic: false, resolvedIds: [] },
		{ text: "go ", bold: false, italic: false, resolvedIds: ["1"] },
		{ text: "along", bold: false, italic: true, resolvedIds: ["1"] },
		{ text: " with ", bold: false, italic: false, resolvedIds: [] },
		{ text: "her", bold: true, italic: false, resolvedIds: [] },
		{ text: " and ", bold: false, italic: false, resolvedIds: [] },
		{ text: "agree", bold: true, italic: false, resolvedIds: ["1", "2"] },
		{ text: ".", bold: false, italic: false, resolvedIds: [] },
	]);
});

test("parseDecoratedTranslation recovers gracefully from crossed tags, unknown tags, unknown IDs, and literal math <", () => {
	const validIds = new Set(["1"]);
	const runs = parseDecoratedTranslation(
		'<b>alpha <i>beta</b> gamma</i> <r id="99">ignored-id</r> <script>safe</script> <target>x < 5 &amp; y</target>',
		validIds,
	);
	expect(runs).toEqual([
		{ text: "alpha ", bold: true, italic: false, resolvedIds: [] },
		{ text: "beta", bold: true, italic: true, resolvedIds: [] },
		{ text: " gamma", bold: false, italic: true, resolvedIds: [] },
		{
			text: " ignored-id safe x < 5 & y",
			bold: false,
			italic: false,
			resolvedIds: [],
		},
	]);
	expect(
		stripTranslationMarkup(
			'Ты <r id="1"><i>под</i>держиваешь</r> меня &amp; друга.',
		),
	).toBe("Ты поддерживаешь меня & друга.");
});

test("hasTargetStyleMarkup detects <b> and <i> only inside <target>", () => {
	expect(hasTargetStyleMarkup("<b>Outside</b> <target>plain</target>")).toBe(
		false,
	);
	expect(
		hasTargetStyleMarkup("Outside <target>with <i>italic</i></target>"),
	).toBe(true);
	expect(
		hasTargetStyleMarkup(
			'Outside <target><r id="1">resolved</r> only</target>',
		),
	).toBe(false);
});
