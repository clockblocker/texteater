import { syncretize } from "dumling";
import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../member.js";
import { nlMember } from "./builder.js";

type PronCore = Dumling.Lemma<"nl", "Lexeme", "PRON">["coreFeatures"];
type PronLemma = Dumling.Lemma<"nl", "Lexeme", "PRON">;

const emptyPronCore: PronCore = {
	case: null,
	gender: null,
	number: null,
	person: null,
	polite: null,
	poss: null,
	pronType: null,
	variant: null,
};

const pronLemma = (
	canonicalForm: string,
	core: Partial<PronCore>,
): PronLemma => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "PRON",
	canonicalForm,
	coreFeatures: { ...emptyPronCore, ...core },
});

type PronMember = AuthoredMember<"nl"> & { readonly lemma: PronLemma };

const pron = (
	canonicalForm: string,
	core: Partial<PronCore>,
	emoji: string,
	ipa: string,
	definition: string,
	en: readonly string[],
	ru: readonly string[],
): PronMember => {
	const lemma = pronLemma(canonicalForm, core);
	const member = nlMember({ lemma, emoji, ipa, definition, en, ru });
	return { ...member, lemma };
};

// Pillar cells referenced in Syncretisms or special lookups.
// Each syncretized group shares one Emoji Description per ADR 0046.
const zijFemNom = pron(
	"zij",
	{
		pronType: "Prs",
		person: "3",
		number: "Sing",
		gender: "Fem",
		case: "Nom",
	},
	"👤",
	"zɛi",
	"Beklemtoond persoonlijk voornaamwoord, derde persoon enkelvoud vrouwelijk, onderwerp.",
	["she"],
	["она"],
);
const zijPlurNom = pron(
	"zij",
	{ pronType: "Prs", person: "3", number: "Plur", case: "Nom" },
	"👤",
	"zɛi",
	"Beklemtoond persoonlijk voornaamwoord, derde persoon meervoud, onderwerp.",
	["they"],
	["они"],
);
const zeFemNom = pron(
	"ze",
	{
		pronType: "Prs",
		person: "3",
		number: "Sing",
		gender: "Fem",
		case: "Nom",
		variant: "Short",
	},
	"👤💬",
	"zə",
	"Onbeklemtoond persoonlijk voornaamwoord, derde persoon enkelvoud vrouwelijk, onderwerp.",
	["she"],
	["она"],
);
const zeFemAcc = pron(
	"ze",
	{
		pronType: "Prs",
		person: "3",
		number: "Sing",
		gender: "Fem",
		case: "Acc",
		variant: "Short",
	},
	"👤💬🎯",
	"zə",
	"Onbeklemtoond persoonlijk voornaamwoord, derde persoon enkelvoud vrouwelijk, voorwerp.",
	["her"],
	["её"],
);
const zePlurNom = pron(
	"ze",
	{
		pronType: "Prs",
		person: "3",
		number: "Plur",
		case: "Nom",
		variant: "Short",
	},
	"👤💬",
	"zə",
	"Onbeklemtoond persoonlijk voornaamwoord, derde persoon meervoud, onderwerp.",
	["they"],
	["они"],
);
const zePlurAcc = pron(
	"ze",
	{
		pronType: "Prs",
		person: "3",
		number: "Plur",
		case: "Acc",
		variant: "Short",
	},
	"👤💬🎯",
	"zə",
	"Onbeklemtoond persoonlijk voornaamwoord, derde persoon meervoud, voorwerp.",
	["them"],
	["их", "им"],
);
const hetNom = pron(
	"het",
	{
		pronType: "Prs",
		person: "3",
		number: "Sing",
		gender: "Neut",
		case: "Nom",
	},
	"⬜",
	"ɦɛt",
	"Persoonlijk voornaamwoord, derde persoon enkelvoud onzijdig, onderwerp (het kind → het).",
	["it"],
	["оно"],
);
const hetAcc = pron(
	"het",
	{
		pronType: "Prs",
		person: "3",
		number: "Sing",
		gender: "Neut",
		case: "Acc",
	},
	"⬜🎯",
	"ɦɛt",
	"Persoonlijk voornaamwoord, derde persoon enkelvoud onzijdig, voorwerp (ik zie het).",
	["it"],
	["его", "это"],
);

