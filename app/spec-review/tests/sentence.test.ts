import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Sentence } from "../src/client/Sentence";

const noop = () => undefined;

test("renders each Sentence with its record language and RTL direction for Hebrew", () => {
	const german = renderToStaticMarkup(
		createElement(Sentence, {
			language: "de",
			segments: [{ kind: "ResolvableText", text: "Hallo" }],
			units: [],
			noTarget: [],
			hovered: null,
			selected: null,
			onHover: noop,
			onSelect: noop,
		}),
	);
	expect(german).toContain('lang="de"');
	expect(german).not.toContain('dir="rtl"');

	const hebrew = renderToStaticMarkup(
		createElement(Sentence, {
			language: "he",
			segments: [{ kind: "ResolvableText", text: "שלום" }],
			units: [],
			noTarget: [],
			hovered: null,
			selected: null,
			onHover: noop,
			onSelect: noop,
		}),
	);
	expect(hebrew).toContain('lang="he"');
	expect(hebrew).toContain('dir="rtl"');
});
