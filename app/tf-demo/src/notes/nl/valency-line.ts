import { reflexiveSlotOf } from "../../../shared/reflexive-slot";
import {
	fixedPart,
	fixedPhrase,
	type PatternComplementView,
	separablePrefix,
	splitCanonicalForm,
	type ValencyLemma,
	type ValencyLinePart,
	type ValencyPatternLike,
	valencyLineText,
} from "../universal/blocks/valency-line";

type PatternComplement = ValencyPatternLike[number];

const DUTCH_ADVERBIAL_STAND_IN: Readonly<Record<string, string>> = {
	Ergens: "ergens",
	ErgensNaartoe: "ergens naartoe",
	OpEenManier: "op een manier",
	Zolang: "zolang",
	Zoveel: "zoveel",
};

const DUTCH_PREDICATIVE_MARKER: Readonly<Record<string, string | null>> = {
	None: null,
	Als: "als",
	Voor: "voor",
};

const DUTCH_CLAUSE_FORM_TEXT: Readonly<Record<string, string>> = {
	TeInfinitive: "iets te doen",
	BareInfinitive: "iets doen",
	Dat: "dat …",
	Of: "of …",
	W: "wie/wat …",
};

/** Forms the Dutch `er-` pronominal adverb for a correlate preposition (`met` → `ermee`, `tot` → `ertoe`). */
function erCorrelate(preposition: string): string {
	if (preposition === "met") return "ermee";
	if (preposition === "tot") return "ertoe";
	return `er${preposition}`;
}

function dutchComplementViewOf(
	complement: PatternComplement,
): PatternComplementView | null {
	switch (complement.kind) {
		case "IndirectObject":
			return { kind: "Placeholder", marker: null, text: "iemand" };
		case "DirectObject":
			return { kind: "Placeholder", marker: null, text: "iets" };
		case "Preposition": {
			const prep = complement.preposition?.canonicalForm ?? null;
			return prep
				? { kind: "Placeholder", marker: prep, text: "iets" }
				: null;
		}
		case "Adverbial": {
			const text =
				complement.standIn !== undefined
					? DUTCH_ADVERBIAL_STAND_IN[complement.standIn]
					: undefined;
			return text !== undefined
				? { kind: "Placeholder", marker: null, text }
				: null;
		}
		case "Predicative": {
			const marker =
				complement.marker !== undefined
					? DUTCH_PREDICATIVE_MARKER[complement.marker]
					: undefined;
			if (marker === undefined) return null;
			return { kind: "Placeholder", marker, text: "…" };
		}
		case "Clause": {
			const text =
				complement.form !== undefined
					? DUTCH_CLAUSE_FORM_TEXT[complement.form]
					: undefined;
			if (text === undefined) return null;
			const prep = complement.preposition?.canonicalForm;
			return {
				kind: "Placeholder",
				marker: prep ? `${erCorrelate(prep)},` : null,
				text,
			};
		}
		default:
			return null;
	}
}

/**
 * Formats one concrete Dutch caseless Valency Pattern around its Lemma
 * (ADR 0034, nl/ADR-0009), or `null` when the pattern has only a `Subject`
 * and no reflexive or non-subject complement.
 *
 * Examples:
 * - `[Subject, Preposition(op)]` on `wachten` → `op iets wachten`
 * - `[Subject, IndirectObject, DirectObject]` on `geven` → `iemand iets geven`
 * - `[Subject, Reflexive, DirectObject]` on `herinneren` → `zich iets herinneren`
 * - `[Preposition(op)]` on ADJ `trots` → `trots op iets`
 */
export function dutchValencyPatternLine(
	lemma: ValencyLemma,
	pattern: ValencyPatternLike,
	emojiDescription?: string,
): readonly ValencyLinePart[] | null {
	const { head, fixed } = splitCanonicalForm(lemma);
	const headFirst = lemma.kind !== "VERB";
	const prefix = separablePrefix(lemma.coreFeatures, head);
	const reflexive = reflexiveSlotOf([pattern], emojiDescription, "nl");

	const indirectObjects: ValencyLinePart[] = [];
	const directObjects: ValencyLinePart[] = [];
	const prepositions: ValencyLinePart[] = [];
	const others: ValencyLinePart[] = [];
	const fixedInserts: {
		readonly after: string;
		readonly part: ValencyLinePart;
	}[] = [];

	const inFixed = (preposition: string | null): preposition is string =>
		preposition !== null && fixed.includes(preposition);

	for (const item of pattern) {
		const view = dutchComplementViewOf(item);
		if (!view) continue;
		if (
			item.kind === "Preposition" &&
			view.kind === "Placeholder" &&
			inFixed(view.marker)
		) {
			fixedInserts.push({
				after: view.marker,
				part: {
					part: "Complement",
					complement: { ...view, marker: null },
				},
			});
			continue;
		}
		const part: ValencyLinePart = { part: "Complement", complement: view };
		if (item.kind === "IndirectObject") indirectObjects.push(part);
		else if (item.kind === "DirectObject") directObjects.push(part);
		else if (item.kind === "Preposition") prepositions.push(part);
		else others.push(part);
	}

	const totalComplements =
		indirectObjects.length +
		directObjects.length +
		prepositions.length +
		others.length +
		fixedInserts.length;
	if (totalComplements === 0 && !reflexive) return null;

	const zich: ValencyLinePart | null = reflexive
		? { part: "Reflexive", text: "zich", case: null }
		: null;
	const governor = reflexive?.preposition ?? null;
	const governed = inFixed(governor);
	const lead = !governed && fixed[0] === "het" ? fixed.slice(0, 1) : [];
	const phrase = fixedPhrase(fixed.slice(lead.length), [
		...(zich && governed ? [{ after: governor, part: zich }] : []),
		...fixedInserts,
	]);

	const complements: ValencyLinePart[] = [
		...fixedPart(lead),
		...(zich && !governed ? [zich] : []),
		...indirectObjects,
		...directObjects,
		...prepositions,
		...others,
		...phrase,
	];
	const headPart: ValencyLinePart = { part: "Head", text: head, prefix };
	return headFirst ? [headPart, ...complements] : [...complements, headPart];
}

export { valencyLineText };
