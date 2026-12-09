import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

/** A loader that loads each key once and answers repeats from its cache. */
export function memoized<Key, Value>(
	load: (key: Key) => Promise<Value>,
): (key: Key) => Promise<Value> {
	const cache = new Map<Key, Promise<Value>>();
	return (key: Key) => {
		const known = cache.get(key);
		if (known !== undefined) return known;
		const value = load(key);
		cache.set(key, value);
		return value;
	};
}

const defaultCollator = new Intl.Collator();
const collatorsByLocale = new Map<string, Intl.Collator>();

/** Cached Intl.Collator matching `localeCompare(a, b, locale)` semantics. */
export function collatorFor(locale?: string): Intl.Collator {
	if (!locale) return defaultCollator;
	let collator = collatorsByLocale.get(locale);
	if (!collator) {
		collator = new Intl.Collator(locale);
		collatorsByLocale.set(locale, collator);
	}
	return collator;
}

export type LoadedReadingOwner = {
	readonly reading: Doc<"readings"> | null;
	readonly lemma: Doc<"lemmas"> | null;
	readonly knowledge: Doc<"accumulatedKnowledge"> | null;
};

export type ReadingOwnerLoader = ReturnType<typeof createReadingOwnerLoader>;

/**
 * Request-scoped owner loader shared across Shadow references, Formations,
 * and Participial Adjectives. Deduplicates Readings, Accumulated Knowledge,
 * and Lemmas across callers in two parallel waves.
 */
export function createReadingOwnerLoader(ctx: QueryCtx) {
	const readingByKey = memoized((ownerReadingKey: string) =>
		ctx.db
			.query("readings")
			.withIndex("by_reading_key", (q) =>
				q.eq("readingKey", ownerReadingKey),
			)
			.unique(),
	);
	const knowledgeCache = new Map<
		string,
		Promise<Doc<"accumulatedKnowledge"> | null>
	>();
	const knowledgeByKey = (ownerReadingKey: string) => {
		const known = knowledgeCache.get(ownerReadingKey);
		if (known !== undefined) return known;
		const value = ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", ownerReadingKey),
			)
			.unique();
		knowledgeCache.set(ownerReadingKey, value);
		return value;
	};
	const lemmaById = memoized((lemmaId: Id<"lemmas">) => ctx.db.get(lemmaId));

	return {
		seedKnowledge(
			ownerReadingKey: string,
			row: Doc<"accumulatedKnowledge"> | null,
		) {
			if (!knowledgeCache.has(ownerReadingKey)) {
				knowledgeCache.set(ownerReadingKey, Promise.resolve(row));
			}
		},
		async loadMany(
			ownerReadingKeys: readonly string[],
			options?: { readonly includeKnowledge?: boolean },
		): Promise<Map<string, LoadedReadingOwner>> {
			const uniqueKeys = [...new Set(ownerReadingKeys)];
			if (uniqueKeys.length === 0) return new Map();
			const includeKnowledge = options?.includeKnowledge !== false;
			const [readings, knowledges] = await Promise.all([
				Promise.all(uniqueKeys.map((key) => readingByKey(key))),
				includeKnowledge
					? Promise.all(uniqueKeys.map((key) => knowledgeByKey(key)))
					: Promise.resolve(uniqueKeys.map(() => null)),
			]);
			const uniqueLemmaIds = [
				...new Set(
					readings.flatMap((reading) =>
						reading ? [reading.lemmaId] : [],
					),
				),
			];
			const lemmasById = new Map(
				await Promise.all(
					uniqueLemmaIds.map(
						async (lemmaId) =>
							[lemmaId, await lemmaById(lemmaId)] as const,
					),
				),
			);
			return new Map(
				uniqueKeys.map((key, index) => {
					const reading = readings[index] ?? null;
					const lemma = reading
						? (lemmasById.get(reading.lemmaId) ?? null)
						: null;
					return [
						key,
						{
							reading,
							lemma,
							knowledge: knowledges[index] ?? null,
						},
					];
				}),
			);
		},
	};
}

/** Parses a JSON phased pagination cursor, throwing `errorMessage` if invalid. */
export function parsePhasedCursor<Phase extends string>(
	value: string | undefined,
	options: {
		readonly phaseField: string;
		readonly phases: readonly Phase[];
		readonly defaultPhase: Phase;
		readonly requiredKind?: string;
		readonly errorMessage: string;
	},
): { readonly phase: Phase; readonly cursor: string | null } {
	if (!value) return { phase: options.defaultPhase, cursor: null };
	try {
		const parsed = JSON.parse(value) as Record<string, unknown>;
		const rawPhase = parsed[options.phaseField];
		const matchesKind =
			options.requiredKind === undefined ||
			parsed.kind === options.requiredKind;
		if (
			matchesKind &&
			typeof rawPhase === "string" &&
			(options.phases as readonly string[]).includes(rawPhase) &&
			(parsed.cursor === null || typeof parsed.cursor === "string")
		) {
			return { phase: rawPhase as Phase, cursor: parsed.cursor };
		}
	} catch {
		// Fall through to the stable invalid-cursor error.
	}
	throw new Error(options.errorMessage);
}

/** Serializes a phased pagination cursor preserving exact wire JSON keys. */
export function encodePhasedCursor(fields: Record<string, unknown>): string {
	return JSON.stringify(fields);
}
