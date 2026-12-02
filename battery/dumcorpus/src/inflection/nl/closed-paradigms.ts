import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import { splitDutchSeparable } from "./orthography.js";

export type DutchClosedVerbParadigm = {
	/** [1sg, 2sg, 3sg, pl] present indicative. */
	readonly present: readonly [string, string, string, string];
	/** [sing, plur] past indicative. */
	readonly preterite: readonly [string, string];
	readonly pastParticiple: string;
	readonly imperative: string;
};

/** Closed irregular Dutch auxiliary, modal, and core verb paradigms. */
const closedVerbs: Readonly<Record<string, DutchClosedVerbParadigm>> = {
	zijn: {
		present: ["ben", "bent", "is", "zijn"],
		preterite: ["was", "waren"],
		pastParticiple: "geweest",
		imperative: "wees",
	},
	hebben: {
		present: ["heb", "hebt", "heeft", "hebben"],
		preterite: ["had", "hadden"],
		pastParticiple: "gehad",
		imperative: "heb",
	},
	worden: {
		present: ["word", "wordt", "wordt", "worden"],
		preterite: ["werd", "werden"],
		pastParticiple: "geworden",
		imperative: "word",
	},
	zullen: {
		present: ["zal", "zult", "zal", "zullen"],
		preterite: ["zou", "zouden"],
		pastParticiple: "",
		imperative: "",
	},
	krijgen: {
		present: ["krijg", "krijgt", "krijgt", "krijgen"],
		preterite: ["kreeg", "kregen"],
		pastParticiple: "gekregen",
		imperative: "krijg",
	},
	laten: {
		present: ["laat", "laat", "laat", "laten"],
		preterite: ["liet", "lieten"],
		pastParticiple: "gelaten",
		imperative: "laat",
	},
	kunnen: {
		present: ["kan", "kunt", "kan", "kunnen"],
		preterite: ["kon", "konden"],
		pastParticiple: "gekund",
		imperative: "",
	},
	moeten: {
		present: ["moet", "moet", "moet", "moeten"],
		preterite: ["moest", "moesten"],
		pastParticiple: "gemoeten",
		imperative: "",
	},
	mogen: {
		present: ["mag", "mag", "mag", "mogen"],
		preterite: ["mocht", "mochten"],
		pastParticiple: "gemogen",
		imperative: "",
	},
	willen: {
		present: ["wil", "wilt", "wil", "willen"],
		preterite: ["wilde", "wilden"],
		pastParticiple: "gewild",
		imperative: "wil",
	},
	gaan: {
		present: ["ga", "gaat", "gaat", "gaan"],
		preterite: ["ging", "gingen"],
		pastParticiple: "gegaan",
		imperative: "ga",
	},
	staan: {
		present: ["sta", "staat", "staat", "staan"],
		preterite: ["stond", "stonden"],
		pastParticiple: "gestaan",
		imperative: "sta",
	},
	doen: {
		present: ["doe", "doet", "doet", "doen"],
		preterite: ["deed", "deden"],
		pastParticiple: "gedaan",
		imperative: "doe",
	},
	zien: {
		present: ["zie", "ziet", "ziet", "zien"],
		preterite: ["zag", "zagen"],
		pastParticiple: "gezien",
		imperative: "zie",
	},
	slaan: {
		present: ["sla", "slaat", "slaat", "slaan"],
		preterite: ["sloeg", "sloegen"],
		pastParticiple: "geslagen",
		imperative: "sla",
	},
	komen: {
		present: ["kom", "komt", "komt", "komen"],
		preterite: ["kwam", "kwamen"],
		pastParticiple: "gekomen",
		imperative: "kom",
	},
};

const inseparableCompoundPrefixes = [
	"onder",
	"over",
	"voor",
	"door",
	"weer",
	"her",
	"ont",
	"ver",
	"mis",
	"vol",
	"be",
	"er",
	"ge",
	"om",
] as const;

function stripLeadingGe(participle: string): string {
	return participle.startsWith("ge") ? participle.slice(2) : participle;
}

/**
 * Resolves a closed irregular Dutch verb paradigm for simplex verbs (`zijn`,
 * `staan`), separable compounds (`opstaan`, `aankomen`, `wegzijn`), and
 * inseparable prefixed compounds (`verstaan`, `bekomen`, `voldoen`).
 */
export function closedDutchVerbOf(
	lemma: Dumling.Lemma<"nl">,
): DutchClosedVerbParadigm | undefined {
	if (lemma.kind !== "AUX" && lemma.kind !== "VERB") return undefined;
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	const hasSepPrefix =
		typeof core.hasSepPrefix === "string" ? core.hasSepPrefix : null;
	const { base, particle } = splitDutchSeparable(
		lemma.canonicalForm,
		hasSepPrefix,
	);
	const direct = closedVerbs[base];
	if (direct !== undefined) {
		if (particle === undefined) return direct;
		return {
			present: direct.present,
			preterite: direct.preterite,
			pastParticiple:
				direct.pastParticiple === ""
					? ""
					: `${particle}${direct.pastParticiple}`,
			imperative: direct.imperative,
		};
	}
	if (particle !== undefined) return undefined;
	const folded = foldCase(lemma.canonicalForm, "nl");
	for (const prefix of inseparableCompoundPrefixes) {
		if (!folded.startsWith(prefix)) continue;
		const rest = closedVerbs[folded.slice(prefix.length)];
		if (rest === undefined) continue;
		return {
			present: [
				`${prefix}${rest.present[0]}`,
				`${prefix}${rest.present[1]}`,
				`${prefix}${rest.present[2]}`,
				`${prefix}${rest.present[3]}`,
			],
			preterite: [
				`${prefix}${rest.preterite[0]}`,
				`${prefix}${rest.preterite[1]}`,
			],
			pastParticiple:
				rest.pastParticiple === ""
					? ""
					: `${prefix}${stripLeadingGe(rest.pastParticiple)}`,
			imperative:
				rest.imperative === "" ? "" : `${prefix}${rest.imperative}`,
		};
	}
	return undefined;
}
