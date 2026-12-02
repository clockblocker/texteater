/**
 * Language-neutral partition and argmax helpers for unit segmentation:
 * turns links between numbered pieces into a sorted partition where every
 * piece lands in exactly one group, and picks top-scoring Choice keys.
 */

/** Groups of piece ids, each sorted, ordered by first piece. */
export type Partition = readonly (readonly number[])[];

class UnionFind {
	readonly #parent = new Map<number, number>();
	find(id: number): number {
		let root = id;
		while (this.#parent.has(root) && this.#parent.get(root) !== root)
			root = this.#parent.get(root) ?? root;
		this.#parent.set(id, root);
		return root;
	}
	union(left: number, right: number): void {
		const a = this.find(left);
		const b = this.find(right);
		if (a !== b) this.#parent.set(Math.max(a, b), Math.min(a, b));
	}
}

export function partitionOf(
	ids: readonly number[],
	links: Iterable<readonly [number, number]>,
): Partition {
	const sets = new UnionFind();
	for (const id of ids) sets.find(id);
	for (const [left, right] of links) sets.union(left, right);
	const groups = new Map<number, number[]>();
	for (const id of ids) {
		const root = sets.find(id);
		const group = groups.get(root) ?? [];
		group.push(id);
		groups.set(root, group);
	}
	return [...groups.values()]
		.map((group) => group.sort((a, b) => a - b))
		.sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
}

export const groupKey = (group: readonly number[]) => group.join(",");

/** Each piece id mapped to the group of `partition` that holds it. */
export function pieceGroupMap(
	partition: Partition,
): Map<number, readonly number[]> {
	const groupOf = new Map<number, readonly number[]>();
	for (const group of partition)
		for (const id of group) groupOf.set(id, group);
	return groupOf;
}

/** Order-independent key for a pair of piece ids. */
export const pairKey = (a: number, b: number) =>
	`${Math.min(a, b)},${Math.max(a, b)}`;

type Top = { readonly key: string; readonly share: number };

/**
 * The argmax key of a distribution, ties to the first key; undefined when
 * no key has a share above -1, as in an empty distribution.
 */
export function argmax(
	distribution: Readonly<Record<string, number>>,
): Top | undefined {
	let best: Top | undefined;
	for (const [key, share] of Object.entries(distribution))
		if (share > (best?.share ?? -1)) best = { key, share };
	return best;
}

/** A Choice's most probable answer other than `none`; undefined when there is none. */
export function argmaxBesideNone(
	distribution: Readonly<Record<string, number>>,
): Top | undefined {
	let best: Top | undefined;
	for (const key in distribution) {
		if (key === "none" || !Object.hasOwn(distribution, key)) continue;
		const share = distribution[key];
		if (share !== undefined && share > (best?.share ?? -1))
			best = { key, share };
	}
	return best;
}
