import type { ReflexiveSlot } from "../../../../shared/reflexive-slot";

/**
 * One concrete Valency Pattern as a Valency Block reads it (ADR 0034): a
 * flat list of concrete complements realized by an occurrence, with no
 * optionality statuses and no inline alternatives.
 */
export type PatternComplement = {
	readonly kind: string;
	readonly governedCase?: string;
	readonly preposition?: { readonly canonicalForm: string };
	readonly standIn?: string;
	readonly marker?: string;
	readonly form?: string;
};

export type ValencyPatternLike = readonly PatternComplement[];

/** One concrete complement rendered inside a Valency Pattern line. */
export type PatternComplementView =
	| {
			readonly kind: "Case";
			/**
			 * The preposition printed before the token (legacy shorthand for `before`).
			 * It is `null` for a bare case object, and for a complement whose preposition
			 * is the Fixed word right before it (`mit jM zu tun haben`).
			 */
			readonly preposition: string | null;
			readonly case: string;
			/** The person/thing stand-in for the case: `jN`, `jM`, `jS`, `bir şeye`, etc. */
			readonly token: string;
			/** Optional leading adposition/marker (overrides `preposition` when given, #1397). */
			readonly before?: string | null;
			/** Optional trailing postposition/circumposition closer (`göre`, `willen`, `を`, #1397). */
			readonly after?: string | null;
			/** String joining `before`/`token`/`after` (defaults to `" "`; `""` for Japanese particles). */
			readonly joiner?: string;
	  }
	| {
			readonly kind: "Placeholder";
			/** A Predicative marker (`als`, `für`, `voor`), governed preposition (`op`), or correlate (`darauf,`, `erop,`). */
			readonly marker: string | null;
			/** The dictionary stand-in (`irgendwo`, `iemand`, `iets`, `dat …`, `もの`, `…`). */
			readonly text: string;
			/** Optional leading adposition/marker (overrides `marker` when given, #1397). */
			readonly before?: string | null;
			/** Optional trailing postposition/particle/circumposition closer (`を`, `göre`, `willen`, #1397). */
			readonly after?: string | null;
			/** String joining `before`/`text`/`after` (defaults to `" "`; `""` for Japanese particles). */
			readonly joiner?: string;
	  };

/** One piece of a Valency Pattern line or Surface line, in reading order. */
export type ValencyLinePart =
	| {
			readonly part: "Head";
			readonly text: string;
			/** A separable verb's prefix, which the line splits off: `auf|passen`, `op|bellen`. */
			readonly prefix: string | null;
			/** Join separator placed before this part when it is not first (defaults to `" "`). */
			readonly separator?: string;
	  }
	| {
			/** A grammatical subject expletive on a subjectless verb pattern (`es` in `es jN geben`). */
			readonly part: "Expletive";
			readonly text: string;
			/** Join separator placed before this part when it is not first (defaults to `" "`). */
			readonly separator?: string;
	  }
	| {
			readonly part: "Reflexive";
			readonly text: string;
			/** The case the line names beside the reflexive, if the language and style name one. */
			readonly case: string | null;
			/** Join separator placed before this part when it is not first (defaults to `" "`). */
			readonly separator?: string;
	  }
	| {
			readonly part: "Fixed";
			readonly text: string;
			/** Join separator placed before this part when it is not first (defaults to `" "`). */
			readonly separator?: string;
	  }
	/** A Fixed word a complement or the reflexive follows: `mit` in `mit jM zu tun haben`. */
	| {
			readonly part: "Preposition";
			readonly text: string;
			/** Join separator placed before this part when it is not first (defaults to `" "`). */
			readonly separator?: string;
	  }
	| {
			readonly part: "Complement";
			readonly complement: PatternComplementView;
			/** Join separator placed before this part when it is not first (defaults to `" "`). */
			readonly separator?: string;
	  };

export type ValencyLemma = {
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
	readonly coreFeatures: unknown;
};

/** What a Surface's line is printed from: the stored Surface and its Lemma. */
export type LinedSurface = {
	/** The base-order form: the Lemma's words inflected, the verb last (#1293). */
	readonly normalizedSurface: string;
	readonly inflectionalFeatures: Readonly<Record<string, unknown>>;
	readonly lemma: ValencyLemma;
};

/**
 * The Reading context a Surface line reads: only whether the active
 * Reading is lexically reflexive (`sich`, `zich`). Variable valency
 * complements live in the Reading's dedicated Valency Block (ADR 0034),
 * never on the Surface tail or Attestation caption.
 */
