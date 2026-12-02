import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../member.js";
import { nlMember } from "./builder.js";

type PartCore = Dumling.Lemma<"nl", "Lexeme", "PART">["coreFeatures"];

const part = (
	canonicalForm: string,
	coreFeatures: PartCore,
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
			kind: "PART",
			canonicalForm,
			coreFeatures,
		},
		emoji,
		ipa,
		definition,
		en,
		ru,
	});

const mod = (
	canonicalForm: string,
	emoji: string,
	ipa: string,
	definition: string,
	en: readonly string[],
	ru: readonly string[],
) =>
	part(
		canonicalForm,
		{ partType: "Mod", polarity: null },
		emoji,
		ipa,
		definition,
		en,
		ru,
	);

/**
 * Every Dutch `PART` is authored (nl/ADR-0008): `niet` (`polarity: "Neg"`),
 * infinitival `te` (`partType: "Inf"`), and the 16 Dutch modal/discourse
 * particles (`partType: "Mod"`). Answer words (`ja`, `nee`, `jawel`) are
 * `INTJ` (`partType: "Res"`).
 */
export const dutchParticles: readonly AuthoredMember<"nl">[] = [
	part(
		"niet",
		{ partType: null, polarity: "Neg" },
		"❌",
		"nit",
		"Ontkenningspartikel bij werkwoorden, bijwoorden en zinsdelen (ik weet het niet).",
		["not"],
		["не"],
	),
	part(
		"te",
		{ partType: "Inf", polarity: null },
		"🔗",
		"tə",
		"Infinitiefpartikel voor het hele werkwoord (proberen op te bellen, om te leren).",
		["to (infinitive marker)"],
		["частица инфинитива"],
	),
	mod(
		"maar",
		"😌",
		"maːr",
		"Modaal partikel dat een uitnodiging, aansporing of berusting verzacht (kom maar binnen).",
		["just", "go ahead"],
		["же", "давай", "просто"],
	),
	mod(
		"eens",
		"💬",
		"əns",
		"Modaal partikel dat een verzoek of suggestie vriendelijker maakt (kijk eens, zeg 's).",
		["just", "for once"],
		["-ка", "просто"],
	),
	mod(
		"even",
		"⏱",
		"ˈeːvə(n)",
		"Modaal partikel dat een handeling licht en kort voorstelt (wacht even, mag ik even).",
		["just a moment", "quickly"],
		["ненадолго", "на минутку"],
	),
	mod(
		"toch",
		"🤝",
		"tɔx",
		"Modaal partikel dat instemming vraagt of een tegenstelling benadrukt (dat weet je toch).",
		["after all", "right", "surely"],
		["ведь", "же", "всё-таки"],
	),
	mod(
		"wel",
		"👍",
		"ʋɛl",
		"Modaal partikel van bevestiging, geruststelling of matiging (dat komt wel goed).",
		["indeed", "probably", "certainly"],
		["да", "пожалуй", "вполне"],
	),
	mod(
		"hoor",
		"👂",
		"ɦoːr",
		"Zinsafsluitend modaal partikel van geruststelling of nadruk (geen probleem hoor).",
		["you know", "mind you"],
		["знаешь ли", "уж точно"],
	),
	mod(
		"nou",
		"😤",
		"nɑu",
		"Modaal partikel van ongeduld, verbazing of aansporing (kom nou, wat is dat nou).",
		["now", "come on", "really"],
		["ну", "ну же"],
	),
	mod(
		"gewoon",
		"🤷",
		"ɣəˈʋoːn",
		"Modaal partikel dat iets als eenvoudig of vanzelfsprekend neerzet (doe het gewoon).",
		["just", "simply"],
		["просто"],
	),
	mod(
		"eigenlijk",
		"🤔",
		"ˈɛiɣələk",
		"Modaal partikel dat een vraag verzacht of de werkelijke situatie markeert (hoe heet je eigenlijk).",
		["actually", "really"],
		["вообще-то", "собственно говоря"],
	),
	mod(
		"immers",
		"💡",
		"ˈɪmərs",
		"Modaal partikel dat een bekend argument aanhaalt (we zijn immers op tijd).",
		["after all", "as we know"],
		["ведь"],
	),
	mod(
		"al",
		"⏩",
		"ɑl",
		"Modaal partikel voor een vroeg tijdstip of concessie (al om zes uur, al is het laat).",
		["already", "even"],
		["уже", "хоть"],
	),
	mod(
		"pas",
		"⏳",
		"pɑs",
		"Modaal partikel dat benadrukt dat iets laat of beperkt is (pas om acht uur, pas net).",
		["only", "not until", "just"],
		["только", "лишь"],
	),
	mod(
		"nog",
		"➕",
		"nɔx",
		"Modaal partikel van voortduring, herhaling of aanvulling (nog een keer, nog steeds).",
		["still", "yet", "else"],
		["ещё"],
	),
	mod(
		"soms",
		"🤨",
		"sɔms",
		"Modaal partikel in vragen voor twijfel of lichte ironie (ben je het soms vergeten).",
		["by any chance", "perhaps"],
		["случайно", "неужели"],
	),
	mod(
		"dan",
		"👉❓",
		"dɑn",
		"Modaal partikel in vragen en bevelen dat aansluit bij de context (wat doe je dan).",
		["then", "so"],
		["тогда", "же"],
	),
	mod(
		"vast",
		"🤞",
		"vɑst",
		"Modaal partikel voor een redelijk zekere aanname (hij komt vast wel).",
		["surely", "probably", "certainly"],
		["наверняка", "точно"],
	),
];

const byKey = new Map(
	dutchParticles.map((member) => {
		const core: Readonly<Record<string, unknown>> =
			member.lemma.coreFeatures;
		return [
			`${foldCase(member.lemma.canonicalForm, "nl")}|${String(core.partType ?? "")}|${String(core.polarity ?? "")}`,
			member,
		];
	}),
);

/** Finds the authored Dutch `PART` member matching `canonicalForm` and Core features. */
export function dutchParticleMember(lemma: {
	readonly canonicalForm: string;
	readonly coreFeatures: Readonly<Record<string, unknown>>;
}): AuthoredMember<"nl"> | undefined {
	const key = `${foldCase(lemma.canonicalForm, "nl")}|${String(lemma.coreFeatures.partType ?? "")}|${String(lemma.coreFeatures.polarity ?? "")}`;
	return byKey.get(key);
}
