import {
	type ReflexiveSlot,
	reflexiveSlotOf,
} from "../../../../../../shared/reflexive-slot";
import {
	fixedPart,
	fixedPhrase,
	type PatternComplement,
	type PatternComplementView,
	separablePrefix,
	splitCanonicalForm,
	type ValencyLemma,
	type ValencyLinePart,
	type ValencyPatternLike,
} from "../../../../universal/blocks/valency-line";

/** The German complements the line shows by case. */
type SlotCase = "Nom" | "Acc" | "Dat" | "Gen";
type RenderedCase = Exclude<SlotCase, "Nom">;

/**
 * Which case the line names beside a lexical reflexive (#1285, a
 * presentation choice). The default follows Duden, which names a dative
 * reflexive and leaves the accusative unmarked (`sich (Dat) jN vorstellen`).
 */
export type ValencyLineStyle = {
	readonly reflexiveCase: "DativeOnly" | "Always" | "Never";
};

export const DEFAULT_VALENCY_LINE_STYLE: ValencyLineStyle = {
	reflexiveCase: "DativeOnly",
};

/** jemanden, jemandem, jemandes: `j` plus the ending the case gives it. */
const CASE_TOKEN = {
	Nom: "jD",
	Acc: "jN",
	Dat: "jM",
	Gen: "jS",
} as const satisfies Record<SlotCase, string>;

/** Bare case objects in German citation order: `jemandem etwas`. */
const CASE_SLOT_ORDER = [
	"Dat",
	"Acc",
	"Gen",
] as const satisfies readonly RenderedCase[];

/**
 * Formats one concrete German Valency Pattern around its Lemma (ADR 0034),
 * or `null` when the pattern carries no non-subject complement and no
 * reflexive (e.g. a bare intransitive `[Nom]`).
 *
 * A verb pattern reads: reflexive `sich`, bare case objects (Dat, Acc, Gen),
 * prepositional complements, adverbial/predicative/clause complements, any
 * Locution fixed words, and last the head with separable prefix bar:
 * `jN nach jM fragen`, `sich an jN erinnern`, `darauf, dass … achten`,
 * `mit jM zu tun haben`. A non-verb head comes first: `stolz auf jN`,
 * `Angst vor jM`.
 */
export function germanValencyPatternLine(
	lemma: ValencyLemma,
	pattern: ValencyPatternLike,
	style: ValencyLineStyle = DEFAULT_VALENCY_LINE_STYLE,
	emojiDescription?: string,
): readonly ValencyLinePart[] | null {
	const { head, fixed } = splitCanonicalForm(lemma);
	const first = lemma.kind !== "VERB";
	const prefix = separablePrefix(lemma.coreFeatures, head);
	const reflexive = reflexiveSlotOf([pattern], emojiDescription);
	const complementViews = pattern.flatMap((item) => {
		const view = complementViewOf(item);
		return view === null ? [] : [view];
	});
	if (complementViews.length === 0 && !reflexive) return null;

	const inFixed = (preposition: string | null): preposition is string =>
		preposition !== null && fixed.includes(preposition);

	const remaining: ComplementPart[] = [];
	const fixedInserts: {
		readonly after: string;
		readonly part: ValencyLinePart;
	}[] = [];
	for (const view of complementViews) {
		if (view.kind === "Case" && inFixed(view.preposition)) {
			fixedInserts.push({
				after: view.preposition,
				part: {
					part: "Complement",
					complement: { ...view, preposition: null },
				},
			});
		} else {
			remaining.push({ part: "Complement", complement: view });
		}
	}

	const caseComplements = CASE_SLOT_ORDER.flatMap((grammaticalCase) =>
		remaining.filter(
			({ complement }) =>
				complement.kind === "Case" &&
				complement.preposition === null &&
				complement.case === grammaticalCase,
		),
	);
	const prepositionComplements = remaining.filter(
		({ complement }) =>
			complement.kind === "Case" && complement.preposition !== null,
	);
	const markerlessComplements = remaining.filter(
		({ complement }) => complement.kind === "Placeholder",
	);

	const hasNom = pattern.some(
		(item) => item.kind === "Case" && item.governedCase === "Nom",
	);
	const expletive: ValencyLinePart | null =
		lemma.kind === "VERB" &&
		fixed[0]?.toLocaleLowerCase("de") !== "es" &&
		!hasNom
			? { part: "Expletive", text: "es" }
			: null;
	const sich = reflexive ? reflexivePart(reflexive, style) : null;
	const governor = reflexive?.preposition ?? null;
	const governed = inFixed(governor);
	const lead = !governed && fixed[0] === "es" ? fixed.slice(0, 1) : [];
	const phrase = fixedPhrase(fixed.slice(lead.length), [
		...(sich && governed ? [{ after: governor, part: sich }] : []),
		...fixedInserts,
	]);
	const complements: ValencyLinePart[] = [
		...(expletive ? [expletive] : []),
		...fixedPart(lead),
		...(sich && !governed ? [sich] : []),
		...caseComplements,
		...prepositionComplements,
		...markerlessComplements,
		...phrase,
	];
	const headPart: ValencyLinePart = { part: "Head", text: head, prefix };
	return first ? [headPart, ...complements] : [...complements, headPart];
}

