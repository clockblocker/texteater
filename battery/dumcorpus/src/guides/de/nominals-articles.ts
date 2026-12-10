import type { AuthoredGuide } from "../types.js";

export const germanNominalArticleGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/articles-determiners",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-nominals",
			order: 3,
			nativeTerm: "Artikel & Determinative",
		},
		encounterFacets: ["de:det:article"],
		externalLinks: [
			{
				label: "Articles & Determiners (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#articles",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Artikelwörter (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Artikel/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/adj-declension", "de/cat-case"],
		copy: {
			en: {
				title: "Articles & Determiners (der- vs ein-words)",
				chipLabel: "Articles & determiners",
				oneLiner:
					"'dieser, jeder, welcher' mirror 'der/die/das' everywhere; 'ein, kein, mein' drop their ending in exactly 3 slots.",
				beats: [
					{
						heading:
							"der-words carry a full signal in all 16 slots",
						body: "'dieser' (this), 'jeder' (every), 'welcher' (which), 'mancher', and 'solcher' always display the strong case+gender ending ('dieses Buch, jedem Kind').",
					},
					{
						heading: "ein-words go bare in exactly 3 slots",
						body: "'ein, kein', and possessives ('mein, dein, sein, ihr, unser, euer') match 'der'-endings in 13 of 16 slots — and drop the ending only in Masc Nom ('ein∅'), Neut Nom ('ein∅'), and Neut Acc ('ein∅'). Those 3 empty slots are why mixed adjective declension exists.",
					},
				],
				tables: [
					{
						id: "de-ein-zero-slots",
						caption:
							"The 3 bare 'ein∅' slots (all other 13 match der/die/das)",
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl (kein)", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "==ein∅==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein~~e~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ein∅==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein~~e~~",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Akk",
								cells: [
									{
										targetDsl: "ein~~en~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~e~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ein∅==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein~~e~~",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Dat",
								cells: [
									{
										targetDsl: "ein~~em~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~er~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~em~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "kein~~en~~",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "ein~~es~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~er~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~es~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "kein~~er~~",
										emphasis: "baseline",
									},
								],
							},
						],
						calloutChipsDsl: [
							"ein",
							"kein",
							"mein",
							"dein",
							"sein",
							"ihr",
							"unser",
						],
						takeaway:
							"Only the 3 highlighted slots lack a gender ending on 'ein/kein/mein' — so an adjective after them must supply '-er' or '-es'.",
					},
				],
				examples: [
					{
						dsl: "==dieser== Kaffee (full signal) vs ==mein== heiß==er== Kaffee (bare 'mein' → adj carries '-er').",
						gloss: "this coffee vs my hot coffee.",
					},
				],
			},
			ru: {
				title: "Артикли и детерминативы (der- и ein-слова)",
				chipLabel: "Артикли и детерминативы",
				oneLiner:
					"dieser, jeder, welcher повторяют der/die/das везде; ein, kein, mein теряют окончание ровно в 3 клетках таблицы.",
				beats: [
					{
						heading:
							"Слова группы der всегда показывают род и падеж",
						body: "'dieser' (этот), 'jeder' (каждый), 'welcher' (какой), 'solcher' несут полное окончание во всех 16 клетках ('dieses Haus, jedem Kind').",
					},
					{
						heading: "У группы ein ровно 3 «пустые» клетки",
						body: "'ein, kein' и притяжательные ('mein, dein, sein, ihr, unser, euer') в 13 клетках совпадают с 'der', а окончание сбрасывают только в Nom м. р., Nom ср. р. и Akk ср. р. Именно в этих 3 клетках прилагательное берёт сигнал на себя.",
					},
				],
				tables: [
					{
						id: "de-ein-zero-slots",
						caption:
							"3 пустые клетки 'ein∅' (остальные 13 повторяют der/die/das)",
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн (kein)", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "==ein∅==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein~~e~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ein∅==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein~~e~~",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Akk",
								cells: [
									{
										targetDsl: "ein~~en~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~e~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ein∅==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein~~e~~",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Dat",
								cells: [
									{
										targetDsl: "ein~~em~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~er~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~em~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "kein~~en~~",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "ein~~es~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~er~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "ein~~es~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "kein~~er~~",
										emphasis: "baseline",
									},
								],
							},
						],
						calloutChipsDsl: [
							"ein",
							"kein",
							"mein",
							"dein",
							"sein",
							"ihr",
							"unser",
						],
						takeaway:
							"Только в 3 выделенных клетках у 'ein/kein/mein' нет окончания — и только там прилагательное берёт '-er' или '-es'.",
					},
				],
				examples: [
					{
						dsl: "==dieser== Tee vs ==mein== heiß==er== Tee.",
						gloss: "этот чай ('dieser' сам несёт '-er') vs мой горячий чай ('mein' пуст → '-er' на прилагательном).",
					},
				],
			},
		},
	},
];
