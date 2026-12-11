import type { AuthoredGuide } from "../types.js";

export const germanWeakNounGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/n-deklination",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-case",
			secondaryParentIds: ["de/cat-nominals"],
			order: 6,
			shortCode: "n-Dekl.",
			nativeTerm: "n-Deklination",
		},
		encounterFacets: ["de:noun:n-deklination"],
		accumulatorBands: [
			{
				id: "weak-masc",
				order: 1,
				source: "morpheme",
				visibility: "skeleton",
				tone: "masculine",
				label: {
					en: "Weak masculine suffixes (n-Deklination)",
					ru: "Суффиксы слабого склонения (n-Deklination)",
				},
				shortLabel: { en: "n-Deklination", ru: "n-Deklination" },
				note: {
					en: "Add -(e)n in Accusative, Dative, and Genitive singular (always der).",
					ru: "Принимают -(e)n в Accusativ, Dativ и Genitiv ед. ч. (всегда der).",
				},
				expectedMatch: { feature: "gender", value: "Masc" },
			},
		],
		externalLinks: [
			{
				label: "Weak Masculine Nouns (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#weak",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Schwache Deklination / n-Deklination (LEO)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Flektieren/Deklination/Schwach.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/case-acc", "de/case-gen", "de/gender"],
		copy: {
			en: {
				title: "n-Deklination (weak masculine nouns)",
				chipLabel: "Weak masculine (n)",
				oneLiner:
					"A small club of masculine nouns ('Mensch, Student, Kollege') add '-(e)n' in EVERY singular case except Nominative.",
				beats: [
					{
						heading: "How to spot members",
						body: "Almost all are masculine and animate: masculine nouns ending in '-e' ('der Junge, der Kollege, der Kunde'), Latin/Greek loanwords ending in '-ent, -ant, -ist, -at, -oge' ('der Student, der Tourist'), plus classics 'der Mensch, der Herr, der Nachbar'.",
					},
					{
						heading: "Don't mistake singular '-en' for plural",
						body: "In 'Ich kenne den Studenten', 'Studenten' is SINGULAR — look at masculine 'den' (plural would be 'die Studenten'). A handful ('der Name, der Gedanke, das Herz') add '-ns' in Genitive ('des Namens').",
					},
				],
				tables: [
					{
						id: "de-n-dekl-diff",
						caption: "Strong vs weak masculine singular",
						columns: [
							{
								label: "Standard (Mann)",
								shortHeader: "Standard",
							},
							{
								label: "Weak (Mensch)",
								shortHeader: "n-Dekl.",
								tone: "trigger",
							},
							{ label: "-ns group (Name)", shortHeader: "-ns" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "der Mann",
										emphasis: "baseline",
									},
									{
										targetDsl: "der Mensch",
										emphasis: "baseline",
									},
									{
										targetDsl: "der Name",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Akk",
								cells: [
									{
										targetDsl: "den Mann",
										emphasis: "baseline",
									},
									{
										targetDsl: "den Mensch==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "den Name==n==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Dat",
								cells: [
									{
										targetDsl: "dem Mann",
										emphasis: "baseline",
									},
									{
										targetDsl: "dem Mensch==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "dem Name==n==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "des Mann~~es~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "des Mensch==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "des Name==ns==",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"If a masculine noun is in Acc, Dat, or Gen singular and belongs to this club, attach '-(e)n' — the article proves it's singular.",
					},
				],
				examples: [
					{
						dsl: "Ich habe ==den== neu==en== Kolleg==en== gefragt.",
						gloss: "I asked the new colleague (singular masculine Accusative, NOT plural!).",
					},
					{
						dsl: "Er sprach mit ==dem== Journalist==en== über ==den== Präsident==en==.",
						gloss: "He spoke with the journalist about the president.",
					},
				],
				l1Contrast:
					"Seeing '-en' on 'den Kunden' or 'dem Menschen' looks like plural to learners — always check the article ('den / dem' = singular; 'die' = plural).",
			},
			ru: {
				title: "n-Deklination (слабое склонение мужского рода)",
				chipLabel: "Слабое склонение",
				oneLiner:
					"Часть существительных м. р. (Mensch, Student, Kollege) получает -(e)n во всех падежах ед. ч., кроме Nominativ.",
				beats: [
					{
						heading: "Как узнать слова этого списка",
						body: "Почти все — одушевлённые существительные мужского рода: на '-e' ('der Junge, der Kollege, der Kunde'), интернациональные на '-ent, -ant, -ist, -at, -oge' ('der Student, der Tourist') и частые 'der Mensch, der Herr, der Nachbar'.",
					},
					{
						heading: "Не принимайте ед. ч. на -en за множественное",
						body: "В фразе 'Ich kenne den Studenten' речь об ОДНОМ студенте (подсказывает 'den', во мн. ч. было бы 'die Studenten'). Особая мини-группа ('Name, Gedanke, Buchstabe, Herz') берёт '-ns' в Genitiv ('des Namens').",
					},
				],
				tables: [
					{
						id: "de-n-dekl-diff",
						caption: "Обычное vs слабое склонение (ед. ч.)",
						columns: [
							{ label: "Обычное (Mann)", shortHeader: "Обычное" },
							{
								label: "n-Dekl. (Mensch)",
								shortHeader: "n-Dekl.",
								tone: "trigger",
							},
							{ label: "-ns (Name)", shortHeader: "-ns" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "der Mann",
										emphasis: "baseline",
									},
									{
										targetDsl: "der Mensch",
										emphasis: "baseline",
									},
									{
										targetDsl: "der Name",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Akk",
								cells: [
									{
										targetDsl: "den Mann",
										emphasis: "baseline",
									},
									{
										targetDsl: "den Mensch==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "den Name==n==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Dat",
								cells: [
									{
										targetDsl: "dem Mann",
										emphasis: "baseline",
									},
									{
										targetDsl: "dem Mensch==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "dem Name==n==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "des Mann~~es~~",
										emphasis: "baseline",
									},
									{
										targetDsl: "des Mensch==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "des Name==ns==",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"Во всех косвенных падежах ед. ч. добавляется '-(e)n' — даже в Genitiv вместо обычного '-(e)s'.",
					},
				],
				examples: [
					{
						dsl: "Ich spreche mit ==dem== alt==en== Herr==n==.",
						gloss: "Я разговариваю с пожилым господином ('Herr' в ед. ч. берёт '-n', во мн. ч. — '-en').",
					},
					{
						dsl: "Sie kennt ==den== Name==n== des Autor==s== nicht.",
						gloss: "Она не знает имени автора ('Name' → 'Namen', 'Autor' — сильное склонение).",
					},
				],
				l1Contrast:
					"При чтении '-en' у 'den Kunden / dem Menschen' легко спутать со множественным числом — всегда сверяйтесь с артиклем ('den / dem' = ед. ч.).",
			},
		},
	},
];
