/**
 * Turns a German partition and its routed keys into `Unit` values.
 * Generic partition and argmax helpers live in `../partition.js`.
 */

import {
	routeForKey,
	type UnitRouteKey,
} from "../../../../src/segment/de/routes.js";
import type { Sentence } from "../../../../src/segment/de/sentence.js";
import type { Partition } from "../../../../src/segment/partition.js";
import type { Unit } from "../../../../src/segment/segmented-sentence.js";

/** Each group's Segments with its route. */
export function unitsOf(
	sentence: Sentence,
	partition: Partition,
	routeFor: (group: readonly number[], index: number) => UnitRouteKey,
): Unit[] {
	return partition.map((group, index) => ({
		segments: group.map((id) => {
			const piece = sentence.pieces[id - 1];
			if (!piece) throw Error(`No piece p${id}`);
			return piece.segment;
		}),
		route: routeForKey(routeFor(group, index)),
	}));
}
