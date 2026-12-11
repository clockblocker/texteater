import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

export const germanNominalSuffixMorphemeCatalog: readonly MorphemeCatalogEntry[] =
	[
		// ── Noun-forming suffixes ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ung",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "action, process, or result noun",
				ru: "процесс или результат действия",
			},
			coreFunction: {
				en: "Derives feminine abstract, process, and result nouns from verbs.",
				ru: "Образует абстрактные существительные процесса и результата от глаголов.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Entscheidung", "Erklärung", "Bedeutung", "Wohnung"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-heit",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			allomorphs: ["-keit", "-igkeit"],
			gloss: {
				en: "quality or state noun (-heit/-keit/-igkeit)",
				ru: "качество или состояние (-heit/-keit/-igkeit)",
			},
			coreFunction: {
				en: "Derives feminine state or quality nouns from adjectives and nouns; selects -keit or -igkeit by stem shape.",
				ru: "Образует существительные свойства и состояния от прилагательных и существительных; варианты -keit и -igkeit зависят от основы.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Freiheit", "Möglichkeit", "Wahrheit", "Genauigkeit"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-schaft",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "collective group, state, or domain",
				ru: "сообщество, состояние или сфера",
			},
			coreFunction: {
				en: "Forms feminine collectives, statuses, relationships, and domains from nouns, adjectives, or verbs.",
				ru: "Образует собирательные существительные, статусы, отношения и сферы деятельности.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: [
				"Freundschaft",
				"Wissenschaft",
				"Gesellschaft",
				"Eigenschaft",
			],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-tum",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "realm, condition, or collective",
				ru: "область, состояние или совокупность",
			},
			coreFunction: {
				en: "Derives abstract, institutional, or collective nouns from nouns, adjectives, and verbs; mostly neuter with a few masculine exceptions.",
				ru: "Образует абстрактные и собирательные существительные; обычно среднего рода с редкими исключениями мужского рода.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "neut",
					certainty: "usually",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Eigentum", "Wachstum", "Irrtum", "Reichtum"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-nis",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "result, event, or state noun",
				ru: "результат, событие или состояние",
			},
			coreFunction: {
				en: "Forms result, event, or state nouns from verbs and adjectives; mostly neuter, with a well-known feminine subset.",
				ru: "Образует существительные результата, события или состояния; чаще среднего рода, но часть слов — женского.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "neut",
					certainty: "usually",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Ergebnis", "Verständnis", "Erlebnis", "Kenntnis"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-sal",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "abstract state or fate noun",
				ru: "судьба, состояние или явление",
			},
			coreFunction: {
				en: "Forms literary or abstract nouns of state, fate, or effect; usually neuter with rare feminine exceptions.",
				ru: "Образует книжные абстрактные существительные состояния или судьбы; чаще среднего рода.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "neut",
					certainty: "usually",
					slotVisibility: "earned",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Schicksal", "Scheusal", "Trübsal", "Rinnsal"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ling",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "person, young thing, or bearer of a trait",
				ru: "лицо, носитель признака или явление",
			},
			coreFunction: {
				en: "Derives masculine nouns naming a person or thing characterized by a trait, action, or season.",
				ru: "Образует существительные мужского рода со значением лица, носителя признака или сезонного явления.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "masc",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Frühling", "Lehrling", "Liebling", "Flüchtling"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ler",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "person engaged in a field or activity",
				ru: "деятель, специалист в области",
			},
			coreFunction: {
				en: "Derives masculine person nouns from domains, fields, sports, or affiliations.",
				ru: "Образует существительные мужского рода со значением деятеля или принадлежности к сфере.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "masc",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Sportler", "Künstler", "Wissenschaftler", "Tischler"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ner",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "occupation or role noun",
				ru: "профессия или роль",
			},
			coreFunction: {
				en: "Variant agent suffix deriving masculine person and occupation nouns from nominal stems.",
				ru: "Вариант агентивного суффикса, образующий существительные мужского рода со значением профессии или роли.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "masc",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Gärtner", "Redner", "Rentner", "Schuldner"],
		}),
		{
			language: "de",
			canonicalForm: "-er",
			kind: "Suffix",
			catalogTier: "core",
			showFormations: true,
			gloss: {
				en: "agent/tool noun · iterative verb suffix",
				ru: "деятель/прибор · глагольный суффикс",
			},
			coreFunction: {
				en: "Derives masculine agent, instrument, or inhabitant nouns, and also forms weak iterative or comparative verbs ending in -ern.",
				ru: "Образует существительные мужского рода (деятель, прибор, житель), а в глаголах на -ern выражает изменение или повтор.",
			},
			senses: [
				{
					label: {
						en: "Agent / tool / inhabitant noun",
						ru: "Деятель / прибор / житель",
					},
					derivedPos: "NOUN",
					derivedGender: "Masc",
					gloss: {
						en: "agent, tool, or inhabitant noun",
						ru: "деятель, прибор или житель",
					},
					coreFunction: {
						en: "Derives masculine nouns for a person performing an action, a device or tool, or an inhabitant of a place.",
						ru: "Образует существительные мужского рода: профессия или деятель, прибор или житель места.",
					},
					formalCues: [
						{
							guideId: "de/gender",
							bandId: "masc",
							certainty: "always",
							formationFilter: { pos: "NOUN" },
						},
					],
					examples: ["Lehrer", "Fahrer", "Drucker", "Besucher"],
				},
				{
					label: {
						en: "Verbal suffix (-ern)",
						ru: "Глагольный суффикс (-ern)",
					},
					derivedPos: "VERB",
					gloss: {
						en: "comparative, causative, or iterative verb suffix",
						ru: "глагольный суффикс изменения/повтора (-ern)",
					},
					coreFunction: {
						en: "Forms weak verbs of change, causation, or repetition from adjectives or nouns; always takes the shortened -n infinitive ending.",
						ru: "Образует слабые глаголы изменения, побуждения или повтора от прилагательных и существительных; всегда берёт окончание инфинитива -n.",
					},
					examples: ["steigern", "ändern", "folgern", "verbessern"],
				},
			],
			examples: ["Lehrer", "Drucker", "steigern", "ändern"],
		},
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-in",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "female person / occupation marker",
				ru: "женский род профессии/лица",
			},
			coreFunction: {
				en: "Derives feminine counterparts of person and occupation nouns; forms the plural in -innen.",
				ru: "Образует женские соответствия существительных-лиц и профессий; во множественном числе даёт -innen.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Lehrerin", "Ärztin", "Freundin", "Studentin"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-chen",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "diminutive / affectionate (often umlauts stem)",
				ru: "уменьшительно-ласкательный (часто с умлаутом)",
			},
			coreFunction: {
				en: "Forms neuter diminutives from nouns, usually triggering stem umlaut; overrides the base noun's original gender.",
				ru: "Образует уменьшительные существительные среднего рода, часто с умлаутом основы; перекрывает исходный род корня.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "neut",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Brötchen", "Mädchen", "Häuschen", "Stückchen"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-lein",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "diminutive (literary / southern)",
				ru: "уменьшительный (книжн. / южн.)",
			},
			coreFunction: {
				en: "Forms neuter diminutives, especially after -ch/-g stems or in literary and southern German; usually umlauts the stem.",
				ru: "Образует уменьшительные существительные среднего рода, особенно после основ на -ch/-g и в книжной или южнонемецкой речи.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "neut",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Büchlein", "Tischlein", "Vöglein"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-erei",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "trade, shop, or tedious repeated activity",
				ru: "мастерская, ремесло или надоедливое действие",
			},
			coreFunction: {
				en: "Derives stressed feminine nouns for workshops, trades, and businesses, or pejorative repeated actions.",
				ru: "Образует ударные существительные женского рода для мастерских и ремёсел либо утомительного повторения действия.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Bäckerei", "Malerei", "Schreiberei", "Lauferei"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ei",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "place of trade, institution, or activity",
				ru: "учреждение, занятие или заведение",
			},
			coreFunction: {
				en: "Derives stressed feminine nouns for institutions, crafts, premises, or activities.",
				ru: "Образует ударные существительные женского рода со значением учреждения, ремесла или занятия.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Bücherei", "Polizei", "Datei", "Partei"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ie",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "field of study, system, or abstract noun",
				ru: "наука, система или абстрактное понятие",
			},
			coreFunction: {
				en: "Forms stressed feminine international nouns naming sciences, systems, ideologies, or phenomena.",
				ru: "Образует ударные интернациональные существительные женского рода для наук, систем и явлений.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Biologie", "Demokratie", "Energie", "Melodie"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ion",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "process, action, or concept noun (-tion/-sion)",
				ru: "действие, процесс или понятие (-ция/-сия)",
			},
			coreFunction: {
				en: "Derives stressed feminine international nouns of process, action, or concept corresponding to English -ion.",
				ru: "Образует ударные интернациональные существительные женского рода, соответствующие русскому -ция/-сия.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Information", "Diskussion", "Station", "Situation"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ität",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "abstract quality or institution (-ity)",
				ru: "качество или институт (-ость/-итет)",
			},
			coreFunction: {
				en: "Forms stressed feminine abstract nouns from Latinate adjectives, mirroring English -ity.",
				ru: "Образует ударные абстрактные существительные женского рода от интернациональных прилагательных.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "fem",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Universität", "Qualität", "Realität", "Aktivität"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ismus",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "doctrine, movement, or system (-ism)",
				ru: "учение, течение или система (-изм)",
			},
			coreFunction: {
				en: "Derives masculine abstract nouns for ideologies, trends, doctrines, and systems.",
				ru: "Образует существительные мужского рода со значением учения, течения или системы.",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "masc",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Tourismus", "Realismus", "Optimismus", "Kapitalismus"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ist",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "practitioner or adherent (-ist)",
				ru: "специалист или сторонник (-ист)",
			},
			coreFunction: {
				en: "Derives masculine person nouns for professions, practitioners, and adherents; follows weak n-declension in singular oblique cases.",
				ru: "Образует существительные мужского рода для профессий и сторонников течений; склоняется по слабому типу (n-Deklination).",
			},
			formalCues: [
				{
					guideId: "de/gender",
					bandId: "masc",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
				{
					guideId: "de/n-deklination",
					bandId: "weak-masc",
					certainty: "always",
					formationFilter: { pos: "NOUN" },
				},
			],
			examples: ["Journalist", "Tourist", "Spezialist", "Pianist"],
		}),
	];
