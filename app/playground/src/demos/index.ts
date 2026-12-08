import { type ComponentType, type LazyExoticComponent, lazy } from "react";

/**
 * Every demo, in index order. A demo lives in `./<slug>/index.tsx`, whose
 * default export is the component the frame renders; everything else it
 * needs stays in its folder.
 */
type Demo = {
	readonly slug: string;
	readonly title: string;
	/** One line for the index. */
	readonly description: string;
	/** The apps the concept comes from. */
	readonly inspiration: readonly string[];
	readonly Component: LazyExoticComponent<ComponentType>;
};

export const demos: readonly Demo[] = [
	{
		slug: "never-cover-word",
		title: "Never cover the word",
		description:
			"The Deck beside the sentence, never covering it; the text scrolls to make room.",
		inspiration: ["KOReader"],
		Component: lazy(() => import("./never-cover-word")),
	},
	{
		slug: "progressive-results",
		title: "Progressive results",
		description:
			"A placeholder Card per source, each filling in as its result arrives.",
		inspiration: ["Readest"],
		Component: lazy(() => import("./progressive-results")),
	},
	{
		slug: "lemma-hop",
		title: "Lemma hop",
		description: "Hop from the clicked form to its lemma.",
		inspiration: ["Lute"],
		Component: lazy(() => import("./lemma-hop")),
	},
	{
		slug: "hover-preview",
		title: "Hover preview",
		description:
			"⌘-hover a link in a Card for a fleeting preview that nests, pins and expands into a Sheet with history.",
		inspiration: ["Obsidian", "Hover Editor", "Quartz", "Path of Exile 2"],
		Component: lazy(() => import("./hover-preview")),
	},
	{
		slug: "interlinear-gloss",
		title: "Interlinear gloss",
		description:
			"An Attestation Card glosses the syntax into the Surface, and a Surface Card glosses the inflection into the lemma.",
		inspiration: ["Leipzig Glossing Rules", "Interlinear books"],
		Component: lazy(() => import("./interlinear-gloss")),
	},
	{
		slug: "morph-steps",
		title: "Morph steps",
		description:
			"An Attestation Card animates the syntax into the Surface, and a Surface Card animates the inflection into the lemma.",
		inspiration: ["Keynote Magic Move", "Duolingo"],
		Component: lazy(() => import("./morph-steps")),
	},
	{
		slug: "surface-heading",
		title: "Surface heading",
		description:
			"How a Surface Note heads its form when no Reading, and so no frame, is in context.",
		inspiration: ["Wiktionary", "DWDS"],
		Component: lazy(() => import("./surface-heading")),
	},
	{
		slug: "surface-bridge",
		title: "Surface bridge",
		description:
			"Adaptive hairline collar vs. Deterministic tails side-by-side: Morph Lathe, Encounter Stages, Wardrobe Swap, and 5-Axis Cover Sheet when selecting cards below the Reading.",
		inspiration: [
			"Graspable Math",
			"Bret Victor",
			"Andy Matuschak",
			"JPDB",
		],
		Component: lazy(() => import("./surface-bridge")),
	},
	{
		slug: "grammar-portal",
		title: "Grammar portal",
		description:
			"Deductive Bloom Cell (2×2 Confusion Square, Syncretism X-Ray, Sighting Dots) vs. Inductive Echo Loom (spine-aligned reading constellations) when selecting cards below the Reading.",
		inspiration: ["Edward Tufte", "Netzverb", "Lute", "Sefaria"],
		Component: lazy(() => import("./grammar-portal")),
	},
	{
		slug: "elastic-sentence",
		title: "Elastic sentence",
		description:
			"SVG governor arcs, inline fusion cracks, and magnetic Satzklammer telescoping driven by the cards below Reading, comparing Reflow Mode vs. Page Mode.",
		inspiration: ["Bret Victor", "Leipzig Glossing Rules", "Mirinae"],
		Component: lazy(() => import("./elastic-sentence")),
	},
];