/** The reflexive as the line shows it, with the case its style names. */
function reflexivePart(
	reflexive: ReflexiveSlot,
	style: ValencyLineStyle,
): ValencyLinePart {
	const shown =
		style.reflexiveCase === "Always" ||
		(style.reflexiveCase === "DativeOnly" &&
			reflexive.governedCase === "Dat");
	return {
		part: "Reflexive",
		text: "sich",
		case: shown ? reflexive.governedCase : null,
	};
}

type ComplementPart = Extract<ValencyLinePart, { part: "Complement" }>;

const ADVERBIAL_STAND_IN: Readonly<Record<string, string>> = {
	Place: "irgendwo",
	Direction: "irgendwohin",
	Manner: "irgendwie",
	Duration: "irgendwie lange",
	Measure: "irgendwie viel",
};

const PREDICATIVE_MARKER: Readonly<Record<string, string | null>> = {
	None: null,
	Als: "als",
	Für: "für",
};

const CLAUSE_FORM_TEXT: Readonly<Record<string, string>> = {
	ZuInfinitive: "etw zu tun",
	BareInfinitive: "etw tun",
	Dass: "dass …",
	Ob: "ob …",
	W: "w- …",
};

/** Forms the German `da(r)-` pronominal adverb for a correlate preposition. */
function daCorrelate(preposition: string): string {
	return /^[aeiouäöü]/iu.test(preposition)
		? `dar${preposition}`
		: `da${preposition}`;
}

function complementViewOf(
	complement: PatternComplement,
): PatternComplementView | null {
	switch (complement.kind) {
		case "Case":
		case "Preposition": {
			const grammaticalCase = CASE_SLOT_ORDER.find(
				(rendered) => rendered === complement.governedCase,
			);
			if (grammaticalCase === undefined) return null;
			return {
				kind: "Case",
				preposition:
					complement.kind === "Preposition"
						? (complement.preposition?.canonicalForm ?? null)
						: null,
				case: grammaticalCase,
				token: CASE_TOKEN[grammaticalCase],
			};
		}
		case "Adverbial": {
			const text =
				complement.standIn !== undefined
					? ADVERBIAL_STAND_IN[complement.standIn]
					: undefined;
			return text !== undefined
				? { kind: "Placeholder", marker: null, text }
				: null;
		}
		case "Predicative": {
			const marker =
				complement.marker !== undefined
					? PREDICATIVE_MARKER[complement.marker]
					: undefined;
			if (marker === undefined) return null;
			return marker === null
				? { kind: "Placeholder", marker: null, text: "irgendwie" }
				: { kind: "Placeholder", marker, text: "…" };
		}
		case "Clause": {
			const text =
				complement.form !== undefined
					? CLAUSE_FORM_TEXT[complement.form]
					: undefined;
			if (text === undefined) return null;
			const preposition = complement.preposition?.canonicalForm;
			return {
				kind: "Placeholder",
				marker: preposition ? `${daCorrelate(preposition)},` : null,
				text,
			};
		}
		default:
			return null;
	}
}