export type SurfaceReadingContext = {
	readonly emojiDescription?: string;
	readonly reflexive?: ReflexiveSlot | null;
};

/**
 * Formats a Valency or Surface line as one run of plain text. A separable
 * prefix loses its bar.
 */
export function valencyLineText(parts: readonly ValencyLinePart[]): string {
	return parts
		.map((part, index) =>
			index === 0
				? partText(part)
				: `${part.separator ?? " "}${partText(part)}`,
		)
		.join("");
}

function complementText(complement: PatternComplementView): string {
	const joiner = complement.joiner ?? " ";
	const before =
		complement.before !== undefined
			? complement.before
			: complement.kind === "Case"
				? complement.preposition
				: complement.marker;
	const core =
		complement.kind === "Case" ? complement.token : complement.text;
	const after = complement.after ?? null;
	return [before, core, after]
		.filter((part): part is string => part !== null && part.length > 0)
		.join(joiner);
}

function partText(part: ValencyLinePart): string {
	switch (part.part) {
		case "Head":
		case "Expletive":
		case "Fixed":
		case "Preposition":
			return part.text;
		case "Reflexive":
			return part.case ? `${part.text} (${part.case})` : part.text;
		case "Complement":
			return complementText(part.complement);
	}
}

export function fixedPart(words: readonly string[]): ValencyLinePart[] {
	return words.length > 0 ? [{ part: "Fixed", text: words.join(" ") }] : [];
}

/**
 * A Locution's Fixed words, with each insert right after the first
 * occurrence of the word it follows, which is its preposition.
 */
export function fixedPhrase(
	words: readonly string[],
	inserts: readonly {
		readonly after: string;
		readonly part: ValencyLinePart;
	}[],
): ValencyLinePart[] {
	const parts: ValencyLinePart[] = [];
	let run: string[] = [];
	const placed = new Set<string>();
	for (const word of words) {
		run.push(word);
		if (placed.has(word)) continue;
		const following = inserts.filter(({ after }) => after === word);
		if (following.length === 0) continue;
		placed.add(word);
		parts.push(
			...fixedPart(run.slice(0, -1)),
			{ part: "Preposition", text: word },
			...following.map(({ part }) => part),
		);
		run = [];
	}
	return [...parts, ...fixedPart(run)];
}

/** Unicode-lowercase infinitive ending in `-n` (covers German `äöüß` and Dutch `ëïé` etc.). */
const DEFAULT_INFINITIVE_PATTERN = /^\p{Ll}+n$/u;

/**
 * A verbal Locution's head is its final infinitive (`auf den Keks gehen`,
 * `een einde maken`, `op iemand beïnvloeden`), and its other words are Fixed.
 * Any other Canonical Form is its own head. Non-Germanic languages may pass a
 * custom `headSplitter` instead of relying on `-n` infinitives (#1397).
 */
export function splitCanonicalForm(
	lemma: ValencyLemma,
	infinitivePatternOrSplitter:
		| RegExp
		| ((lemma: ValencyLemma) => {
				readonly head: string;
				readonly fixed: readonly string[];
		  }) = DEFAULT_INFINITIVE_PATTERN,
): {
	readonly head: string;
	readonly fixed: readonly string[];
} {
	if (typeof infinitivePatternOrSplitter === "function")
		return infinitivePatternOrSplitter(lemma);
	const words = lemma.canonicalForm.trim().split(/\s+/u);
	const last = words.at(-1) ?? "";
	if (
		lemma.kind !== "VERB" ||
		words.length < 2 ||
		!infinitivePatternOrSplitter.test(last)
	) {
		return { head: lemma.canonicalForm, fixed: [] };
	}
	return { head: last, fixed: words.slice(0, -1) };
}

/** The `hasSepPrefix` Core Feature, when it really begins the head. */
export function separablePrefix(
	coreFeatures: unknown,
	head: string,
): string | null {
	if (
		typeof coreFeatures !== "object" ||
		coreFeatures === null ||
		!("hasSepPrefix" in coreFeatures)
	) {
		return null;
	}
	const prefix = coreFeatures.hasSepPrefix;
	return typeof prefix === "string" &&
		prefix !== "" &&
		head.startsWith(prefix) &&
		head.length > prefix.length
		? prefix
		: null;
}
