/**
 * Pure persistence codec for single-pane Compass workspaces (web ADR 0013).
 *
 * Encodes flat v2 payloads (`{ version: 2, line, covers, nextId }`) and decodes
 * both v2 and legacy v1 multi-pane trees (`{ layout, activePaneId, nextId }`,
 * ignoring any legacy `held` field) by keeping the Active Pane when Rooted,
 * else the first Rooted Pane in tree order, and discarding layouts with no
 * Rooted Pane.
 */

import type { Cover, Deck, Presentation, Rung, WorkspaceState } from "./model";

export type EncodedWorkspace<S> = {
	readonly version: 2;
	readonly line: readonly Rung<S>[];
	readonly covers: readonly Cover<S>[];
	readonly nextId: number;
};

export type WorkspaceDecodeGuards<S> = {
	readonly isSubject: (value: unknown) => value is S;
	readonly isMenuItem: (item: string) => boolean;
};

export function encodeWorkspace<S>(
	state: WorkspaceState<S>,
): EncodedWorkspace<S> {
	return {
		version: 2,
		line: state.line,
		covers: state.covers,
		nextId: state.nextId,
	};
}

/**
 * Decodes unknown JSON into a validated single-pane `WorkspaceState<S>`, or
 * returns `null` if the payload is malformed, contains an unknown Subject or
 * Menu Item, or (for legacy v1 payloads) holds no Rooted Pane.
 */
export function decodeWorkspace<S>(
	raw: unknown,
	guards: WorkspaceDecodeGuards<S>,
): WorkspaceState<S> | null {
	if (!isRecord(raw)) return null;
	if (raw.version === 2) return decodeV2(raw, guards);
	if ("layout" in raw && "activePaneId" in raw)
		return decodeLegacyV1(raw, guards);
	return null;
}

/* --- v2 decoder --- */

function decodeV2<S>(
	raw: Record<string, unknown>,
	guards: WorkspaceDecodeGuards<S>,
): WorkspaceState<S> | null {
	const { line, covers, nextId } = raw;
	if (!isValidNextId(nextId)) return null;
	const parsedLine = parseLine(line, guards, true);
	const parsedCovers = parseCovers(covers, guards);
	if (!parsedLine || !parsedCovers) return null;
	return { line: parsedLine, covers: parsedCovers, nextId };
}

/* --- legacy v1 decoder (ADR 0013 single-pane collapse) --- */

type LegacyPane<S> = {
	readonly id: string;
	readonly line: readonly Rung<S>[];
	readonly covers: readonly Cover<S>[];
};

function decodeLegacyV1<S>(
	raw: Record<string, unknown>,
	guards: WorkspaceDecodeGuards<S>,
): WorkspaceState<S> | null {
	const { layout, activePaneId, nextId } = raw;
	if (typeof activePaneId !== "string" || !isValidNextId(nextId)) return null;
	const panes = collectLegacyPanes(layout, guards);
	if (!panes) return null;
	const active = panes.find((pane) => pane.id === activePaneId);
	const chosen =
		active && isValidRootedLine(active.line)
			? active
			: panes.find((pane) => isValidRootedLine(pane.line));
	if (!chosen) return null;
	return { line: chosen.line, covers: chosen.covers, nextId };
}

function collectLegacyPanes<S>(
	value: unknown,
	guards: WorkspaceDecodeGuards<S>,
): readonly LegacyPane<S>[] | null {
	if (!isRecord(value) || typeof value.id !== "string") return null;
	if (value.kind === "Pane") {
		const line = parseLine(value.line, guards, false);
		const covers = parseCovers(value.covers, guards);
		if (!line || !covers) return null;
		return [{ id: value.id, line, covers }];
	}
	if (value.kind !== "Split") return null;
	if (value.direction !== "horizontal" && value.direction !== "vertical")
		return null;
	if (!Array.isArray(value.children) || value.children.length !== 2)
		return null;
	const a = collectLegacyPanes(value.children[0], guards);
	const b = collectLegacyPanes(value.children[1], guards);
	if (!a || !b) return null;
	return [...a, ...b];
}

