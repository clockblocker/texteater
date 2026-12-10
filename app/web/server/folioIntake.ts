import type { Jev, SegmentProposer } from "dumgen";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import type { SupportedTargetLanguage } from "../shared/supported-target-language";
import { inspectionStep, recordFailedStep } from "./inspectionCapture";
import {
	type AnalyzedSentence,
	analyzeParagraphs,
	type IntakeDumgen,
} from "./intakeAnalysis";
import { logged } from "./logging";

const OWNER = "app/web · folioIntake";

/**
 * A book's Folio through intake, once the Learner asks for it (#1216).
 * Each window of the Folio's unprocessed Sentences goes through the
 * paste's own analysis (`analyzeParagraphs`: `language.detect` beside
 * `segment.inUnits`, joined Sentence by Sentence), grouped back into their
 * paragraphs, and comes back by Sentence ID, so storing it fills in the
 * Sentences the reader already shows as plain text.
 */

/** A stored, unprocessed Sentence of a window. */
type WindowSentence = {
	readonly sentenceId: string;
	readonly paragraph: number;
	readonly stitchedText: string;
};

/** A window's Sentence as intake analyzed it, by its stored ID. */
export type ProcessedSentence<Id extends string = string> = AnalyzedSentence & {
	readonly sentenceId: Id;
};

/** The window's Sentences in their paragraphs. */
function paragraphsOf(sentences: readonly WindowSentence[]) {
	const paragraphs: { sentences: string[] }[] = [];
	let previous: WindowSentence | undefined;
	for (const sentence of sentences) {
		const last = paragraphs.at(-1);
		if (last && sentence.paragraph === previous?.paragraph)
			last.sentences.push(sentence.stitchedText);
		else paragraphs.push({ sentences: [sentence.stitchedText] });
		previous = sentence;
	}
	return paragraphs;
}

/**
 * Analyzes one window. A failed detection leaves the window in the
 * Scroll's language, and a Sentence `segment.inUnits` could not cut comes
 * back marked, as for a paste, so only a bug or an interruption fails it.
 */
const analyzeWindow = Effect.fn("FolioIntake.analyzeWindow")(function* <
	Id extends string,
>(
	dumgen: IntakeDumgen,
	window: readonly (WindowSentence & { readonly sentenceId: Id })[],
	language: SupportedTargetLanguage,
) {
	const paragraphs = yield* analyzeParagraphs(
		dumgen,
		paragraphsOf(window),
		language,
	);
	const analyzed = paragraphs.flat();
	return window.map((sentence, index): ProcessedSentence<Id> => {
		const result = analyzed[index];
		if (result === undefined)
			throw new Error("Intake analyzed fewer Sentences than asked.");
		return { ...result, sentenceId: sentence.sentenceId };
	});
});

/** The next window a run processes, as storage hands it out. */
export type FolioWindow = {
	readonly language: SupportedTargetLanguage;
	readonly sentences: readonly WindowSentence[];
	/** True when no further unprocessed windows remain in this Folio. */
	readonly isLastWindow?: boolean;
};

/** The stored IDs of a window's Sentences. */
type SentenceIdOf<Window extends FolioWindow> =
	Window["sentences"][number]["sentenceId"];

/** What a run asks of storage; the Convex action passes its mutations. */
export type FolioProcessingPort<Window extends FolioWindow> = {
	/**
	 * The next window of the Folio's unprocessed Sentences, or null once
	 * none is left, which marks the Folio processed, or once the run no
	 * longer holds the Folio.
	 */
	readonly nextWindow: () => Promise<Window | null>;
	readonly storeWindow: (
		sentences: readonly ProcessedSentence<SentenceIdOf<Window>>[],
		language: SupportedTargetLanguage,
		options?: { readonly isLastWindow?: boolean },
	) => Promise<unknown>;
	/** Marks the Folio failed, so the Learner may ask for it again. */
	readonly failed: () => Promise<unknown>;
};

/** How a run ended: the Folio done, failed, or the action out of time. */
export type FolioRunEnd =
	| { readonly kind: "Done" }
	| { readonly kind: "Failed" }
	| { readonly kind: "Continue" };

/**
 * Processes one Folio window by window until none is left, or `hasTime`
 * says the action should hand over to a fresh one. A window that fails,
 * in jev or in storing, fails the Folio; what was stored before it stays,
 * and the next request starts with what is left. It needs
 * `Jev | SegmentProposer`, which the action provides once for all its windows.
 */
export const processFolio = Effect.fn("FolioIntake.processFolio")(
	function* <Window extends FolioWindow>(options: {
		readonly dumgen: IntakeDumgen;
		readonly port: FolioProcessingPort<Window>;
		readonly hasTime: () => boolean;
	}): Effect.fn.Return<FolioRunEnd, never, Jev | SegmentProposer> {
		const { port } = options;
		while (options.hasTime()) {
			const window = yield* Effect.promise(() => port.nextWindow()).pipe(
				Effect.withSpan("Load folio window", inspectionStep(OWNER)),
			);
			if (window === null) return { kind: "Done" as const };
			const analyzed = yield* logged(
				analyzeWindow<SentenceIdOf<Window>>(
					options.dumgen,
					window.sentences,
					window.language,
				),
			);
			yield* Effect.promise(() =>
				port.storeWindow(
					analyzed,
					window.language,
					window.isLastWindow === undefined
						? undefined
						: { isLastWindow: window.isLastWindow },
				),
			).pipe(
				Effect.withSpan(
					"Store folio window",
					inspectionStep(OWNER, {
						language: window.language,
						sentences: analyzed.length,
					}),
				),
			);
			if (window.isLastWindow === true) return { kind: "Done" as const };
		}
		return { kind: "Continue" as const };
	},
	(effect, options) =>
		effect.pipe(
			Effect.catchCause((cause) =>
				recordFailedStep(
					"Folio window failed",
					OWNER,
					undefined,
					Cause.squash(cause),
				).pipe(
					Effect.andThen(
						Effect.promise(() => options.port.failed()).pipe(
							Effect.withSpan(
								"Mark folio failed",
								inspectionStep(OWNER),
							),
						),
					),
					Effect.as<FolioRunEnd>({ kind: "Failed" }),
				),
			),
		),
);
