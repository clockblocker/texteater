import { isSyncreticUnit, isSyncretism } from "dumling";
import type * as Dumling from "dumling/types";
import { inflectionalBagOf } from "./inflectional-bag.js";
import {
	referentCanLeaveOpen,
	stemSyncretismFor,
} from "./inventories/de/surface-syncretisms.js";
import { syncretismFor } from "./inventories/de/syncretisms.js";
import { dutchSyncretismFor } from "./inventories/nl/syncretisms.js";
import { sameValue } from "./same-value.js";

/** A Syncretism the inventory does not generate, at a path inside the checked Attestation. */
export type SyncretismIssue = {
	readonly path: string;
	readonly message: string;
};

type SyncretismChecker<L extends Dumling.Language> = {
	readonly lemma: (lemma: Dumling.Lemma<L>) => SyncretismIssue[];
	readonly surface: (surface: Dumling.Surface<L>) => SyncretismIssue[];
};

type Bag = Readonly<Record<string, unknown>>;
function bagOf(surface: Dumling.Surface): Bag {
	return inflectionalBagOf(surface) ?? {};
}

function germanLemmaSyncretismIssues(
	lemma: Dumling.Lemma<"de">,
): SyncretismIssue[] {
	const issue = (message: string) => [{ path: "surface.lemma", message }];
	if (!isSyncretism(lemma))
		return issue(
			"A Spec Record stores the whole Syncretism, with its units (ADR 0046)",
		);
	const generated = syncretismFor(lemma);
	if (!generated)
		return issue(
			"A Syncretism is generated, never authored; the inventory has none with this identity (ADR 0046)",
		);
	if (!sameValue(lemma, generated.lemma))
		return issue(
			"Store the Syncretism as the inventory generates it (ADR 0046)",
		);
	return [];
}

/**
 * A stem's Surface Syncretism (system ADR 0046) is stored whole, and its
 * units are exactly the cells the inventory generates for its Lemma,
 * spelling, case and number: they differ in gender alone. Dumling has
 * already checked that its features are the units' projection. Standalone
 * alles and allem attest their Neut cell instead (Rule
 * de/standalone-alles-means-everything).
 */
function germanSurfaceSyncretismIssues(
	surface: Dumling.Surface<"de">,
): SyncretismIssue[] {
	const issue = (message: string) => [{ path: "surface", message }];
	if (!isSyncretism(surface))
		return issue(
			"A Spec Record stores the whole Syncretism, with its units (ADR 0046)",
		);
	const generated = stemSyncretismFor(surface);
	if (!generated)
		return issue(
			"A Syncretism is generated, never authored; the inventory has no stem Surface Syncretism with this Lemma, spelling, case and number (ADR 0046)",
		);
	if (!referentCanLeaveOpen(generated))
		return issue(
			"Standalone alles and allem mean 'everything': attest the Neut cell, not a Syncretism (Rule de/standalone-alles-means-everything)",
		);
	const cellOf = (bag: Bag) =>
		JSON.stringify([
			bag.case ?? null,
			bag.number ?? null,
			bag.gender ?? null,
		]);
	const units = surface.syncretized
		.map((unit) => cellOf(bagOf(unit)))
		.toSorted();
	const cells = generated.cells.map((cell) => cellOf(cell)).toSorted();
	if (!sameValue(units, cells) || !sameValue(surface.syncretic, ["gender"]))
		return issue(
			"Store the stem Surface Syncretism with the cells the inventory generates, open in gender alone (ADR 0046)",
		);
	return [];
}

function dutchLemmaSyncretismIssues(
	lemma: Dumling.Lemma<"nl">,
): SyncretismIssue[] {
	const issue = (message: string) => [{ path: "surface.lemma", message }];
	if (!isSyncretism(lemma))
		return issue(
			"A Spec Record stores the whole Syncretism, with its units (ADR 0046)",
		);
	const generated = dutchSyncretismFor(lemma);
	if (!generated)
		return issue(
			"A Syncretism is generated, never authored; the Dutch inventory has none with this identity (ADR 0046, nl/ADR-0005)",
		);
	if (!sameValue(lemma, generated.lemma))
		return issue(
			"Store the Syncretism as the inventory generates it (ADR 0046)",
		);
	return [];
}

function dutchSurfaceSyncretismIssues(
	_surface: Dumling.Surface<"nl">,
): SyncretismIssue[] {
	return [
		{
			path: "surface",
			message:
				"Dutch has no stem Surface Syncretisms; use a Lemma Syncretism or specific cell (ADR 0046, nl/ADR-0005)",
		},
	];
}

const syncretismCheckers: {
	readonly [L in Dumling.Language]?: SyncretismChecker<L>;
} = {
	de: {
		lemma: germanLemmaSyncretismIssues,
		surface: germanSurfaceSyncretismIssues,
	},
	nl: {
		lemma: dutchLemmaSyncretismIssues,
		surface: dutchSurfaceSyncretismIssues,
	},
};

/**
 * A Syncretism is generated, never authored (system ADR 0046). An
 * Attestation whose Lemma lists the features it leaves open must store the
 * whole Syncretism, with its units, exactly as its language's inventory
 * generates it with that identity. A stem's Surface Syncretism is checked
 * against the stem cells its language's inventory generates it from.
 */
export function attestationSyncretismIssues(
	attestation: Dumling.Attestation,
): SyncretismIssue[] {
	const { surface } = attestation;
	if (isSyncreticUnit(surface)) {
		const checker = syncretismCheckers[surface.language];
		if (!checker)
			return [
				{
					path: "surface",
					message: `No Syncretism inventory is defined for ${surface.language} (ADR 0046)`,
				},
			];
		// Sound: `checker` was looked up by `surface.language`, matching its
		// concrete language parameter `L`, which TS can't correlate generically.
		return (
			checker.surface as (value: Dumling.Surface) => SyncretismIssue[]
		)(surface);
	}
	const { lemma } = surface;
	if (!isSyncreticUnit(lemma)) return [];
	const checker = syncretismCheckers[lemma.language];
	if (!checker)
		return [
			{
				path: "surface.lemma",
				message: `No Syncretism inventory is defined for ${lemma.language} (ADR 0046)`,
			},
		];
	// Sound: `checker` was looked up by `lemma.language`, matching its `L`.
	return (checker.lemma as (value: Dumling.Lemma) => SyncretismIssue[])(
		lemma,
	);
}