/** Non-referential subject expletive `het` (*het regent*; nl/ADR-0001). */
export const dutchSubjectExpletiveHet: AuthoredMember<"nl"> = nlMember({
	lemma: hetNom.lemma,
	emoji: "🌧",
	ipa: "ɦɛt",
	definition:
		"Loos onderwerp bij onpersoonlijke werkwoorden en uitdrukkingen (het regent, het gaat goed).",
	en: ["it (dummy subject)"],
	ru: ["безличное подлежащее"],
});
const hetSubjectCorrelate = nlMember({
	lemma: hetNom.lemma,
	emoji: "📌👉",
	ipa: "ɦɛt",
	definition:
		"Voorlopig onderwerp dat vooruitwijst naar een bijzin of beknopte bijzin (het is fijn dat je komt).",
	en: ["it (anticipatory subject)"],
	ru: ["формальное подлежащее-коррелят"],
});
const hetObjectCorrelate = nlMember({
	lemma: hetAcc.lemma,
	emoji: "📌🎯",
	ipa: "ɦɛt",
	definition:
		"Voorlopig lijdend voorwerp dat vooruitwijst naar een bijzin (ik vind het leuk dat je er bent).",
	en: ["it (anticipatory object)"],
	ru: ["формальное дополнение-коррелят"],
});

const dezeDemSing = pron(
	"deze",
	{ pronType: "Dem", gender: "Com", number: "Sing" },
	"👇",
	"ˈdeːzə",
	"Zelfstandig aanwijzend voornaamwoord dichtbij, enkelvoud de-woord.",
	["this one"],
	["этот", "эта"],
);
const dezeDemPlur = pron(
	"deze",
	{ pronType: "Dem", number: "Plur" },
	"👇",
	"ˈdeːzə",
	"Zelfstandig aanwijzend voornaamwoord dichtbij, meervoud.",
	["these"],
	["эти"],
);
const dieDemSing = pron(
	"die",
	{ pronType: "Dem", gender: "Com", number: "Sing" },
	"👉",
	"di",
	"Zelfstandig aanwijzend voornaamwoord verder weg, enkelvoud de-woord.",
	["that one"],
	["тот", "та"],
);
const dieDemPlur = pron(
	"die",
	{ pronType: "Dem", number: "Plur" },
	"👉",
	"di",
	"Zelfstandig aanwijzend voornaamwoord verder weg, meervoud.",
	["those"],
	["те"],
);
const dieRelSing = pron(
	"die",
	{ pronType: "Rel", gender: "Com", number: "Sing" },
	"🔗",
	"di",
	"Betrekkelijk voornaamwoord bij een enkelvoudig de-woord (de man die ik ken).",
	["who", "which", "that"],
	["который", "которая"],
);
const dieRelPlur = pron(
	"die",
	{ pronType: "Rel", number: "Plur" },
	"🔗",
	"di",
	"Betrekkelijk voornaamwoord bij een meervoudig antecedent (de boeken die op tafel liggen).",
	["who", "which", "that"],
	["которые"],
);

/**
 * The reflexivity drill-down unit `zich` (nl/ADR-0005, nl/ADR-0009): unmarked
 * person/number/case so a Reflexive Slot opens it without naming a free cell.
 */
export const dutchReflexivityUnit: AuthoredMember<"nl"> = pron(
	"zich",
	{ pronType: "Prs" },
	"🪞",
	"zɪx",
	"Wederkerend voornaamwoord bij wederkerende werkwoorden (zich herinneren, zich schamen).",
	["oneself (reflexive marker)"],
	["возвратное местоимение (ся / себя)"],
);

function syncretismMember(
	cells: readonly PronMember[],
	ipa: string,
	definition: string,
	en: readonly string[],
	ru: readonly string[],
): AuthoredMember<"nl"> {
	const firstReading = cells[0]?.reading;
	const emoji =
		firstReading && "emojiDescription" in firstReading
			? firstReading.emojiDescription
			: "";
	if (
		emoji === "" ||
		cells.some(
			({ reading }) =>
				!("emojiDescription" in reading) ||
				reading.emojiDescription !== emoji,
		)
	) {
		throw Error(
			"Syncretized Dutch pronoun cells must share one Emoji Description (ADR 0046)",
		);
	}
	const syn = syncretize(cells.map((cell) => cell.lemma));
	return nlMember({ lemma: syn, emoji, ipa, definition, en, ru });
}

