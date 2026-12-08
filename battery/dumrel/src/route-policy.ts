import type * as Dumling from "dumling/types";

/**
 * One language's route policy table, keyed by its Families and Kinds, so a key
 * that names no Dumling route fails to type-check.
 */
export type RoutePolicy<L extends Dumling.Language, V> = {
	readonly [F in Dumling.Family<L>]?: {
		readonly [K in Dumling.Kind<L, F>]?: V;
	};
};

type RouteLookup<V> = Readonly<
	Record<string, Readonly<Record<string, V | undefined>> | undefined>
>;

/**
 * Looks up a value by `family` and `kind` in one language's route policy
 * table, guarding every level with `Object.hasOwn`.
 */
export function lookupLanguageRoute<V>(
	policy: RouteLookup<V> | undefined,
	route: Dumling.LemmaRoute,
): V | undefined {
	const kinds =
		policy && Object.hasOwn(policy, route.family)
			? policy[route.family]
			: undefined;
	return kinds && Object.hasOwn(kinds, route.kind)
		? kinds[route.kind]
		: undefined;
}
