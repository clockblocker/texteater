import type { AuthoredGuide } from "../types.js";

export const germanAdjectiveComparisonGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/adj-comparison",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-nominals",
			order: 5,
			nativeTerm: "Komparation",
		},
		encounterFacets: ["de:adj:comparison"],
		externalLinks: [
			{
				label: "Comparison of Adjectives (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/adjectives.html#comparison",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/adj-declension"],
		copy: {
			en: {
				title: "Comparison (Komparativ & Superlativ)",
				chipLabel: "Comparison",
				oneLiner:
					"Add '-er' + 'als' for comparatives, 'am ...-sten' (predicative) or 'der ...-ste' (before nouns) for superlatives.",
				beats: [
					{
						heading: "Always '-er', never 'mehr'",
						body: "Unlike English 'more interesting', German uses '-er' even on long adjectives ('interessanter'). Short monosyllables often take an umlaut ('alt → älter, groß → größer').",
					},
					{
						heading: "High-frequency irregulars",
						body: "Memorize the core five: 'gut → besser → am besten', 'viel → mehr → am meisten', 'gern → lieber → am liebsten', 'hoch → höher → am höchsten', 'nah → näher → am nächsten'.",
					},
				],
				examples: [
					{
						dsl: "Dieser Weg ist ==kürzer== ==als== der andere, aber der dritte ist ==am== ~~kürzesten~~.",
						gloss: "This way is shorter than the other, but the third is the shortest.",
					},
				],
			},
			ru: {
				title: "Степени сравнения (Komparativ & Superlativ)",
				chipLabel: "Степени сравнения",
				oneLiner:
					"Сравнительная всегда на -er (+ als), превосходная — am ...-sten после глагола или der ...-ste перед существительным.",
				beats: [
					{
						heading: "Всегда суффикс -er, а не mehr",
						body: "Даже длинные прилагательные берут '-er' ('interessanter, komplizierter'). Многие односложные получают умлаут ('alt → älter, jung → jünger').",
					},
					{
						heading: "Пять главных исключений",
						body: "'gut → besser → am besten', 'viel → mehr → am meisten', 'gern → lieber → am liebsten', 'hoch → höher → am höchsten', 'nah → näher → am nächsten'.",
					},
				],
				examples: [
					{
						dsl: "Heute ist es ==wärmer== ==als== gestern, aber morgen wird es ==am== ~~wärmsten~~.",
						gloss: "Сегодня теплее, чем вчера, а завтра будет теплее всего.",
					},
				],
			},
		},
	},
];