/* --- shared structural validators --- */

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidNextId(value: unknown): value is number {
	return (
		typeof value === "number" && Number.isSafeInteger(value) && value >= 1
	);
}

function isValidRootedLine<S>(line: readonly Rung<S>[]): boolean {
	return (
		line.length > 0 &&
		line.every((rung, index) =>
			index === 0
				? rung.kind === "Menu"
				: index === 1
					? rung.kind === "MenuItem"
					: rung.kind === "Sheet",
		)
	);
}

function parseLine<S>(
	value: unknown,
	guards: WorkspaceDecodeGuards<S>,
	requireRooted: boolean,
): readonly Rung<S>[] | null {
	if (!Array.isArray(value) || value.length === 0) return null;
	const rungs: Rung<S>[] = [];
	for (const entry of value) {
		const rung = parseRung(entry, guards);
		if (!rung) return null;
		rungs.push(rung);
	}
	if (requireRooted && !isValidRootedLine(rungs)) return null;
	return rungs;
}

function parseCovers<S>(
	value: unknown,
	guards: WorkspaceDecodeGuards<S>,
): readonly Cover<S>[] | null {
	if (!Array.isArray(value)) return null;
	const covers: Cover<S>[] = [];
	for (const entry of value) {
		const cover = parseCover(entry, guards);
		if (!cover) return null;
		covers.push(cover);
	}
	return covers;
}

function parseRung<S>(
	value: unknown,
	guards: WorkspaceDecodeGuards<S>,
): Rung<S> | null {
	if (!isRecord(value) || typeof value.id !== "string") return null;
	const deck = parseDeck(value.deck, guards);
	if (deck === undefined) return null;
	const { id } = value;
	switch (value.kind) {
		case "Menu":
			return { id, kind: "Menu", deck };
		case "MenuItem":
			return typeof value.item === "string" &&
				guards.isMenuItem(value.item)
				? { id, kind: "MenuItem", item: value.item, deck }
				: null;
		case "Sheet": {
			const presentation = parsePresentation(value.presentation, guards);
			return presentation
				? { id, kind: "Sheet", presentation, deck }
				: null;
		}
		default:
			return null;
	}
}

function parseCover<S>(
	value: unknown,
	guards: WorkspaceDecodeGuards<S>,
): Cover<S> | null {
	if (!isRecord(value) || typeof value.id !== "string") return null;
	const presentation = parsePresentation(value.presentation, guards);
	const deck = parseDeck(value.deck, guards);
	return presentation && deck !== undefined
		? { id: value.id, presentation, deck }
		: null;
}

/** A Deck, `null` for none, or `undefined` when malformed. */
function parseDeck<S>(
	value: unknown,
	guards: WorkspaceDecodeGuards<S>,
): Deck<S> | null | undefined {
	if (value === null) return null;
	if (
		!isRecord(value) ||
		typeof value.id !== "string" ||
		typeof value.selection !== "string" ||
		!Array.isArray(value.cards) ||
		(value.frontId !== null && typeof value.frontId !== "string")
	)
		return undefined;
	const cards: Presentation<S>[] = [];
	for (const entry of value.cards) {
		const card = parsePresentation(entry, guards);
		if (!card) return undefined;
		cards.push(card);
	}
	return {
		id: value.id,
		selection: value.selection,
		cards,
		frontId: value.frontId,
	};
}

function parsePresentation<S>(
	value: unknown,
	guards: WorkspaceDecodeGuards<S>,
): Presentation<S> | null {
	if (
		!isRecord(value) ||
		typeof value.id !== "string" ||
		!guards.isSubject(value.subject) ||
		(value.key !== undefined && typeof value.key !== "string")
	)
		return null;
	return typeof value.key === "string"
		? { id: value.id, subject: value.subject, key: value.key }
		: { id: value.id, subject: value.subject };
}
