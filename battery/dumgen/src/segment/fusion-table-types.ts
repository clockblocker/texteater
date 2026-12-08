import type * as Dumling from "dumling/types";

/** One Segment of a fused word: the letters shown and the surface they stand for. */
export type FusionComponent = {
	/** The letters of the source word this Segment displays; may be empty for a component with no letters of its own. */
	readonly span: string;
	/** The surface the letters stand for, or the candidate surfaces one intake Choice decides between. */
	readonly surface: string | readonly [string, string, ...string[]];
	readonly role:
		| "Adposition"
		| "Conjunction"
		| "Subordinator"
		| "Article"
		| "Pronoun"
		| "Verb"
		| "Negation"
		| "Possessive"
		| "Host";
};

/** What a fused word's piece is: a preposition, an article, a verb, … */
export type FusionRole = FusionComponent["role"];

/** A closed fusion: one fixed spelling whose components are known. */
export type FusionEntry = {
	readonly form: string;
	readonly components: readonly [
		FusionComponent,
		FusionComponent,
		...FusionComponent[],
	];
	/** Authored text for the composition card. */
	readonly oneLiner: string;
	readonly register: "Standard" | "Colloquial" | "Dialect";
};

/**
 * A clitic that attaches to an open host: the entry describes the clitic
 * Segment and the host keeps its own letters. Free forms (`'ne Frage`) are
 * one Segment whose surface is the full form, not a fusion; the entry still
 * lists them so the surface is authored once.
 *
 * Stage-0 deterministic blind cutting (`splitClitic` / `splitProclitic`) runs
 * ONLY when `safeForBlindCut` is true (defaulting to true for punctuation-marked
 * clitics with `'`/`-` or explicit `hosts` allowlists, and false for bare
 * Semitic proclitics such as `ו`/`ב`/`מ` that collide with root letters, #1396).
 */
export type CliticEntry = {
	/** The clitic as written (apostrophe/hyphen included when orthographic, or bare proclitic/enclitic). */
	readonly clitic: string;
	readonly surface: string | readonly [string, string, ...string[]];
	/** The clitic's role, or one per candidate surface when they differ. */
	readonly role:
		| FusionComponent["role"]
		| readonly [
				FusionComponent["role"],
				FusionComponent["role"],
				...FusionComponent["role"][],
		  ];
	readonly attachment: "Attached" | "Free" | "Both";
	/** Where the clitic attaches relative to its host (defaults to `"Enclitic"`). */
	readonly position?: "Proclitic" | "Enclitic";
	/** Whether Stage-0 deterministic cutting may split this clitic without LLM/morph context (#1396). */
	readonly safeForBlindCut?: boolean;
	/** Hosts the clitic attaches to, or null for any word. */
	readonly hosts: readonly string[] | null;
	readonly oneLiner: string;
	readonly register: FusionEntry["register"];
};

/** Script-appropriate orthographic marker for an abbreviation (#1396). */
type AbbreviationMarker = "Dot" | "Gershayim" | "Geresh" | "None";

/** An abbreviation: one Segment whose surface is the expansion. */
export type AbbreviationEntry = {
	/** The abbreviation as written, orthographic marker included (dot, gershayim, geresh, or bare). */
	readonly text: string;
	readonly surface: string | readonly [string, string, ...string[]];
	/** The whole-unit Kind the expansion resolves to when known; null leaves it to the Open path. */
	readonly kind: string | null;
	readonly oneLiner: string;
	/** Orthographic marker convention (defaults to `"Dot"`). */
	readonly marker?: AbbreviationMarker;
	/**
	 * Set when the letters are also a plain word before a full stop (`No.`
	 * ends the reply "No."): the spelling is the abbreviation only when a
	 * numeral follows it (`No. 5`, `No.5`).
	 */
	readonly followedBy?: "Numeral";
	/**
	 * Also written without its final dot, as British usage writes a title
	 * (Mr Dursley). Only an entry whose undotted letters are no word of their
	 * own may set it. Segmentation still cuts at the dotted spelling only.
	 */
	readonly dotOptional?: true;
};