/**
 * Dutch PRON Lemma Syncretisms (nl/ADR-0005, ADR 0046): referent-resolved
 * gender/number syncretisms only (never syntactic case).
 */
export const dutchPronounSyncretisms: readonly AuthoredMember<"nl">[] = [
	syncretismMember(
		[zijFemNom, zijPlurNom],
		"zɛi",
		"Beklemtoond onderwerp «zij» waar alleen de context uitmaakt of het vrouwelijk enkelvoud of meervoud is.",
		["she", "they"],
		["она", "они"],
	),
	syncretismMember(
		[zeFemNom, zePlurNom],
		"zə",
		"Onbeklemtoond onderwerp «ze» waar alleen de context uitmaakt of het vrouwelijk enkelvoud of meervoud is.",
		["she", "they"],
		["она", "они"],
	),
	syncretismMember(
		[zeFemAcc, zePlurAcc],
		"zə",
		"Onbeklemtoond voorwerp «ze» waar alleen de context uitmaakt of het vrouwelijk enkelvoud of meervoud is.",
		["her", "them"],
		["её", "их", "им"],
	),
	syncretismMember(
		[dezeDemSing, dezeDemPlur],
		"ˈdeːzə",
		"Zelfstandig aanwijzend «deze» (enkelvoud de-woord of meervoud).",
		["this one", "these"],
		["этот", "эта", "эти"],
	),
	syncretismMember(
		[dieDemSing, dieDemPlur],
		"di",
		"Zelfstandig aanwijzend «die» (enkelvoud de-woord of meervoud).",
		["that one", "those"],
		["тот", "та", "те"],
	),
	syncretismMember(
		[dieRelSing, dieRelPlur],
		"di",
		"Betrekkelijk «die» (enkelvoud de-woord of meervoud).",
		["who", "which", "that"],
		["который", "которая", "которые"],
	),
];

