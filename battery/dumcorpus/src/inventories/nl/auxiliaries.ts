import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../member.js";
import { nlMember } from "./builder.js";

const aux = (
	canonicalForm: string,
	emoji: string,
	ipa: string,
	definition: string,
	en: readonly string[],
	ru: readonly string[],
): AuthoredMember<"nl"> =>
	nlMember({
		lemma: {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "AUX",
			canonicalForm,
			coreFeatures: {},
		} satisfies Dumling.Lemma<"nl", "Lexeme", "AUX">,
		emoji,
		ipa,
		definition,
		en,
		ru,
	});

/**
 * Dutch closed AUX inventory (nl/ADR-0002): `hebben`, `zijn`, `worden`,
 * `zullen`, recipient-passive `krijgen`, and causative `laten`. Modals, `gaan`,
 * and posture verbs stay `VERB`.
 */
export const dutchAuxiliaryMembers: readonly AuthoredMember<"nl">[] = [
	aux(
		"hebben",
		"🏁",
		"ˈɦɛbə(n)",
		"Hulpwerkwoord van de voltooide tijd bij de meeste werkwoorden (heeft gewerkt, had gelezen).",
		["have (perfect auxiliary)"],
		["иметь (вспомогательный глагол перфекта)"],
	),
	aux(
		"zijn",
		"🏁🔄",
		"zɛin",
		"Hulpwerkwoord van de voltooide tijd bij verandering van plaats of toestand (is gegaan, was gevallen).",
		["be (perfect auxiliary)"],
		["быть (вспомогательный глагол перфекта)"],
	),
	aux(
		"zijn",
		"🎯✅",
		"zɛin",
		"Hulpwerkwoord van de voltooide lijdende vorm (is gebouwd, was geschreven).",
		["be (perfect passive auxiliary)"],
		["быть (вспомогательный глагол перфектного пассива)"],
	),
	aux(
		"worden",
		"🎯",
		"ˈʋɔrdə(n)",
		"Hulpwerkwoord van de lijdende vorm in tegenwoordige en verleden tijd (wordt gelezen, werd gemaakt).",
		["be (process passive auxiliary)"],
		["становиться (вспомогательный глагол пассива)"],
	),
	aux(
		"zullen",
		"🔮",
		"ˈzʏlə(n)",
		"Hulpwerkwoord van de toekomende tijd en voorwaardelijke wijs (zal komen, zou gaan).",
		["will", "shall", "would"],
		["буду (вспомогательный глагол будущего / условного)"],
	),
	aux(
		"krijgen",
		"🎁🎯",
		"ˈkrɛiɣə(n)",
		"Hulpwerkwoord van de ontvanger-lijdende vorm (krijgt aangeboden, kreeg toegestuurd).",
		["get (recipient passive auxiliary)"],
		["получать (пассив адресата)"],
	),
	aux(
		"laten",
		"🎬",
		"ˈlaːtə(n)",
		"Causatief hulpwerkwoord: iets door een ander laten doen (laat knippen, liet repareren).",
		["have", "make", "let (causative auxiliary)"],
		["заставлять / велеть (каузативный вспомогательный)"],
	),
];

/** Closed forms of Dutch auxiliaries and modals, used by segmentation and inflection. */
export const dutchClosedVerbForms: Readonly<Record<string, readonly string[]>> =
	{
		hebben: [
			"hebben",
			"heb",
			"hebt",
			"heeft",
			"had",
			"hadden",
			"gehad",
			"hebbend",
		],
		zijn: [
			"zijn",
			"ben",
			"bent",
			"is",
			"was",
			"waren",
			"zij",
			"ware",
			"wees",
			"geweest",
			"zijnde",
		],
		worden: [
			"worden",
			"word",
			"wordt",
			"werd",
			"werden",
			"geworden",
			"wordend",
		],
		zullen: ["zullen", "zal", "zult", "zul", "zou", "zouden"],
		krijgen: ["krijgen", "krijg", "krijgt", "kreeg", "kregen", "gekregen"],
		laten: ["laten", "laat", "liet", "lieten", "gelaten"],
		kunnen: ["kunnen", "kan", "kunt", "kun", "kon", "konden", "gekund"],
		moeten: ["moeten", "moet", "moest", "moesten", "gemoeten"],
		mogen: ["mogen", "mag", "mocht", "mochten", "gemogen"],
		willen: [
			"willen",
			"wil",
			"wilt",
			"wilde",
			"wilden",
			"wou",
			"wouden",
			"gewild",
		],
		hoeven: ["hoeven", "hoef", "hoeft", "hoefde", "hoefden", "gehoefd"],
	};

const nonFiniteAuxiliaries = new Set([
	"gehad",
	"hebbend",
	"wees",
	"geweest",
	"zijnde",
	"geworden",
	"wordend",
	"gekregen",
	"gelaten",
]);

/** Finite Dutch auxiliary spellings (hebben/zijn/worden/zullen/krijgen/laten). */
export const dutchFiniteAuxiliaries: ReadonlySet<string> = new Set(
	(["hebben", "zijn", "worden", "zullen", "krijgen", "laten"] as const)
		.flatMap((lemma) => dutchClosedVerbForms[lemma] ?? [])
		.filter((form) => !nonFiniteAuxiliaries.has(form)),
);

/** Dutch modal verbs (always `VERB`, never `AUX`; nl/ADR-0002). */
export const dutchModalVerbs = [
	"hoeven",
	"kunnen",
	"moeten",
	"mogen",
	"willen",
] as const;
