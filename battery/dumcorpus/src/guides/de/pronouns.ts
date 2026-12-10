import type { AuthoredGuide } from "../types.js";

export const germanPronounGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/personal-pronouns",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 1,
			nativeTerm: "Personalpronomen",
		},
		encounterFacets: ["de:pron:personal"],
		externalLinks: [
			{
				label: "Personal Pronouns (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/pronouns.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Personalpronomen (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Pronomen/Funktionsklassen/Personal/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/cat-case", "de/lexical-reflexive-sich"],
		copy: {
			en: {
				title: "Personal Pronouns (ich / mich / mir)",
				chipLabel: "Personal pronouns",
				oneLiner:
					"Pronouns carry explicit Nom, Acc, and Dat forms — and pronouns for things match grammatical gender ('der Tisch → er').",
				beats: [
					{
						heading: "Objects match grammatical gender, not 'it'",
						body: "Never default to 'es' for inanimate objects: 'der Kaffee' is 'er / ihn / ihm', 'die Lampe' is 'sie / sie / ihr', and only 'das'-nouns take 'es'.",
					},
					{
						heading: "Watch the four 'sie / Sie / ihr' collisions",
						body: "'sie' can mean 'she' (verb '-t') or 'they' (verb '-en'); capitalized 'Sie' is formal 'you' (verb '-en'); 'ihr' is plural 'you' in Nominative, 'her' in Dative, or possessive 'her/their'. Verb conjugation disambiguates instantly.",
					},
				],
				tables: [
					{
						id: "de-pers-pron",
						caption: "Nom · Akk · Dat personal pronouns",
						columns: [
							{ label: "Nom", shortHeader: "Nom" },
							{
								label: "Akk",
								shortHeader: "Akk",
								tone: "trigger",
							},
							{
								label: "Dat",
								shortHeader: "Dat",
								tone: "effect",
							},
						],
						rows: [
							{
								label: "1sg / 2sg",
								cells: [
									{
										targetDsl: "ich / du",
										emphasis: "baseline",
									},
									{
										targetDsl: "==mich== / ==dich==",
										emphasis: "changed",
									},
									{
										targetDsl: "~~mir~~ / ~~dir~~",
										emphasis: "accent",
									},
								],
							},
							{
								label: "3sg M",
								tone: "masculine",
								cells: [
									{ targetDsl: "er", emphasis: "baseline" },
									{
										targetDsl: "==ihn==",
										emphasis: "changed",
									},
									{
										targetDsl: "~~ihm~~",
										emphasis: "accent",
									},
								],
							},
							{
								label: "3sg F / N",
								cells: [
									{
										targetDsl: "sie / es",
										emphasis: "baseline",
									},
									{
										targetDsl: "sie / es",
										emphasis: "baseline",
									},
									{
										targetDsl: "~~ihr~~ / ~~ihm~~",
										emphasis: "accent",
									},
								],
							},
							{
								label: "1pl / 2pl",
								cells: [
									{
										targetDsl: "wir / ihr",
										emphasis: "baseline",
									},
									{
										targetDsl: "==uns== / ==euch==",
										emphasis: "changed",
									},
									{
										targetDsl: "uns / euch",
										sublabel: "same as Akk",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "3pl / Formal",
								cells: [
									{
										targetDsl: "sie / Sie",
										emphasis: "baseline",
									},
									{
										targetDsl: "sie / Sie",
										emphasis: "baseline",
									},
									{
										targetDsl: "~~ihnen~~ / ~~Ihnen~~",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"Only 'ich, du, er, sie, es, sie/Sie' split Accusative from Dative — 'uns' and 'euch' stay identical in both.",
					},
				],
				examples: [
					{
						dsl: "Wo ist {m:der} Schlüssel? — Ich habe ==ihn== auf den Tisch gelegt.",
						gloss: "Where is the key? — I put it ('der Schlüssel' → masc Acc 'ihn') on the table.",
					},
					{
						dsl: "Kannst du ==mir== bitte kurz helfen?",
						gloss: "Can you help me for a second? ('helfen' + Dative → 'mir').",
					},
				],
				l1Contrast:
					"English merges Accusative and Dative into one object pronoun ('me / him / her'). German separates them sharply ('mich' vs 'mir', 'ihn' vs 'ihm', 'sie' vs 'ihr').",
			},
			ru: {
				title: "Личные местоимения (ich / mich / mir)",
				chipLabel: "Личные местоимения",
				oneLiner:
					"Различают Nom, Akk и Dat, а для неодушевлённых предметов берут грамматический род немецкого слова (der Tisch → er).",
				beats: [
					{
						heading: "Род местоимения следует за немецким артиклем",
						body: "'der Stuhl' — это 'er / ihn / ihm', 'die Zeitung' — 'sie / sie / ihr', 'das Buch' — 'es'. Помните расхождения с русским родом ('das Buch' = «она», но в немецком 'es').",
					},
					{
						heading: "Различаем омонимы sie / Sie / ihr по глаголу",
						body: "'sie + -t' = «она»; 'sie + -en' = «они»; 'Sie + -en' (с заглавной) = вежливое «Вы»; 'ihr' в Nominativ = «вы (многие на ты)», а в Dativ = «ей».",
					},
				],
				tables: [
					{
						id: "de-pers-pron",
						caption: "Личные местоимения: Nom · Akk · Dat",
						columns: [
							{ label: "Nom", shortHeader: "Nom" },
							{
								label: "Akk",
								shortHeader: "Akk",
								tone: "trigger",
							},
							{
								label: "Dat",
								shortHeader: "Dat",
								tone: "effect",
							},
						],
						rows: [
							{
								label: "ich / du",
								cells: [
									{
										targetDsl: "ich / du",
										emphasis: "baseline",
									},
									{
										targetDsl: "==mich== / ==dich==",
										emphasis: "changed",
									},
									{
										targetDsl: "~~mir~~ / ~~dir~~",
										emphasis: "accent",
									},
								],
							},
							{
								label: "er",
								tone: "masculine",
								cells: [
									{ targetDsl: "er", emphasis: "baseline" },
									{
										targetDsl: "==ihn==",
										emphasis: "changed",
									},
									{
										targetDsl: "~~ihm~~",
										emphasis: "accent",
									},
								],
							},
							{
								label: "sie / es",
								cells: [
									{
										targetDsl: "sie / es",
										emphasis: "baseline",
									},
									{
										targetDsl: "sie / es",
										emphasis: "baseline",
									},
									{
										targetDsl: "~~ihr~~ / ~~ihm~~",
										emphasis: "accent",
									},
								],
							},
							{
								label: "wir / ihr",
								cells: [
									{
										targetDsl: "wir / ihr",
										emphasis: "baseline",
									},
									{
										targetDsl: "==uns== / ==euch==",
										emphasis: "changed",
									},
									{
										targetDsl: "uns / euch",
										sublabel: "как Akk",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "sie / Sie",
								cells: [
									{
										targetDsl: "sie / Sie",
										emphasis: "baseline",
									},
									{
										targetDsl: "sie / Sie",
										emphasis: "baseline",
									},
									{
										targetDsl: "~~ihnen~~ / ~~Ihnen~~",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"У 'uns' и 'euch' Akkusativ и Dativ совпадают; в остальных лицах падежи строго разведены.",
					},
				],
				examples: [
					{
						dsl: "Wo ist {n:das} Buch? — Ich habe ==es== ~~ihr~~ gestern gegeben.",
						gloss: "Где книга? — Я отдал её ('das Buch' → 'es') ей ('ihr') вчера.",
					},
				],
			},
		},
	},
	{
		id: "de/relative-pronouns",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 2,
			nativeTerm: "Relativpronomen",
		},
		encounterFacets: ["de:pron:relative"],
		externalLinks: [
			{
				label: "Relative Pronouns & Clauses (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/pronouns.html#relative",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Relativpronomen (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Pronomen/Funktionsklassen/Relativ/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/cat-case", "de/word-order"],
		copy: {
			en: {
				title: "Relative Pronouns (der / die / das — whose / which)",
				chipLabel: "Relative pronouns",
				oneLiner:
					"Identical to 'der/die/das' in 11 of 16 cells — only Dative plural ('denen') and all 4 Genitives ('dessen/deren') grow.",
				beats: [
					{
						heading:
							"Gender & number from outside; case from inside",
						body: "Take gender and number from the noun being described in the main clause, and take CASE from the pronoun's own job inside the relative clause — and send the relative clause's verb to the end.",
					},
					{
						heading: "Never omit the pronoun, always set a comma",
						body: "Unlike English 'the book [that] I read', German NEVER drops the relative pronoun and ALWAYS wraps the relative clause in commas: 'das Buch, das ich lese'.",
					},
				],
				tables: [
					{
						id: "de-rel-diff",
						caption: "Only 5 cells differ from der / die / das",
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{ targetDsl: "der", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Akk",
								cells: [
									{ targetDsl: "den", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Dat",
								cells: [
									{ targetDsl: "dem", emphasis: "baseline" },
									{ targetDsl: "der", emphasis: "baseline" },
									{ targetDsl: "dem", emphasis: "baseline" },
									{
										targetDsl: "den==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "des==sen==",
										emphasis: "changed",
									},
									{
										targetDsl: "der==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "des==sen==",
										emphasis: "changed",
									},
									{
										targetDsl: "der==en==",
										emphasis: "changed",
									},
								],
							},
						],
						takeaway:
							"All 11 dimmed cells are plain 'der/die/das' — memorize only Dat Pl 'denen' and Gen 'dessen / deren' ('whose').",
					},
				],
				examples: [
					{
						dsl: "Die Freunde, mit ==denen== ich reise, wohnen in Köln.",
						gloss: "The friends with whom I'm traveling live in Cologne (Dat Pl → 'denen').",
					},
					{
						dsl: "Das ist die Autorin, ==deren== Buch wir lesen.",
						gloss: "That's the author whose book we are reading (Fem Gen → 'deren').",
					},
				],
				l1Contrast:
					"English lets you drop 'that/which' ('the man I saw'). German requires the relative pronoun every single time — and flips the verb to the end of the clause.",
			},
			ru: {
				title: "Относительные местоимения (der / die / das — «который»)",
				chipLabel: "Относительные",
				oneLiner:
					"В 11 из 16 клеток совпадают с артиклем der/die/das — меняются только Dativ мн. ч. (denen) и весь Genitiv (dessen/deren).",
				beats: [
					{
						heading:
							"Род и число — от главного слова; падеж — от придаточного",
						body: "Род и число определяются словом перед запятой, а падеж — ролью внутри придаточного предложения. Спрягаемый глагол придаточного уходит в самый конец.",
					},
					{
						heading:
							"Запятая обязательна, и местоимение не опускается",
						body: "После 'dessen / deren' («чей, которого») артикль перед следующим существительным исчезает: 'der Mann, dessen Auto hier steht'.",
					},
				],
				tables: [
					{
						id: "de-rel-diff",
						caption: "От der / die / das отличаются ровно 5 клеток",
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{ targetDsl: "der", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Akk",
								cells: [
									{ targetDsl: "den", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Dat",
								cells: [
									{ targetDsl: "dem", emphasis: "baseline" },
									{ targetDsl: "der", emphasis: "baseline" },
									{ targetDsl: "dem", emphasis: "baseline" },
									{
										targetDsl: "den==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "des==sen==",
										emphasis: "changed",
									},
									{
										targetDsl: "der==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "des==sen==",
										emphasis: "changed",
									},
									{
										targetDsl: "der==en==",
										emphasis: "changed",
									},
								],
							},
						],
						takeaway:
							"Все 11 приглушённых клеток — обычный артикль; выучить нужно только 'denen' (Dat мн.) и 'dessen / deren' (Gen).",
					},
				],
				examples: [
					{
						dsl: "Die Kollegen, mit ==denen== ich arbeite, sind sehr hilfsbereit.",
						gloss: "Коллеги, с которыми я работаю, очень отзывчивые (Dat мн. ч. → 'denen').",
					},
					{
						dsl: "Der Film, ==dessen== Ende mich überraschte, läuft noch.",
						gloss: "Фильм, финал которого меня удивил, ещё идёт (Gen м. р. → 'dessen').",
					},
				],
			},
		},
	},
];
