/**
 * Dutch Paradigm job planner and Licence resolution (ADR 0048, nl/ADR-0004):
 * handles `plural` for Dutch NOUNs and `preterite`/`preteritePlur`/
 * `pastParticiple` for Dutch VERBs, reusing the shared `judgeLicencesWith`
 * engine when stored variants differ from Luna's written forms.
 */
import { readingIdentityKey } from "dumling";
import { paradigmDimensions, variantIdOf } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { InvalidModelOutput } from "../../errors.js";
import {
	type AspectContext,
	type AspectError,
	checkedOnStored,
} from "../context.js";
import {
	judgeLicencesWith,
	type LicenceOffer,
	type OfferedForm,
} from "../licence-judge.js";
import type { KnowledgeFailure, KnowledgeOrigin } from "../types.js";
import {
	type DutchVerbDimension,
	produceDutchPlural,
	produceDutchVerbForms,
} from "./structure.js";
import { dutchLicenceConfig } from "./structure-prompts.js";

type ParadigmOutput = {
	readonly paradigmChanges: readonly Dumrel.ParadigmChange[];
	readonly failures?: readonly KnowledgeFailure[];
};

export type DutchParadigmJob = {
	readonly aspect: Dumrel.DimensionId;
	readonly alongside?: readonly Dumrel.DimensionId[];
	readonly run: Effect.Effect<ParadigmOutput, AspectError>;
};

const failureOf = (
	dimension: Dumrel.DimensionId,
	error: AspectError,
): KnowledgeFailure => ({
	aspect: dimension,
	code: error._tag === "KnowledgeUnresolved" ? "Unresolved" : error._tag,
	message: error.message,
});

function isDutchVerbDimension(
	dimension: Dumrel.DimensionId,
): dimension is DutchVerbDimension {
	return (
		dimension === "preterite" ||
		dimension === "preteritePlur" ||
		dimension === "pastParticiple"
	);
}

function written(
	context: AspectContext<"nl">,
	dimensions: readonly Dumrel.DimensionId[],
): Effect.Effect<Required<ParadigmOutput>, AspectError> {
	const verbal = dimensions.filter(isDutchVerbDimension);
	const writes: Effect.Effect<ParadigmOutput, AspectError>[] = [
		...(dimensions.includes("plural")
			? [
					Effect.map(
						produceDutchPlural(context),
						(paradigmChanges) => ({
							paradigmChanges,
						}),
					),
				]
			: []),
		...(verbal.length > 0 ? [produceDutchVerbForms(context, verbal)] : []),
	];
	return Effect.map(
		Effect.all(writes, { concurrency: "unbounded" }),
		(outputs) => ({
			paradigmChanges: outputs.flatMap(
				(output) => output.paradigmChanges,
			),
			failures: outputs.flatMap((output) => output.failures ?? []),
		}),
	);
}

const contributed = (
	changes: readonly Dumrel.ParadigmChange[],
	dimension: Dumrel.DimensionId,
) =>
	changes.flatMap((change) =>
		change.dimension === dimension && change.kind === "Contribute"
			? [change.value]
			: [],
	);

const licenceOf = (
	context: AspectContext<"nl">,
	dimension: Dumrel.DimensionId,
	taken: readonly OfferedForm[],
): Dumrel.ParadigmChange[] | InvalidModelOutput =>
	checkedOnStored(
		context,
		dimension,
		[
			...taken.flatMap(({ value, stored }): Dumrel.ParadigmChange[] =>
				stored
					? []
					: [
							{
								kind: "Contribute",
								dimension,
								value,
								provenance: "Produced",
							},
						],
			),
			{
				kind: "License",
				dimension,
				reading: structuredClone(context.reading),
				variants: taken.map(({ id }) => id),
			},
		],
		"licence",
	);

function offerOf(
	context: AspectContext<"nl">,
	dimension: Dumrel.DimensionId,
	values: readonly string[],
): { readonly matched: boolean; readonly forms: OfferedForm[] } {
	const stored = context.paradigm.paradigm.dimensions[dimension]?.variants;
	const forms: OfferedForm[] = (stored ?? []).map(({ id, value }) => ({
		value,
		id,
		stored: true,
	}));
	const storedIds = new Set(forms.map(({ id }) => id));
	const writtenIds = new Set<string>();
	for (const value of values) {
		const id = variantIdOf(context.lemma, dimension, value);
		if (!storedIds.has(id) && !writtenIds.has(id))
			forms.push({ value, id, stored: false });
		writtenIds.add(id);
	}
	const matched =
		writtenIds.size === storedIds.size &&
		[...storedIds].every((id) => writtenIds.has(id));
	return { matched, forms };
}

