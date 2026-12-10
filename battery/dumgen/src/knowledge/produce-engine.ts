/**
 * Language-neutral orchestration of `knowledge.produce` (#883): validates
 * input and stored Paradigm, checks Dumrel's Knowledge Policy, builds
 * aspect and Paradigm jobs through a language's hooks, short-circuits
 * Closed Routes and authored Readings to `CatalogMiss`, publishes each
 * aspect's Knowledge changes serially via `onContribution`, and collects
 * outputs in job order (#1122).
 */
import { authoredReading, closedRoute } from "dumcorpus/inventories";
import { lemmaIdentityKey, readingIdentityKey, routeOf } from "dumling";
import type * as Dumling from "dumling/types";
import {
	dimensionIdValues,
	directSemanticRelationValues,
	parseLemmaParadigm,
	selectKnowledge,
	translationLanguageValues,
} from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import * as Semaphore from "effect/Semaphore";
import type { CallLog } from "../call.js";
import type { Jev } from "../jev-call.js";
import type { Luna } from "../luna-call.js";
import type { MarkTargetSegment } from "../resolve/reading-helpers.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import {
	type AspectContext,
	type AspectError,
	aspectContext,
	markedCitationSentence,
	type StoredParadigm,
	validateProduceTarget,
} from "./context.js";
import type {
	KnowledgeAspect,
	KnowledgeChange,
	KnowledgeFailure,
	KnowledgeOrigin,
	KnowledgeProduction,
	PendingRelation,
	ProduceKnowledgeInput,
} from "./types.js";

/** What one aspect brings back once it ran. */
export type AspectOutput<L extends SegmentLanguage = SegmentLanguage> = {
	readonly changes: readonly KnowledgeChange<L>[];
	readonly paradigmChanges?: readonly Dumrel.ParadigmChange[];
	readonly pendingRelations?: readonly PendingRelation<L>[];
	readonly failures?: readonly KnowledgeFailure[];
};

/** A Knowledge aspect, or a Variation Dimension of the Lemma Paradigm. */
type JobAspect = KnowledgeAspect | Dumrel.DimensionId;

/** One aspect (and optional leaf) that a job covers for failure and CatalogMiss reporting. */
type JobTarget = {
	readonly aspect: JobAspect;
	readonly leaf?: string;
};

/**
 * One aspect, one translation language or one Variation Dimension to
 * produce. A job that fills more from the same call names them `alongside`
 * (or `targets` when individual leaves differ), and fails for each of them.
 */
export type ProductionJob<L extends SegmentLanguage = SegmentLanguage> = {
	readonly aspect: JobAspect;
	readonly alongside?: readonly JobAspect[];
	readonly leaf?: string;
	readonly targets?: readonly JobTarget[];
	readonly run: Effect.Effect<AspectOutput<L>, AspectError>;
};

