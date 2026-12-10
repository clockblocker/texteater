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
				en: "action, process, or result noun (always die)",
				ru: "процесс или результат действия (всегда die)",
			},
			coreFunction: {
				en: "Derives feminine abstract and result nouns from verbs (entscheiden → die Entscheidung).",
				ru: "Образует существительные женского рода от глаголов (erklären → die Erklärung).",
			},
			examples: ["Entscheidung", "Erklärung", "Bedeutung", "Wohnung"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-heit",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			allomorphs: ["-keit", "-igkeit"],
			gloss: {
				en: "quality or state noun (-heit/-keit/-igkeit; always die)",
				ru: "качество или состояние (-heit/-keit/-igkeit; всегда die)",
			},
			coreFunction: {
				en: "Derives feminine state or quality nouns from adjectives and nouns (frei → Freiheit, möglich → Möglichkeit, genau → Genauigkeit).",
				ru: "Образует существительные жен. рода со значением свойства/состояния (Freiheit, Möglichkeit, Genauigkeit).",
			},
			examples: ["Freiheit", "Möglichkeit", "Wahrheit", "Genauigkeit"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-schaft",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "collective group, state, or domain (always die)",
				ru: "сообщество, состояние или сфера (всегда die)",
			},
			coreFunction: {
				en: "Forms feminine collectives, statuses, and domains from nouns or verbs (Freund → Freundschaft, wissen → Wissenschaft).",
				ru: "Образует собирательные и абстрактные существительные жен. рода (Freundschaft, Wirtschaft).",
			},
			examples: [
				"Freundschaft",
				"Wissenschaft",
				"Gesellschaft",
				"Eigenschaft",
			],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-tum",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "realm, condition, or collective (usually das)",
				ru: "область, состояние, совокупность (обычно das)",
			},
			coreFunction: {
				en: "Derives mostly neuter abstract or collective nouns (das Eigentum, das Wachstum; exceptions: der Irrtum, der Reichtum).",
				ru: "Обычно ср. род (das Eigentum, das Wachstum), исключения м. рода: der Irrtum, der Reichtum.",
			},
			examples: ["Eigentum", "Wachstum", "Irrtum", "Reichtum"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-nis",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "result, event, or state noun (mostly das, some die)",
				ru: "результат, событие или состояние (обычно das, часть die)",
			},
			coreFunction: {
				en: "Forms result or state nouns from verbs and adjectives (das Ergebnis, das Verständnis; feminine: die Kenntnis, die Erlaubnis).",
				ru: "Образует существительные результата/состояния (das Ergebnis, die Kenntnis).",
			},
			examples: ["Ergebnis", "Verständnis", "Erlebnis", "Kenntnis"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-sal",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "abstract state or fate noun (mostly das)",
				ru: "судьба, состояние, явление (чаще das)",
			},
			coreFunction: {
				en: "Forms mostly neuter literary/abstract nouns of state or destiny (das Schicksal, das Scheusal; feminine: die Trübsal).",
				ru: "Образует абстрактные существительные (чаще ср. рода: das Schicksal, das Scheusal; жен.: die Trübsal).",
			},
			examples: ["Schicksal", "Scheusal", "Trübsal", "Rinnsal"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ling",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "person, young thing, or bearer of a trait (always der)",
				ru: "лицо, носитель признака или сезон (всегда der)",
			},
			coreFunction: {
				en: "Derives masculine nouns naming a person characterized by a trait or action (Lehrling, Liebling, Flüchtling) or seasonal terms (Frühling).",
				ru: "Образует существительные муж. рода со значением лица или носителя признака (Lehrling, Liebling, Frühling).",
			},
			examples: ["Frühling", "Lehrling", "Liebling", "Flüchtling"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ler",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "person engaged in a field or activity (der)",
				ru: "деятель, специалист в области (муж. род, der)",
			},
			coreFunction: {
				en: "Derives masculine person nouns from domains, sports, or sciences (Sport → Sportler, Kunst → Künstler, Wissenschaft → Wissenschaftler).",
				ru: "Образует существительные муж. рода со значением деятеля (Sportler, Künstler, Wissenschaftler).",
			},
			examples: ["Sportler", "Künstler", "Wissenschaftler", "Tischler"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ner",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "occupation or role noun (der)",
				ru: "профессия или роль (муж. род, der)",
			},
			coreFunction: {
				en: "Variant agent suffix deriving masculine person/occupation nouns from nouns (Garten → Gärtner, Rede → Redner, Rente → Rentner).",
				ru: "Вариант агентивного суффикса муж. рода (Gärtner, Redner, Rentner).",
			},
			examples: ["Gärtner", "Redner", "Rentner", "Schuldner"],
			seeGuideId: "de/gender",
		}),
		{
			language: "de",
			canonicalForm: "-er",
			kind: "Suffix",
			catalogTier: "core",
			showFormations: true,
			gloss: {
				en: "agent/tool noun (der) · iterative verb suffix",
				ru: "деятель/прибор (der) · глагольный суффикс",
			},
			coreFunction: {
				en: "Derives masculine agent, instrument, or inhabitant nouns (Lehrer, Drucker, Berliner) and also forms iterative/comparative verbs ending in -ern (steigern, ändern).",
				ru: "Образует существительные муж. рода (Lehrer, Drucker, Berliner), а в глаголах на -ern — значение усиления/повтора (steigern, ändern).",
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
						en: "agent, tool, or inhabitant noun (der)",
						ru: "деятель, прибор или житель (муж. род, der)",
					},
					coreFunction: {
						en: "Derives masculine nouns for a person who performs an action (lehren → Lehrer), a device (drucken → Drucker), or a resident (Berliner).",
						ru: "Образует существительные муж. рода: профессия/деятель (Lehrer), прибор (Drucker), житель (Berliner).",
					},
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
						en: "Forms weak verbs from adjectives or nouns (ander → ändern, steigen → steigern, Folge → folgern); always takes the shortened -n infinitive ending.",
						ru: "Образует слабые глаголы от прилагательных и существительных (ändern, steigern, folgern) с окончанием -n.",
					},
					examples: ["steigern", "ändern", "folgern", "verbessern"],
				},
			],
			examples: ["Lehrer", "Drucker", "steigern", "ändern"],
			seeGuideId: "de/gender",
		},
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-in",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "female person / occupation marker (always die)",
				ru: "женский род профессии/лица (всегда die)",
			},
			coreFunction: {
				en: "Derives feminine counterparts of person and occupation nouns (Lehrer → Lehrerin, Arzt → Ärztin; plural -innen).",
				ru: "Образует женские формы существительных-лиц (Lehrerin, Ärztin; мн. ч. -innen).",
			},
			examples: ["Lehrerin", "Ärztin", "Freundin", "Studentin"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-chen",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "diminutive / affectionate (always das; often umlauts)",
				ru: "уменьшительно-ласкательный (всегда das)",
			},
			coreFunction: {
				en: "Forms neuter diminutives, usually with stem umlaut (Haus → Häuschen, Brot → Brötchen).",
				ru: "Образует уменьшительные существительные ср. рода, часто с умлаутом (Häuschen, Brötchen).",
			},
			examples: ["Brötchen", "Mädchen", "Häuschen", "Stückchen"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-lein",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: {
				en: "diminutive (literary/southern; always das)",
				ru: "уменьшительный (книжн./южн.; всегда das)",
			},
			coreFunction: {
				en: "Forms neuter diminutives, especially after -ch/-g or in southern/literary German (Buch → Büchlein).",
				ru: "Образует уменьшительные существительные ср. рода, особенно после -ch/-g (Büchlein, Fräulein).",
			},
			examples: ["Büchlein", "Tischlein", "Vöglein"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-erei",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "trade, shop, or tedious repeated activity (always die)",
				ru: "мастерская, ремесло или надоедливое действие (всегда die)",
			},
			coreFunction: {
				en: "Derives feminine nouns for workshops/businesses (Bäckerei, Metzgerei) or pejorative repeated actions (Schreiberei, Lauferei).",
				ru: "Образует существительные жен. рода: мастерские/лавки (Bäckerei) или утомительное повторение (Schreiberei).",
			},
			examples: ["Bäckerei", "Malerei", "Schreiberei", "Lauferei"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ei",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "place of trade, institution, or activity (always die)",
				ru: "учреждение, занятие или заведение (всегда die)",
			},
			coreFunction: {
				en: "Derives stressed feminine nouns for institutions, crafts, or activities (Bücherei, Polizei, Datei).",
				ru: "Образует ударные существительные жен. рода (Bücherei, Polizei, Datei).",
			},
			examples: ["Bücherei", "Polizei", "Datei", "Partei"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ie",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "field of study, system, or abstract noun (always die)",
				ru: "наука, система или абстрактное понятие (всегда die)",
			},
			coreFunction: {
				en: "Forms feminine international nouns naming sciences, ideologies, or phenomena (Biologie, Demokratie, Energie).",
				ru: "Образует интернациональные существительные жен. рода (Biologie, Demokratie, Energie).",
			},
			examples: ["Biologie", "Demokratie", "Energie", "Melodie"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ion",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "process, action, or concept noun (-tion/-sion; always die)",
				ru: "действие, процесс или понятие (-ция/-сия; всегда die)",
			},
			coreFunction: {
				en: "Derives stressed feminine international nouns corresponding to English -ion (Information, Diskussion, Situation).",
				ru: "Образует существительные жен. рода, соответствующие русскому -ция/-сия (Information, Diskussion).",
			},
			examples: ["Information", "Diskussion", "Station", "Situation"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ität",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Fem",
			gloss: {
				en: "abstract quality or institution (-ity; always die)",
				ru: "качество или институт (-ость/-итет; всегда die)",
			},
			coreFunction: {
				en: "Forms feminine abstract nouns from Latinate adjectives, mirroring English -ity (Qualität, Realität, Universität).",
				ru: "Образует существительные жен. рода, соответствующие -ity (Qualität, Realität, Universität).",
			},
			examples: ["Universität", "Qualität", "Realität", "Aktivität"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ismus",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "doctrine, movement, or system (-ism; always der)",
				ru: "учение, течение или система (-изм; всегда der)",
			},
			coreFunction: {
				en: "Derives masculine abstract nouns for ideologies, trends, and systems (Tourismus, Realismus, Optimismus).",
				ru: "Образует существительные муж. рода на -изм (Tourismus, Realismus, Optimismus).",
			},
			examples: ["Tourismus", "Realismus", "Optimismus", "Kapitalismus"],
			seeGuideId: "de/gender",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ist",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Masc",
			gloss: {
				en: "practitioner or adherent (-ist; always der, n-declension)",
				ru: "специалист или сторонник (-ист; всегда der)",
			},
			coreFunction: {
				en: "Derives masculine weak (n-declension) person nouns corresponding to -ismus or professions (Journalist, Tourist, Pianist).",
				ru: "Образует существительные муж. рода слабого склонения для профессий и убеждений (Journalist, Tourist).",
			},
			examples: ["Journalist", "Tourist", "Spezialist", "Pianist"],
			seeGuideId: "de/n-deklination",
		}),
	];
