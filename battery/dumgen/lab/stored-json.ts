/**
 * Stored JSON, checked by a schema where it is read (#1102): frozen sets,
 * run records, manifests, ledgers and caches. The schema's verdict decides,
 * and the value comes back as stored. zod rebuilds an object in its shape's
 * key order, and a stored value's key order reaches the requests a run
 * sends, which `evaluation/request-diff.ts` compares as written. So a schema
 * here checks and never changes a value: no transform, default or coercion.
 *
 * A file a schema rejects is a stored-data bug to report, not a reason to
 * loosen the schema.
 */
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { parseUnit } from "dumling";
import type * as Dumling from "dumling/types";
import { z } from "zod";
import { isRegisteredRoute } from "../src/languages.js";
import type { LunaRequest, LunaResponse } from "../src/luna.js";
import type { Answer } from "../src/segment/ask.js";
import type { JevResponse } from "../src/segment/jev.js";
import type {
	Route,
	Segment,
	SegmentedSentence,
	Unit,
} from "../src/segment/segmented-sentence.js";

const conforms = <T>(schema: z.ZodType<T>, value: unknown): value is T =>
	schema.safeParse(value).success;

/** The issues a rejected value shows first. */
const shownIssues = 5;

/** A union's issues as its closest branch's: the one with the fewest. */
function closestIssues(
	issues: readonly z.core.$ZodIssue[],
): z.core.$ZodIssue[] {
	return issues.flatMap((issue) => {
		if (issue.code !== "invalid_union" || issue.errors.length === 0)
			return [issue];
		const [closest = []] = [...issue.errors].sort(
			(left, right) => left.length - right.length,
		);
		return closestIssues(
			closest.map((inner) => ({
				...inner,
				path: [...issue.path, ...inner.path],
			})),
		);
	});
}

