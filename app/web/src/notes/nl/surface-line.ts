import { reflexiveMarker } from "dumcorpus/inventories";
import type { ReflexiveSlot } from "../../../shared/reflexive-slot";
import {
	fixedPart,
	fixedPhrase,
	type LinedSurface,
	type SurfaceReadingContext,
	separablePrefix,
	splitCanonicalForm,
	type ValencyLinePart,
} from "../universal/blocks/valency-line";

/**
 * The display line of a Dutch Surface (nl/ADR-0007, nl/ADR-0009): its stored
 * base-order form (auxiliary-first red order for verbal complexes) with any
 * separable prefix split by a muted bar (`op|bel`, `heeft op|gebeld`,
 * `zal op|bellen`, imperative `bel op`), plus caseless `zich` when the active
 * Reading has a Required lexical reflexive (`🪞`), keeping expletive `het`
 * ahead of `zich` (`het zich voor|doet`).
 */
export function dutchSurfaceLine(
	surface: LinedSurface,
	reading?: SurfaceReadingContext | null,
): readonly ValencyLinePart[] {
	const { lemma, normalizedSurface } = surface;
	const bare: ValencyLinePart[] = [
		{ part: "Head", text: normalizedSurface, prefix: null },
	];
	if (lemma.kind !== "VERB" && lemma.kind !== "AUX") return bare;

	const words = normalizedSurface.trim().split(/\s+/u);
	const { fixed } = splitCanonicalForm(lemma);
	const imperative = surface.inflectionalFeatures.mood === "Imp";
	const { expletiveLead, restWords } = peelExpletiveLead(
		words,
		fixed,
		surface.inflectionalFeatures.expletive === "Subject",
		imperative,
	);
	if (restWords.length <= fixed.length) return bare;

	const verbWords = imperative
		? restWords.slice(0, restWords.length - fixed.length)
		: restWords.slice(fixed.length);
	const fixedWords = imperative
		? restWords.slice(restWords.length - fixed.length)
		: restWords.slice(0, fixed.length);

	const cluster = splitDutchVerbCluster(
		verbWords,
		lemma.coreFeatures,
		imperative,
	);
	const requiredReflexive = requiredReflexiveOf(reading);
	if (!requiredReflexive) {
		return imperative
			? [
					cluster.headPart,
					...fixedPart(fixedWords),
					...fixedPart(cluster.separated),
				]
			: [
					...fixedPart(expletiveLead),
					...fixedPart(fixedWords),
					...cluster.parts,
				];
	}

	return formatReflexiveSurface({
		expletiveLead,
		fixedWords,
		cluster,
		governor: requiredReflexive.preposition,
		imperative,
	});
}

function peelExpletiveLead(
	words: readonly string[],
	fixed: readonly string[],
	isSubjectExpletive: boolean,
	imperative: boolean,
): {
	readonly expletiveLead: readonly string[];
	readonly restWords: readonly string[];
} {
	const hasSeparateExpletive =
		!imperative &&
		isSubjectExpletive &&
		fixed[0]?.toLocaleLowerCase("nl") !== "het" &&
		words[0]?.toLocaleLowerCase("nl") === "het" &&
		words.length > fixed.length + 1;
	return hasSeparateExpletive
		? { expletiveLead: words.slice(0, 1), restWords: words.slice(1) }
		: { expletiveLead: [], restWords: words };
}

type DutchVerbCluster = {
	readonly headPart: ValencyLinePart;
	readonly parts: readonly ValencyLinePart[];
	readonly separated: readonly string[];
};

function splitDutchVerbCluster(
	verbWords: readonly string[],
	coreFeatures: unknown,
	imperative: boolean,
): DutchVerbCluster {
	const last = verbWords.at(-1);
	const separated =
		imperative &&
		verbWords.length > 1 &&
		last !== undefined &&
		last === sepPrefixOf(coreFeatures)
			? [last]
			: [];
	const clusterWords =
		separated.length > 0 ? verbWords.slice(0, -1) : verbWords;
	// Dutch stores multi-word verbal complexes in auxiliary-first (red) order
	// (nl/ADR-0007), so the lexical verb carrying any separable prefix is last.
	const redCluster = !imperative && clusterWords.length > 1;
	const auxWords = redCluster ? clusterWords.slice(0, -1) : [];
	const headText = (
		redCluster ? [clusterWords.at(-1) ?? ""] : clusterWords
	).join(" ");
	const headPart: ValencyLinePart = {
		part: "Head",
		text: headText,
		prefix: separablePrefix(coreFeatures, headText),
	};
	return {
		headPart,
		parts: [...fixedPart(auxWords), headPart],
		separated,
	};
}

function formatReflexiveSurface({
	expletiveLead,
	fixedWords,
	cluster,
	governor,
	imperative,
}: {
	readonly expletiveLead: readonly string[];
	readonly fixedWords: readonly string[];
	readonly cluster: DutchVerbCluster;
	readonly governor: string | null;
	readonly imperative: boolean;
}): readonly ValencyLinePart[] {
	const zichPart: ValencyLinePart = {
		part: "Reflexive",
		text: "zich",
		case: null,
	};
	const governed = governor !== null && fixedWords.includes(governor);
	const lead =
		expletiveLead.length > 0
			? expletiveLead
			: !governed && fixedWords[0]?.toLocaleLowerCase("nl") === "het"
				? fixedWords.slice(0, 1)
				: [];
	const phraseWords =
		expletiveLead.length > 0 ? fixedWords : fixedWords.slice(lead.length);
	const phrase = fixedPhrase(phraseWords, [
		...(governed && governor !== null
			? [{ after: governor, part: zichPart }]
			: []),
	]);
	const reflexiveLead: ValencyLinePart[] = [
		...fixedPart(lead),
		...(governed ? [] : [zichPart]),
		...phrase,
	];
	return imperative
		? [cluster.headPart, ...reflexiveLead, ...fixedPart(cluster.separated)]
		: [...reflexiveLead, ...cluster.parts];
}

function requiredReflexiveOf(
	reading: SurfaceReadingContext | null | undefined,
): ReflexiveSlot | null {
	if (!reading) return null;
	if (reading.reflexive?.status === "Required") return reading.reflexive;
	if (reading.reflexive === undefined || reading.reflexive === null) {
		if (reading.emojiDescription?.startsWith(reflexiveMarker)) {
			return {
				status: "Required",
				governedCase: null,
				preposition: null,
			};
		}
	}
	return null;
}

function sepPrefixOf(coreFeatures: unknown): string | null {
	return typeof coreFeatures === "object" &&
		coreFeatures !== null &&
		"hasSepPrefix" in coreFeatures &&
		typeof coreFeatures.hasSepPrefix === "string"
		? coreFeatures.hasSepPrefix
		: null;
}