/** Language-owned aspect producers and sentence marker plugged into `produceKnowledgeWith`. */
export type KnowledgeProductionHooks<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly markTargetInSentence: (
		segments: readonly MarkTargetSegment[],
		target: readonly number[],
	) => string;
	readonly produceTranscription: (
		context: AspectContext<L>,
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly produceDefinition: (
		context: AspectContext<L>,
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly produceTranslation: (
		context: AspectContext<L>,
		language: Dumrel.TranslationLanguage,
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly produceTranslations?: (
		context: AspectContext<L>,
		languages: readonly Dumrel.TranslationLanguage[],
	) => Effect.Effect<AspectOutput<L>, AspectError>;
	readonly produceMeaning?: (
		context: AspectContext<L>,
		languages: readonly Dumrel.TranslationLanguage[],
		options: { readonly definitionFirst: boolean },
	) => Effect.Effect<AspectOutput<L>, AspectError>;
	readonly produceRelations: (
		context: AspectContext<L>,
		relations: readonly Dumrel.DirectSemanticRelation[],
	) => Effect.Effect<readonly PendingRelation<L>[], AspectError>;
	readonly produceValency: (
		context: AspectContext<L>,
		origin: KnowledgeOrigin,
	) => Effect.Effect<AspectOutput<L>, AspectError>;
	readonly produceSource: (
		context: AspectContext<L>,
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly produceLocutionType: (
		context: AspectContext<L>,
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly produceSayingType: (
		context: AspectContext<L>,
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly produceFormulaRole: (
		context: AspectContext<L>,
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly producePragmatics?: (
		context: AspectContext<L>,
		requested: {
			readonly register: boolean;
			readonly attitude: boolean;
			readonly variety: boolean;
		},
	) => Effect.Effect<readonly KnowledgeChange<L>[], AspectError>;
	readonly paradigmJobsOf: (
		context: AspectContext<L>,
		dimensions: readonly Dumrel.DimensionId[],
		origin: KnowledgeOrigin,
		skipped: string[],
	) => readonly ProductionJob<L>[];
};

const targetsOf = <L extends SegmentLanguage>(
	job: ProductionJob<L>,
): readonly JobTarget[] =>
	job.targets ??
	[job.aspect, ...(job.alongside ?? [])].map((aspect) => ({
		aspect,
		...(job.leaf === undefined ? {} : { leaf: job.leaf }),
	}));

const requestAspects = new Set<string>([
	"transcription",
	"definition",
	"translations",
	"semanticRelations",
	"valency",
	"source",
	"locutionType",
	"sayingType",
	"formulaRole",
	"register",
	"attitude",
	"variety",
]);

const changesOnly = <L extends SegmentLanguage>(
	run: Effect.Effect<readonly KnowledgeChange<L>[], AspectError>,
): Effect.Effect<AspectOutput<L>, AspectError> =>
	Effect.map(run, (changes) => ({ changes }));

type PragmaticAspect = "register" | "attitude" | "variety";

function isPragmaticAspect(aspect: string): aspect is PragmaticAspect {
	return (
		aspect === "register" || aspect === "attitude" || aspect === "variety"
	);
}

function buildPragmaticJob<L extends SegmentLanguage>(
	hooks: KnowledgeProductionHooks<L>,
	context: AspectContext<L>,
	requested: readonly PragmaticAspect[],
): ProductionJob<L> | undefined {
	const [primary, ...alongside] = requested;
	if (!primary || !hooks.producePragmatics) return undefined;
	return {
		aspect: primary,
		...(alongside.length > 0 ? { alongside } : {}),
		run: changesOnly(
			hooks.producePragmatics(context, {
				register: requested.includes("register"),
				attitude: requested.includes("attitude"),
				variety: requested.includes("variety"),
			}),
		),
	};
}

type MeaningSelection = {
	definitionSlot: number | null;
	translationsSlot: number | null;
	readonly languages: Dumrel.TranslationLanguage[];
};

function insertMeaningJobs<L extends SegmentLanguage>(
	hooks: KnowledgeProductionHooks<L>,
	context: AspectContext<L>,
	jobs: ProductionJob<L>[],
	selection: MeaningSelection,
): void {
	const { definitionSlot, translationsSlot, languages } = selection;
	if (
		definitionSlot !== null &&
		languages.length > 0 &&
		hooks.produceMeaning !== undefined
	) {
		const definitionFirst =
			translationsSlot === null || definitionSlot <= translationsSlot;
		const insertAt = Math.min(
			definitionSlot,
			translationsSlot ?? jobs.length,
		);
		const translationTargets: JobTarget[] = languages.map((leaf) => ({
			aspect: "translations",
			leaf,
		}));
		jobs.splice(insertAt, 0, {
			aspect: definitionFirst ? "definition" : "translations",
			targets: definitionFirst
				? [{ aspect: "definition" }, ...translationTargets]
				: [...translationTargets, { aspect: "definition" }],
			run: hooks.produceMeaning(context, languages, { definitionFirst }),
		});
		return;
	}
	const insertions: {
		readonly at: number;
		readonly job: ProductionJob<L>;
	}[] = [];
	if (definitionSlot !== null) {
		insertions.push({
			at: definitionSlot,
			job: {
				aspect: "definition",
				run: changesOnly(hooks.produceDefinition(context)),
			},
		});
	}
	if (
		languages.length > 1 &&
		translationsSlot !== null &&
		hooks.produceTranslations !== undefined
	) {
		insertions.push({
			at: translationsSlot,
			job: {
				aspect: "translations",
				targets: languages.map((leaf) => ({
					aspect: "translations",
					leaf,
				})),
				run: hooks.produceTranslations(context, languages),
			},
		});
	} else if (languages.length > 0 && translationsSlot !== null) {
		for (const language of languages) {
			insertions.push({
				at: translationsSlot,
				job: {
					aspect: "translations",
					leaf: language,
					run: changesOnly(
						hooks.produceTranslation(context, language),
					),
				},
			});
		}
	}
	insertions.sort((a, b) => a.at - b.at);
	let offset = 0;
	for (const { at, job } of insertions) {
		jobs.splice(at + offset, 0, job);
		offset++;
	}
}

function collectTranslations(
	selection: unknown,
	applicable: Dumrel.KnowledgeRequestMask,
	slot: number,
	meaning: MeaningSelection,
	skipped: string[],
): void {
	for (const language of Object.keys(selection ?? {})) {
		const known = translationLanguageValues.find(
			(value) => value === language,
		);
		if (
			known === undefined ||
			!(known in (applicable.translations ?? {}))
		) {
			skipped.push(`translations.${language}`);
			continue;
		}
		if (meaning.translationsSlot === null) meaning.translationsSlot = slot;
		meaning.languages.push(known);
	}
}

function collectSemanticRelations(
	selection: unknown,
	applicable: Dumrel.KnowledgeRequestMask,
	skipped: string[],
): Dumrel.DirectSemanticRelation[] {
	return Object.keys(selection ?? {}).flatMap((relation) => {
		const direct = directSemanticRelationValues.find(
			(value) => value === relation,
		);
		if (
			direct === undefined ||
			!(direct in (applicable.semanticRelations ?? {}))
		) {
			skipped.push(`semanticRelations.${relation}`);
			return [];
		}
		return [direct];
	});
}

/** The jobs a request asks for that the route applies, in the request's order. */
function jobsOf<L extends SegmentLanguage>(
	hooks: KnowledgeProductionHooks<L>,
	context: AspectContext<L>,
	request: Dumrel.KnowledgeRequestMask,
	applicable: Dumrel.KnowledgeRequestMask,
	origin: KnowledgeOrigin,
): { readonly jobs: ProductionJob<L>[]; readonly skipped: string[] } {
	const jobs: ProductionJob<L>[] = [];
	const skipped: string[] = [];
	const pragmaticRequested: PragmaticAspect[] = [];
	const meaning: MeaningSelection = {
		definitionSlot: null,
		translationsSlot: null,
		languages: [],
	};
	for (const [aspect, selection] of Object.entries(request)) {
		if (isPragmaticAspect(aspect)) {
			if (hooks.producePragmatics) pragmaticRequested.push(aspect);
			else skipped.push(aspect);
			continue;
		}
		if (!(aspect in applicable)) {
			skipped.push(aspect);
			continue;
		}
		switch (aspect) {
			case "transcription":
				jobs.push({
					aspect,
					run: changesOnly(hooks.produceTranscription(context)),
				});
				break;
			case "definition":
				if (meaning.definitionSlot === null)
					meaning.definitionSlot = jobs.length;
				break;
			case "translations":
				collectTranslations(
					selection,
					applicable,
					jobs.length,
					meaning,
					skipped,
				);
				break;
			case "semanticRelations": {
				const relations = collectSemanticRelations(
					selection,
					applicable,
					skipped,
				);
				if (relations.length > 0)
					jobs.push({
						aspect,
						run: Effect.map(
							hooks.produceRelations(context, relations),
							(pendingRelations) => ({
								changes: [],
								pendingRelations,
							}),
						),
					});
				break;
			}
			case "valency":
				jobs.push({
					aspect,
					run: hooks.produceValency(context, origin),
				});
				break;
			case "source":
				jobs.push({
					aspect,
					run: changesOnly(hooks.produceSource(context)),
				});
				break;
			case "locutionType":
				jobs.push({
					aspect,
					run: changesOnly(hooks.produceLocutionType(context)),
				});
				break;
			case "sayingType":
				jobs.push({
					aspect,
					run: changesOnly(hooks.produceSayingType(context)),
				});
				break;
			case "formulaRole":
				jobs.push({
					aspect,
					run: changesOnly(hooks.produceFormulaRole(context)),
				});
				break;
		}
	}
	insertMeaningJobs(hooks, context, jobs, meaning);
	const pragmaticJob = buildPragmaticJob(hooks, context, pragmaticRequested);
	if (pragmaticJob) jobs.push(pragmaticJob);
	return { jobs, skipped };
}

/** An aspect's error as its failure value. */
const failureOf = (
	target: JobTarget,
	error: AspectError,
): KnowledgeFailure => ({
	aspect: target.aspect,
	...(target.leaf !== undefined
		? { leaf: target.leaf }
		: error._tag === "KnowledgeUnresolved" && error.leaf !== undefined
			? { leaf: error.leaf }
			: {}),
	code: error._tag === "KnowledgeUnresolved" ? "Unresolved" : error._tag,
	message: error.message,
});

/** Why the input is bad, if it is: a Defect, raised before anything is asked. */
function badInput<E, L extends SegmentLanguage>(
	input: ProduceKnowledgeInput<E, L>,
): string | undefined {
	const occurrenceError = validateProduceTarget(input);
	if (occurrenceError !== undefined) return occurrenceError;
	if (input.origin !== "New" && input.origin !== "TopUp")
		return `origin is New or TopUp, not ${JSON.stringify(input.origin)}`;
	for (const aspect of Object.keys(input.request))
		if (!requestAspects.has(aspect))
			return `The request names no Knowledge aspect ${aspect}`;
	for (const dimension of input.paradigm?.dimensions ?? [])
		if (!(dimensionIdValues as readonly string[]).includes(dimension))
			return `The paradigm request names no Variation Dimension ${dimension}`;
	return undefined;
}

/**
 * The stored Paradigm the input brings, checked by Dumrel against the
 * Lemma and its Readings, the produced one added when the host left it
 * out; or why it is bad input.
 */
function storedParadigmOf<E, L extends SegmentLanguage>(
	input: ProduceKnowledgeInput<E, L>,
): StoredParadigm<L> | string {
	const { reading } = input;
	const siblings = input.paradigm?.readings ?? [];
	for (const sibling of siblings)
		if (lemmaIdentityKey(sibling.lemma) !== lemmaIdentityKey(reading.lemma))
			return "A paradigm Reading is of another Lemma than the Reading";
	const key = readingIdentityKey(reading);
	const readings: Dumling.Reading<L>[] = [
		reading,
		...siblings.filter((sibling) => readingIdentityKey(sibling) !== key),
	];
	const parsed = parseLemmaParadigm({
		lemma: reading.lemma,
		paradigm: input.paradigm?.stored ?? { dimensions: {} },
		readings,
	});
	if (!parsed.success)
		return `The stored Paradigm is no Paradigm of the Lemma and its Readings: ${parsed.error.message.slice(0, 200)}`;
	return { paradigm: parsed.value, readings };
}

export const produceKnowledgeWith = <
	E,
	L extends SegmentLanguage = SegmentLanguage,
>(
	hooks: KnowledgeProductionHooks<L>,
	input: ProduceKnowledgeInput<E, L>,
): Effect.Effect<KnowledgeProduction<L>, E, Jev | Luna | CallLog> =>
	Effect.gen(function* () {
		const problem = badInput(input);
		if (problem) return yield* Effect.die(Error(problem));
		const stored = storedParadigmOf(input);
		if (typeof stored === "string") return yield* Effect.die(Error(stored));
		const { reading, attestation, request } = input;
		const { language, family, kind } = reading.lemma;
		const selected = selectKnowledge({ route: routeOf(reading.lemma) });
		if (!selected.success)
			return yield* Effect.die(
				Error(`No ${language} Knowledge Policy for ${family} ${kind}`),
			);
		const markedSentence = input.sentence
			? hooks.markTargetInSentence(
					input.sentence.segments,
					input.sentence.target,
				)
			: markedCitationSentence(reading, input.contextHint);
		const context = yield* aspectContext(
			reading,
			attestation,
			markedSentence,
			stored,
		);
		const { jobs, skipped } = jobsOf(
			hooks,
			context,
			request,
			selected.value,
			input.origin,
		);
		jobs.push(
			...hooks.paradigmJobsOf(
				context,
				input.paradigm?.dimensions ?? [],
				input.origin,
				skipped,
			),
		);
		if (skipped.length > 0)
			context.log.event({ name: "SkippedAspects", data: { skipped } });
		// Authored Knowledge is tf-demo's to attach (ADR 0021).
		if (closedRoute(reading.lemma) || authoredReading(reading))
			return {
				changes: [],
				paradigmChanges: [],
				pendingRelations: [],
				failures: jobs.flatMap((job) =>
					targetsOf(job).map(({ aspect, leaf }) => ({
						aspect,
						...(leaf === undefined ? {} : { leaf }),
						code: "CatalogMiss",
						message: `The authored ${family} ${kind} ${reading.lemma.canonicalForm} has no reviewed ${aspect}`,
					})),
				),
			};
		const publication = Semaphore.makeUnsafe(1);
		const publish = (contribution: readonly KnowledgeChange<L>[]) =>
			input.onContribution === undefined || contribution.length === 0
				? Effect.void
				: publication.withPermits(1)(
						input.onContribution(contribution),
					);
		// Effect.forEach keeps the input order, so the result reads in job
		// order however the jobs finish (#1122).
		const outputs = yield* Effect.forEach(
			jobs,
			(job) =>
				job.run.pipe(
					Effect.catch((error: AspectError) =>
						Effect.succeed<AspectOutput<L>>({
							changes: [],
							failures: targetsOf(job).map((target) =>
								failureOf(target, error),
							),
						}),
					),
					Effect.tap((output) => publish(output.changes)),
				),
			{ concurrency: "unbounded" },
		);
		return {
			changes: outputs.flatMap((output) => output.changes),
			paradigmChanges: outputs.flatMap(
				(output) => output.paradigmChanges ?? [],
			),
			pendingRelations: outputs.flatMap(
				(output) => output.pendingRelations ?? [],
			),
			failures: outputs.flatMap((output) => output.failures ?? []),
		};
	});
