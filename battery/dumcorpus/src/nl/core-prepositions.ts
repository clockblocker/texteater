/**
 * Canonical forms of core Dutch governable prepositions (nl/ADR-0008). Kept
 * separate from `inventories/nl/adpositions.ts` so lightweight runtime entries
 * (`dumcorpus/runtime`) check preposition membership without bundling authored
 * member definitions and translations.
 */
export const dutchCorePrepositions: ReadonlySet<string> = new Set([
	"aan",
	"achter",
	"bij",
	"binnen",
	"boven",
	"buiten",
	"door",
	"in",
	"langs",
	"met",
	"na",
	"naar",
	"naast",
	"om",
	"onder",
	"op",
	"over",
	"rond",
	"tegen",
	"tegenover",
	"tot",
	"tussen",
	"uit",
	"van",
	"voor",
	"zonder",
]);