export type FusionTable = {
	readonly language: Dumling.Language;
	readonly fusions: readonly FusionEntry[];
	readonly clitics: readonly CliticEntry[];
	readonly abbreviations: readonly AbbreviationEntry[];
	/**
	 * How an abbreviation may be cased when written: `Authored` as authored or
	 * with its first letter capitalized to open a sentence (`Vgl.`), `Any` in
	 * any case (`mr.`, `ETC.`).
	 */
	readonly abbreviationCase: "Authored" | "Any";
};

export function surfaces(
	surface: string | readonly string[],
): readonly string[] {
	return typeof surface === "string" ? [surface] : surface;
}

/** Whether Stage-0 deterministic cutting may split `entry` without morph/LLM context (#1396). */
export function isSafeForBlindCut(entry: CliticEntry): boolean {
	if (entry.safeForBlindCut !== undefined) return entry.safeForBlindCut;
	return (
		entry.clitic.includes("'") ||
		entry.clitic.includes("-") ||
		(entry.hosts !== null && entry.hosts.length > 0)
	);
}

export function cliticPosition(entry: CliticEntry): "Proclitic" | "Enclitic" {
	return entry.position ?? "Enclitic";
}

function abbreviationMarkerValid(entry: AbbreviationEntry): boolean {
	const marker = entry.marker ?? "Dot";
	switch (marker) {
		case "Dot":
			return entry.text.endsWith(".");
		case "Gershayim":
			return entry.text.includes("״") || entry.text.includes('"');
		case "Geresh":
			return entry.text.endsWith("׳") || entry.text.endsWith("'");
		case "None":
			return entry.text.trim().length > 0;
	}
}

/** Every table invariant a reviewer would otherwise check by eye. */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
export function validateFusionTable(table: FusionTable): void {
	const seen = new Set<string>();
	for (const entry of table.fusions) {
		const joined = entry.components.map((part) => part.span).join("");
		if (joined !== entry.form)
			throw Error(
				`Fusion ${entry.form}: spans ${JSON.stringify(entry.components.map((part) => part.span))} do not spell the form`,
			);
		if (seen.has(entry.form))
			throw Error(`Fusion ${entry.form} is listed twice`);
		seen.add(entry.form);
		for (const part of entry.components)
			for (const surface of surfaces(part.surface))
				if (!surface.trim() || surface !== surface.trim())
					throw Error(`Fusion ${entry.form}: invalid surface`);
		if (!entry.oneLiner.trim())
			throw Error(`Fusion ${entry.form}: missing one-liner`);
	}
	for (const entry of table.clitics) {
		if (!entry.clitic.trim())
			throw Error("Clitic entry must have non-empty text");
		const cliticKey = `clitic:${cliticPosition(entry)}:${entry.clitic}`;
		if (seen.has(cliticKey))
			throw Error(`Clitic ${entry.clitic} is listed twice`);
		seen.add(cliticKey);
		if (!entry.oneLiner.trim())
			throw Error(`Clitic ${entry.clitic}: missing one-liner`);
		if (entry.hosts && entry.hosts.length === 0)
			throw Error(`Clitic ${entry.clitic}: empty host list`);
		if (
			typeof entry.role !== "string" &&
			entry.role.length !== surfaces(entry.surface).length
		)
			throw Error(`Clitic ${entry.clitic}: one role per surface`);
	}
	for (const entry of table.abbreviations) {
		if (!abbreviationMarkerValid(entry))
			throw Error(
				`Abbreviation ${entry.text} does not match marker ${entry.marker ?? "Dot"}`,
			);
		if (seen.has(entry.text))
			throw Error(`Abbreviation ${entry.text} is listed twice`);
		seen.add(entry.text);
		for (const surface of surfaces(entry.surface))
			if (surface === entry.text || !surface.trim())
				throw Error(`Abbreviation ${entry.text}: surface must expand`);
		if (!entry.oneLiner.trim())
			throw Error(`Abbreviation ${entry.text}: missing one-liner`);
	}
}

const apostrophes = /[’‘´`]/g;

/** The text with each typographic apostrophe (’ ‘ ´ `) written as `'`, the way the tables spell clitics. */
export const foldApostrophes = (text: string) =>
	text.replaceAll(apostrophes, "'");