/** `value` as `schema` checks it, unchanged; one it rejects throws, naming `what`. */
export function storedAs<T>(
	schema: z.ZodType<T>,
	value: unknown,
	what: string,
): T {
	if (conforms(schema, value)) return value;
	const parsed = schema.safeParse(value);
	const issues = parsed.success ? [] : closestIssues(parsed.error.issues);
	const shown = issues
		.slice(0, shownIssues)
		.map(
			(issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`,
		);
	if (issues.length > shownIssues) shown.push(`${issues.length} issues`);
	throw Error(`${what} is not of its expected shape: ${shown.join("; ")}`);
}

/** JSON `text`, checked by `schema`. */
export const parseStoredJson = <T>(
	schema: z.ZodType<T>,
	text: string,
	what: string,
): T => storedAs(schema, JSON.parse(text), what);

/** The JSON file at `path`, checked by `schema`. */
export const readStoredJson = async <T>(
	schema: z.ZodType<T>,
	path: string,
): Promise<T> => parseStoredJson(schema, await readFile(path, "utf8"), path);

/** {@link readStoredJson}, synchronously. */
export const readStoredJsonSync = <T>(schema: z.ZodType<T>, path: string): T =>
	parseStoredJson(schema, readFileSync(path, "utf8"), path);

/** A Reading in `language` that Dumling accepts. */
export function readingSchemaFor<L extends Dumling.Language>(
	language: L,
): z.ZodType<Dumling.Reading<L>> {
	return z.custom<Dumling.Reading<L>>((value) => {
		const parsed = parseUnit(value);
		return (
			parsed.success &&
			parsed.chain.unitKind === "Reading" &&
			parsed.chain.language === language
		);
	}, `Expected a ${language} Dumling Reading`);
}

/** An Attestation in `language` that Dumling accepts. */
export function attestationSchemaFor<L extends Dumling.Language>(
	language: L,
): z.ZodType<Dumling.Attestation<L>> {
	return z.custom<Dumling.Attestation<L>>((value) => {
		const parsed = parseUnit(value);
		return (
			parsed.success &&
			parsed.chain.unitKind === "Attestation" &&
			parsed.chain.language === language
		);
	}, `Expected a ${language} Dumling Attestation`);
}

const isAttestationOf = <L extends Dumling.Language>(
	attestation: Dumling.Attestation,
	language: L,
): attestation is Dumling.Attestation<L> =>
	attestation.surface.lemma.language === language;

/**
 * A corpus Attestation narrowed to `language`; one whose Lemma is in
 * another language throws.
 */
export function attestationFor<L extends Dumling.Language>(
	attestation: Dumling.Attestation,
	language: L,
): Dumling.Attestation<L> {
	if (!isAttestationOf(attestation, language))
		throw Error(
			`Expected a ${language} Attestation, not ${attestation.surface.lemma.language}`,
		);
	return attestation;
}

const isReadingOf = <L extends Dumling.Language>(
	reading: Dumling.Reading,
	language: L,
): reading is Dumling.Reading<L> => reading.lemma.language === language;

/**
 * A corpus Reading narrowed to `language`; one whose Lemma is in another
 * language throws.
 */
export function readingFor<L extends Dumling.Language>(
	reading: Dumling.Reading,
	language: L,
): Dumling.Reading<L> {
	if (!isReadingOf(reading, language))
		throw Error(
			`Expected a ${language} Reading, not ${reading.lemma.language}`,
		);
	return reading;
}

/** A German Reading Dumling accepts. */
export const germanReadingSchema = readingSchemaFor("de");

/** A German Attestation Dumling accepts. */
export const germanAttestationSchema = attestationSchemaFor("de");

/**
 * A corpus Attestation as the German one its record's language makes it;
 * one whose Lemma is in another language throws.
 */
export function germanAttestation(
	attestation: Dumling.Attestation,
): Dumling.Attestation<"de"> {
	return attestationFor(attestation, "de");
}

/**
 * A corpus Reading as the German one its record's language makes it; one
 * whose Lemma is in another language throws.
 */
export function germanReading(reading: Dumling.Reading): Dumling.Reading<"de"> {
	return readingFor(reading, "de");
}

/** A registered route a click routes to. */
const routeSchema = z.custom<Route>(
	isRegisteredRoute,
	"Expected a registered route",
);

const segmentSchema = z.object({
	kind: z.enum(["ResolvableText", "OpaqueText", "Whitespace", "Punctuation"]),
	text: z.string(),
	surface: z.string().optional(),
}) satisfies z.ZodType<Segment>;

/** A biggest unit, as `segment.inUnits` hands it on. */
export const unitSchema = z.object({
	segments: z.array(z.number()),
	route: z.union([routeSchema, z.literal("Unresolved")]),
	variants: z.array(routeSchema).optional(),
	identity: z
		.object({
			kind: z.enum(["DET", "PRON"]),
			canonicalForm: z.string(),
			pronType: z.string().nullable(),
			poss: z.literal("Yes").optional(),
		})
		.optional(),
}) satisfies z.ZodType<Unit>;

/** A Segmented Sentence, as intake leaves it. */
export const segmentedSentenceSchema = z.object({
	text: z.string(),
	segments: z.array(segmentSchema),
	units: z.array(unitSchema),
	failed: z.literal(true).optional(),
}) satisfies z.ZodType<SegmentedSentence>;

/** A jev answer, as a cache keeps it. */
export const jevResponseSchema = z.object({
	model: z.string(),
	answers: z.record(z.string(), z.unknown()),
	usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }),
}) satisfies z.ZodType<JevResponse>;

/** A Luna answer, as a cache keeps it. */
export const lunaResponseSchema = z.object({
	output: z.unknown(),
	metadata: z.unknown().optional(),
}) satisfies z.ZodType<LunaResponse>;

const lunaFields = {
	systemPrompt: z.string(),
	input: z.unknown(),
	cachePrompt: z.boolean().optional(),
	configuration: z.object({
		model: z.string(),
		settings: z.record(z.string(), z.unknown()),
	}),
};

/** A Luna request, as a batch journal keeps it. */
export const lunaRequestSchema = z.union([
	z.object({
		...lunaFields,
		outputFormat: z.literal("text"),
		outputSchema: z.never().optional(),
	}),
	z.object({
		...lunaFields,
		outputFormat: z.literal("json").optional(),
		outputSchema: z.record(z.string(), z.unknown()),
		strict: z.boolean().optional(),
	}),
]) satisfies z.ZodType<LunaRequest>;

const probabilitiesSchema = z.record(z.string(), z.number());

/** A jev answer to one question, as Dumgen checked and a cache keeps it. */
export const answerSchema = z.discriminatedUnion("type", [
	z.object({ type: z.literal("noul"), noul: z.number() }),
	z.object({
		type: z.literal("choice"),
		choice: z.string(),
		confidence: z.number(),
		probabilities: probabilitiesSchema,
	}),
	z.object({
		type: z.literal("score"),
		score: z.number(),
		confidence: z.number(),
		probabilities: probabilitiesSchema,
	}),
]) satisfies z.ZodType<Answer>;
