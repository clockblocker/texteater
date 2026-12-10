import { LinkButton, type LinkTone, Quote } from "lego";
import type { ReactNode } from "react";

import { sharedLanguageAdapter } from "../../../../../../shared/languages/registry";
import type { ReflexiveSlot } from "../../../../../../shared/reflexive-slot";
import { dirOf } from "../../../../../../shared/text-direction";
import { type CitationPresenter, citationText } from "../../citation";
import { GENDER_TONES } from "./feature-values";
import { linkMembers, type SourceSegment } from "./link-members";
import { phraseOpenersFor } from "./phrase-openers";
import { excerptSourceSentence } from "./source-excerpt";

type StoredOrigin =
	| { readonly kind: "Scroll" }
	| {
			readonly kind: "Definition" | "Breakdown";
			readonly emojiDescription: string;
			readonly canonicalForm: string;
			readonly reflexive: ReflexiveSlot | null;
	  };

/** Where a quote comes from, a Reading's Definition or Breakdown named by its Citation. */
type SourceOrigin =
	| { readonly kind: "Scroll" }
	| {
			readonly kind: "Definition" | "Breakdown";
			readonly emojiDescription: string;
			readonly citation: string;
	  };

/** A stored origin with its owning Reading cited (ADR 0052). */
export function citedOrigin(
	origin: StoredOrigin,
	cite: CitationPresenter,
): SourceOrigin {
	if (origin.kind === "Scroll") return origin;
	return {
		kind: origin.kind,
		emojiDescription: origin.emojiDescription,
		citation: citationText(
			cite({ ...origin, lemma: { canonicalForm: origin.canonicalForm } }),
		),
	};
}

/**
 * One quoted Source Context. A Scroll occurrence is the sentence, or for a
 * long one the excerpt around the occurrence (`excerptSourceSentence`), with
 * its members lit. A Definition occurrence is prefixed with the defined Reading
 * as "{emoji} {headword}:" so the reader knows whose definition is quoted; a
 * Breakdown occurrence prefixes the owning phraseme's emoji directly before
 * its wording so the phrase is never printed twice.
 */
export function SourceQuote({
	segments,
	memberSegmentIndices,
	language,
	origin,
	follow,
}: {
	readonly segments: readonly SourceSegment[];
	readonly memberSegmentIndices: readonly number[];
	/** The sentence's language, whose phrase openers an excerpt keeps whole. */
	readonly language: string;
	readonly origin: SourceOrigin;
	readonly follow: () => void;
}): ReactNode {
	const destination =
		origin.kind === "Definition"
			? `the definition of ${origin.citation}`
			: origin.kind === "Breakdown"
				? origin.citation
				: "the source Text";
	const excerpt = excerptSourceSentence(
		segments,
		memberSegmentIndices,
		phraseOpenersFor(language),
		sharedLanguageAdapter(language)?.wordSeparation ?? "whitespace",
	);
	const members = linkMembers(
		excerpt.segments,
		excerpt.memberSegmentIndices,
		follow,
		destination,
	);
	const memberGenders = new Set(
		memberSegmentIndices.map((index) => segments[index]?.gender),
	);
	const gender =
		memberGenders.size === 1
			? memberGenders.values().next().value
			: undefined;
	const tone: LinkTone = gender ? GENDER_TONES[gender] : "default";
	const quote = {
		tone,
		lang: language,
		dir: dirOf(language),
		onFollow: follow,
		followLabel: `Open in ${destination}`,
	};
	if (origin.kind === "Breakdown") {
		return (
			<Quote data-origin="Breakdown" {...quote}>
				<span
					aria-hidden="true"
					className="pointer-events-none me-[0.35em] text-ink"
				>
					{origin.emojiDescription}
				</span>
				{members}
			</Quote>
		);
	}
	if (origin.kind !== "Definition")
		return <Quote {...quote}>{members}</Quote>;
	return (
		<Quote data-origin="Definition" {...quote}>
			<LinkButton
				className="me-[0.35em]"
				aria-label={`${origin.citation}, open its definition`}
				onClick={(event) => {
					if (event.detail > 0) event.currentTarget.blur();
					follow();
				}}
			>
				<span
					aria-hidden="true"
					className="pointer-events-none me-[0.35em] text-ink"
				>
					{origin.emojiDescription}
				</span>
				<bdi>{origin.citation}</bdi>:
			</LinkButton>
			{members}
		</Quote>
	);
}