/** Complete Dutch closed PRON inventory (nl/ADR-0005). */
export const dutchPronounMembers: readonly AuthoredMember<"nl">[] = [
	// Strong personal pillars
	pron(
		"ik",
		{ pronType: "Prs", person: "1", number: "Sing", case: "Nom" },
		"🙋",
		"ɪk",
		"Persoonlijk voornaamwoord, eerste persoon enkelvoud, onderwerp.",
		["I"],
		["я"],
	),
	pron(
		"mij",
		{ pronType: "Prs", person: "1", number: "Sing", case: "Acc" },
		"🙋🎯",
		"mɛi",
		"Beklemtoond persoonlijk voornaamwoord, eerste persoon enkelvoud, voorwerp.",
		["me"],
		["меня", "мне"],
	),
	pron(
		"jij",
		{ pronType: "Prs", person: "2", number: "Sing", case: "Nom" },
		"👉",
		"jɛi",
		"Beklemtoond persoonlijk voornaamwoord, tweede persoon enkelvoud, onderwerp.",
		["you"],
		["ты"],
	),
	pron(
		"jou",
		{ pronType: "Prs", person: "2", number: "Sing", case: "Acc" },
		"👉🎯",
		"jɑu",
		"Beklemtoond persoonlijk voornaamwoord, tweede persoon enkelvoud, voorwerp.",
		["you"],
		["тебя", "тебе"],
	),
	pron(
		"u",
		{
			pronType: "Prs",
			person: "2",
			number: "Sing",
			polite: "Form",
			case: "Nom",
		},
		"🎩",
		"y",
		"Beleefd persoonlijk voornaamwoord, tweede persoon, onderwerp.",
		["you (formal)"],
		["вы (вежл.)"],
	),
	pron(
		"u",
		{
			pronType: "Prs",
			person: "2",
			number: "Sing",
			polite: "Form",
			case: "Acc",
		},
		"🎩🎯",
		"y",
		"Beleefd persoonlijk voornaamwoord, tweede persoon, voorwerp.",
		["you (formal)"],
		["вас", "вам (вежл.)"],
	),
	pron(
		"hij",
		{
			pronType: "Prs",
			person: "3",
			number: "Sing",
			gender: "Masc",
			case: "Nom",
		},
		"👨",
		"ɦɛi",
		"Persoonlijk voornaamwoord, derde persoon enkelvoud mannelijk, onderwerp.",
		["he"],
		["он"],
	),
	pron(
		"hem",
		{
			pronType: "Prs",
			person: "3",
			number: "Sing",
			gender: "Masc",
			case: "Acc",
		},
		"👨🎯",
		"ɦɛm",
		"Persoonlijk voornaamwoord, derde persoon enkelvoud mannelijk, voorwerp.",
		["him"],
		["его", "ему"],
	),
	zijFemNom,
	pron(
		"haar",
		{
			pronType: "Prs",
			person: "3",
			number: "Sing",
			gender: "Fem",
			case: "Acc",
		},
		"👩🎯",
		"ɦaːr",
		"Beklemtoond persoonlijk voornaamwoord, derde persoon enkelvoud vrouwelijk, voorwerp.",
		["her"],
		["её", "ей"],
	),
	hetNom,
	hetAcc,
	dutchSubjectExpletiveHet,
	hetSubjectCorrelate,
	hetObjectCorrelate,
	pron(
		"wij",
		{ pronType: "Prs", person: "1", number: "Plur", case: "Nom" },
		"👥🙋",
		"ʋɛi",
		"Beklemtoond persoonlijk voornaamwoord, eerste persoon meervoud, onderwerp.",
		["we"],
		["мы"],
	),
	pron(
		"ons",
		{ pronType: "Prs", person: "1", number: "Plur", case: "Acc" },
		"👥🙋🎯",
		"ɔns",
		"Persoonlijk voornaamwoord, eerste persoon meervoud, voorwerp.",
		["us"],
		["нас", "нам"],
	),
	pron(
		"jullie",
		{ pronType: "Prs", person: "2", number: "Plur", case: "Nom" },
		"👥👉",
		"ˈjʏli",
		"Persoonlijk voornaamwoord, tweede persoon meervoud, onderwerp.",
		["you (plural)"],
		["вы"],
	),
	pron(
		"jullie",
		{ pronType: "Prs", person: "2", number: "Plur", case: "Acc" },
		"👥👉🎯",
		"ˈjʏli",
		"Persoonlijk voornaamwoord, tweede persoon meervoud, voorwerp.",
		["you (plural)"],
		["вас", "вам"],
	),
	zijPlurNom,
	pron(
		"hen",
		{ pronType: "Prs", person: "3", number: "Plur", case: "Acc" },
		"👥🎯",
		"ɦɛn",
		"Beklemtoond persoonlijk voornaamwoord, derde persoon meervoud, lijdend of voorzetselvoorwerp.",
		["them"],
		["их"],
	),
	pron(
		"hun",
		{ pronType: "Prs", person: "3", number: "Plur", case: "Dat" },
		"👥🎁",
		"ɦʏn",
		"Beklemtoond persoonlijk voornaamwoord, derde persoon meervoud, meewerkend voorwerp zonder voorzetsel.",
		["to them", "them"],
		["им"],
	),
	// Full-word weak personal pillars (variant: "Short")
	pron(
		"me",
		{
			pronType: "Prs",
			person: "1",
			number: "Sing",
			case: "Acc",
			variant: "Short",
		},
		"🙋💬🎯",
		"mə",
		"Onbeklemtoond persoonlijk voornaamwoord, eerste persoon enkelvoud, voorwerp.",
		["me"],
		["меня", "мне"],
	),
	pron(
		"je",
		{
			pronType: "Prs",
			person: "2",
			number: "Sing",
			case: "Nom",
			variant: "Short",
		},
		"👉💬",
		"jə",
		"Onbeklemtoond persoonlijk voornaamwoord, tweede persoon enkelvoud (of algemeen ‘men’), onderwerp.",
		["you", "one"],
		["ты", "любой"],
	),
	pron(
		"je",
		{
			pronType: "Prs",
			person: "2",
			number: "Sing",
			case: "Acc",
			variant: "Short",
		},
		"👉💬🎯",
		"jə",
		"Onbeklemtoond persoonlijk voornaamwoord, tweede persoon enkelvoud, voorwerp.",
		["you"],
		["тебя", "тебе"],
	),
	pron(
		"ie",
		{
			pronType: "Prs",
			person: "3",
			number: "Sing",
			gender: "Masc",
			case: "Nom",
			variant: "Short",
		},
		"👨💬",
		"i",
		"Onbeklemtoond persoonlijk voornaamwoord, derde persoon enkelvoud mannelijk, na de persoonsvorm (gaat-ie).",
		["he"],
		["он"],
	),
	zeFemNom,
	zeFemAcc,
	pron(
		"we",
		{
			pronType: "Prs",
			person: "1",
			number: "Plur",
			case: "Nom",
			variant: "Short",
		},
		"👥🙋💬",
		"ʋə",
		"Onbeklemtoond persoonlijk voornaamwoord, eerste persoon meervoud, onderwerp.",
		["we"],
		["мы"],
	),
	zePlurNom,
	zePlurAcc,
	// Demonstratives and relatives
	dezeDemSing,
	dezeDemPlur,
	pron(
		"dit",
		{ pronType: "Dem", gender: "Neut", number: "Sing" },
		"👇⬜",
		"dɪt",
		"Zelfstandig aanwijzend voornaamwoord dichtbij, onzijdig of verwijzend naar een situatie.",
		["this"],
		["это"],
	),
	dieDemSing,
	dieDemPlur,
	pron(
		"dat",
		{ pronType: "Dem", gender: "Neut", number: "Sing" },
		"👉⬜",
		"dɑt",
		"Zelfstandig aanwijzend voornaamwoord verder weg, onzijdig of verwijzend naar een situatie.",
		["that"],
		["то", "это"],
	),
	dieRelSing,
	dieRelPlur,
	pron(
		"dat",
		{ pronType: "Rel", gender: "Neut", number: "Sing" },
		"🔗⬜",
		"dɑt",
		"Betrekkelijk voornaamwoord bij een enkelvoudig het-woord (het boek dat ik lees).",
		["which", "that"],
		["которое"],
	),
	// Interrogatives, relatives (free), indefinites, negatives, totals
	pron(
		"wie",
		{ pronType: "Int" },
		"❓👤",
		"ʋi",
		"Vragend voornaamwoord voor personen (wie belt er?, wiens boek is dat?).",
		["who", "whom"],
		["кто", "кого"],
	),
	pron(
		"wie",
		{ pronType: "Rel" },
		"🔗👤",
		"ʋi",
		"Betrekkelijk voornaamwoord voor personen zonder antecedent of na een voorzetsel (wie zoet is, de man met wie ik sprak, wiens/wier).",
		["who", "whom", "whose"],
		["кто", "который", "чей"],
	),
	pron(
		"wat",
		{ pronType: "Int", gender: "Neut" },
		"❓📦",
		"ʋɑt",
		"Vragend voornaamwoord voor zaken of gebeurtenissen (wat zie je?).",
		["what"],
		["что"],
	),
	pron(
		"wat",
		{ pronType: "Rel", gender: "Neut" },
		"🔗📦",
		"ʋɑt",
		"Betrekkelijk voornaamwoord voor zaken, bijvoeglijke naamwoorden of hele zinnen (alles wat ik weet, het mooiste wat er is).",
		["what", "which", "that"],
		["что", "то что"],
	),
	pron(
		"iemand",
		{ pronType: "Ind" },
		"👤❓",
		"ˈimɑnt",
		"Onbepaald voornaamwoord voor een niet nader genoemde persoon.",
		["someone", "somebody", "anyone"],
		["кто-то", "кто-нибудь"],
	),
	pron(
		"niemand",
		{ pronType: "Neg" },
		"🚫👤",
		"ˈnimɑnt",
		"Ontkennend voornaamwoord: geen enkel mens.",
		["nobody", "no one"],
		["никто"],
	),
	pron(
		"iets",
		{ pronType: "Ind" },
		"📦❓",
		"its",
		"Onbepaald voornaamwoord voor een niet nader genoemde zaak.",
		["something", "anything"],
		["что-то", "что-нибудь"],
	),
	pron(
		"niets",
		{ pronType: "Neg" },
		"🚫📦",
		"nits",
		"Ontkennend voornaamwoord: geen enkele zaak (spreektaal: niks).",
		["nothing"],
		["ничто", "ничего"],
	),
	pron(
		"men",
		{ pronType: "Ind", case: "Nom" },
		"👤🌐",
		"mɛn",
		"Onbepaald voornaamwoord voor mensen in het algemeen, alleen als onderwerp.",
		["one", "people"],
		["говорят", "принято"],
	),
	pron(
		"iedereen",
		{ pronType: "Tot" },
		"👥🌐",
		"ˌidəˈreːn",
		"Onbepaald voornaamwoord: alle mensen zonder uitzondering.",
		["everyone", "everybody"],
		["все", "каждый"],
	),
	pron(
		"alles",
		{ pronType: "Tot" },
		"🌐📦",
		"ˈɑləs",
		"Onbepaald voornaamwoord: alle zaken samen.",
		["everything"],
		["всё"],
	),
	pron(
		"veel",
		{ pronType: "Ind" },
		"📈",
		"veːl",
		"Zelfstandig gebruikt onbepaald voornaamwoord: een grote hoeveelheid.",
		["much", "a lot"],
		["много", "многое"],
	),
	pron(
		"weinig",
		{ pronType: "Ind" },
		"📉",
		"ˈʋɛinəx",
		"Zelfstandig gebruikt onbepaald voornaamwoord: een kleine hoeveelheid.",
		["little", "not much"],
		["мало", "немногое"],
	),
	pron(
		"beide",
		{ pronType: "Tot", number: "Plur" },
		"👯",
		"ˈbɛidə",
		"Zelfstandig gebruikt voornaamwoord voor twee personen of zaken (beiden).",
		["both"],
		["оба", "обе"],
	),
	// Reflexives and reciprocal
	pron(
		"zich",
		{ pronType: "Prs", person: "3" },
		"🪞👤",
		"zɪx",
		"Wederkerend voornaamwoord van de derde persoon (hij wast zich).",
		["himself", "herself", "itself", "themselves"],
		["себя"],
	),
	dutchReflexivityUnit,
	pron(
		"mezelf",
		{ pronType: "Prs", person: "1", number: "Sing" },
		"🪞🙋",
		"məˈzɛlf",
		"Versterkt wederkerend voornaamwoord, eerste persoon enkelvoud.",
		["myself"],
		["сам себя (я)"],
	),
	pron(
		"jezelf",
		{ pronType: "Prs", person: "2", number: "Sing" },
		"🪞👉",
		"jəˈzɛlf",
		"Versterkt wederkerend voornaamwoord, tweede persoon enkelvoud.",
		["yourself"],
		["сам себя (ты)"],
	),
	pron(
		"uzelf",
		{ pronType: "Prs", person: "2", number: "Sing", polite: "Form" },
		"🪞🎩",
		"yˈzɛlf",
		"Versterkt wederkerend voornaamwoord, beleefdheidsvorm.",
		["yourself (formal)"],
		["себя (вежл.)"],
	),
	pron(
		"zichzelf",
		{ pronType: "Prs", person: "3" },
		"🪞👤✨",
		"zɪxˈzɛlf",
		"Versterkt wederkerend voornaamwoord van de derde persoon.",
		["himself", "herself", "itself", "themselves"],
		["самого себя"],
	),
	pron(
		"onszelf",
		{ pronType: "Prs", person: "1", number: "Plur" },
		"🪞👥",
		"ɔnsˈzɛlf",
		"Versterkt wederkerend voornaamwoord, eerste persoon meervoud.",
		["ourselves"],
		["самих себя"],
	),
	pron(
		"elkaar",
		{ pronType: "Rcp" },
		"🤝🔄",
		"ɛlˈkaːr",
		"Wederkerig voornaamwoord voor onderlinge betrokkenheid (spreektaal: mekaar).",
		["each other", "one another"],
		["друг друга"],
	),
	...dutchPronounSyncretisms,
];