const writtenThenJudged = (
	context: AspectContext<"nl">,
	judged: readonly Dumrel.DimensionId[],
	fresh: readonly Dumrel.DimensionId[],
	policy: readonly Dumrel.DimensionId[],
): Effect.Effect<ParadigmOutput, AspectError> =>
	Effect.gen(function* () {
		const writing = policy.filter(
			(dimension) =>
				judged.includes(dimension) || fresh.includes(dimension),
		);
		const output = yield* written(context, writing).pipe(
			Effect.catch((error: AspectError) =>
				Effect.succeed({
					paradigmChanges: [],
					failures: writing.map((dimension) =>
						failureOf(dimension, error),
					),
				}),
			),
		);
		const failures = [...output.failures];
		const failed = new Set(failures.map(({ aspect }) => aspect));
		const changes = output.paradigmChanges.filter(({ dimension }) =>
			fresh.includes(dimension),
		);
		const land = (
			dimension: Dumrel.DimensionId,
			taken: readonly OfferedForm[],
			data: Readonly<Record<string, unknown>>,
		) => {
			const licence = licenceOf(context, dimension, taken);
			if (licence instanceof InvalidModelOutput)
				failures.push(failureOf(dimension, licence));
			else changes.push(...licence);
			context.log.event({
				name: "ParadigmLicence",
				data: {
					dimension,
					...data,
					variants: taken.map(({ id }) => id),
					added: taken
						.filter(({ stored }) => !stored)
						.map(({ value }) => value),
				},
			});
		};
		const offers: (LicenceOffer & { readonly written: string[] })[] = [];
		for (const dimension of judged) {
			if (failed.has(dimension)) continue;
			const values = contributed(output.paradigmChanges, dimension);
			const { matched, forms } = offerOf(context, dimension, values);
			if (matched)
				land(
					dimension,
					forms.filter(({ stored }) => stored),
					{ outcome: "Matched", written: values },
				);
			else offers.push({ dimension, forms, written: values });
		}
		if (offers.length > 0) {
			const judgment = yield* judgeLicencesWith(
				dutchLicenceConfig,
				context,
				offers,
			).pipe(
				Effect.catch((error: AspectError) =>
					Effect.succeed({
						verdicts: [],
						refused: new Map(
							offers.map(({ dimension }) => [dimension, error]),
						),
					}),
				),
			);
			for (const [dimension, error] of judgment.refused)
				failures.push(failureOf(dimension, error));
			for (const {
				dimension,
				taken,
				probabilities,
			} of judgment.verdicts) {
				const offer = offers.find(
					(entry) => entry.dimension === dimension,
				);
				land(dimension, taken, {
					outcome: "Judged",
					written: offer?.written ?? [],
					forms: offer?.forms.map(({ value }) => value) ?? [],
					probabilities,
				});
			}
		}
		const order = (dimension: string) =>
			policy.indexOf(dimension as Dumrel.DimensionId);
		return {
			paradigmChanges: policy.flatMap((dimension) =>
				changes.filter((change) => change.dimension === dimension),
			),
			failures: failures.sort(
				(left, right) => order(left.aspect) - order(right.aspect),
			),
		};
	});

export function dutchParadigmJobsOf(
	context: AspectContext<"nl">,
	requested: readonly Dumrel.DimensionId[],
	origin: KnowledgeOrigin,
	skipped: string[],
): DutchParadigmJob[] {
	const policy = paradigmDimensions(context.lemma);
	for (const dimension of requested)
		if (!policy.includes(dimension)) skipped.push(`paradigm.${dimension}`);
	const stored = context.paradigm.paradigm.dimensions;
	const key = readingIdentityKey(context.reading);
	const judged: Dumrel.DimensionId[] = [];
	const fresh: Dumrel.DimensionId[] = [];
	for (const dimension of policy) {
		if (!requested.includes(dimension)) continue;
		const held = stored[dimension];
		if (held === undefined) fresh.push(dimension);
		else if (origin === "New" && !Object.hasOwn(held.licences, key))
			judged.push(dimension);
		else skipped.push(`paradigm.${dimension}`);
	}
	const jobOf = (
		[first, ...alongside]: readonly [
			Dumrel.DimensionId,
			...Dumrel.DimensionId[],
		],
		run: Effect.Effect<ParadigmOutput, AspectError>,
	): DutchParadigmJob => ({
		aspect: first,
		...(alongside.length === 0 ? {} : { alongside }),
		run,
	});
	const [firstJudged, ...restJudged] = judged;
	if (firstJudged !== undefined)
		return [
			jobOf(
				[firstJudged, ...restJudged, ...fresh],
				writtenThenJudged(context, judged, fresh, policy),
			),
		];
	const parts = [
		fresh.filter((dimension) => dimension === "plural"),
		fresh.filter((dimension) => dimension !== "plural"),
	];
	return parts.flatMap((part) => {
		const [first, ...alongside] = part;
		return first === undefined
			? []
			: [jobOf([first, ...alongside], written(context, part))];
	});
}
