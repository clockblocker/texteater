import type * as Dumling from "dumling/types";

type Panel = Dumling.TablePanel;
type Axis = readonly Dumling.AxisEntry[];

const axis = (...bundles: Dumling.FeatureBundle[]): Axis =>
	bundles.map((bundle) => ({ bundle }));
const whole = axis({});

/** Dutch noun declension: Singular vs Plural (no grammatical case; nl/ADR-0004). */
const nounSchema: Dumling.TableSchema = {
	id: "nl/Lexeme/NOUN",
	version: 1,
	keyFeatures: ["number"],
	panels: [
		{
			id: "number",
			core: true,
			fixed: {},
			rows: axis({ number: "Sing" }, { number: "Plur" }),
			columns: whole,
		},
	],
};

export const DUTCH_PERSON_ROWS = [
	{ person: "1", number: "Sing" },
	{ person: "2", number: "Sing" },
	{ person: "3", number: "Sing" },
	{ person: "1", number: "Plur" },
	{ person: "2", number: "Plur" },
	{ person: "3", number: "Plur" },
] as const;

const personAxis = axis(...DUTCH_PERSON_ROWS);

const verbKeys = [
	"verbForm",
	"mood",
	"tense",
	"person",
	"number",
	"participleForm",
	"voice",
	"passive",
	"perfect",
	"future",
	"expletive",
];

const verbalPanels: readonly Panel[] = [
	{
		id: "present",
		core: true,
		fixed: { verbForm: "Fin", mood: "Ind", tense: "Pres" },
		rows: personAxis,
		columns: whole,
	},
	{
		id: "preterite",
		core: true,
		fixed: { verbForm: "Fin", mood: "Ind", tense: "Past" },
		rows: personAxis,
		columns: whole,
	},
	{
		id: "participle",
		core: true,
		fixed: { verbForm: "Part" },
		rows: axis({ participleForm: "Past" }),
		columns: whole,
	},
	{
		id: "imperative",
		core: false,
		fixed: { verbForm: "Fin", mood: "Imp" },
		rows: axis({ person: "2", number: "Sing" }),
		columns: whole,
	},
];

const verbalSchema = (kind: "VERB" | "AUX"): Dumling.TableSchema => ({
	id: `nl/Lexeme/${kind}`,
	version: 1,
	keyFeatures: verbKeys,
	panels: verbalPanels,
});

const comparisonPanel: Panel = {
	id: "comparison",
	core: true,
	fixed: {},
	rows: axis({ degree: "Pos" }, { degree: "Cmp" }, { degree: "Sup" }),
	columns: whole,
};

const adjectiveSchema: Dumling.TableSchema = {
	id: "nl/Lexeme/ADJ",
	version: 1,
	keyFeatures: ["case", "definite", "degree", "gender", "number"],
	panels: [comparisonPanel],
};

const adverbSchema: Dumling.TableSchema = {
	id: "nl/Lexeme/ADV",
	version: 1,
	keyFeatures: ["degree"],
	panels: [comparisonPanel],
};

export const dutchSchemas = {
	NOUN: nounSchema,
	VERB: verbalSchema("VERB"),
	AUX: verbalSchema("AUX"),
	ADJ: adjectiveSchema,
	ADV: adverbSchema,
} as const satisfies Readonly<Record<string, Dumling.TableSchema>>;
