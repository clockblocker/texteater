/**
 * Where a resting Note sits inside `[data-deck-frame]`, written once and read
 * two ways: as px against a measured frame size for gesture math and
 * `deck-geometry`, and as container-relative CSS (`%`, `rem`, `calc()`,
 * `min()`, `max()`, and per-Deck CSS custom properties) for what the browser
 * draws (web ADR 0012).
 *
 * A placement's lengths are expressions over the root font size and the
 * frame's inline/block axes (`100%`), so CSS and px readings cannot drift.
 */

import type { Box, WritingDirection } from "./geometry";

/**
 * A length against the Compass frame: `rem` root sizes plus `width` and
 * `height` fractions of the frame, or a sum, difference, multiple, least, or
 * greatest of such.
 */
export type Length =
	| {
			readonly kind: "linear";
			readonly rem: number;
			readonly width: number;
			readonly height: number;
	  }
	| { readonly kind: "px"; readonly value: number }
	| {
			readonly kind: "var";
			readonly name: string;
			readonly fallback: Length;
	  }
	| { readonly kind: "sum"; readonly of: readonly Length[] }
	| { readonly kind: "diff"; readonly a: Length; readonly b: Length }
	| { readonly kind: "times"; readonly by: number; readonly of: Length }
	| { readonly kind: "min" | "max"; readonly of: readonly Length[] };

/** `n` root sizes. */
export function inRem(n: number): Length {
	return { kind: "linear", rem: n, width: 0, height: 0 };
}

/** A CSS custom property in px, falling back to `fallback` when unset. */
export function cssVar(name: string, fallback: Length): Length {
	return { kind: "var", name, fallback };
}

/** The frame's inline width (`100%` on the inline axis). */
export const frameWidth: Length = {
	kind: "linear",
	rem: 0,
	width: 1,
	height: 0,
};

/** The frame's block height (`100%` on the block axis). */
export const frameHeight: Length = {
	kind: "linear",
	rem: 0,
	width: 0,
	height: 1,
};

export function plus(...of: readonly Length[]): Length {
	return { kind: "sum", of };
}

export function minus(a: Length, b: Length): Length {
	return { kind: "diff", a, b };
}

export function times(by: number, of: Length): Length {
	return { kind: "times", by, of };
}

export function least(...of: readonly Length[]): Length {
	return { kind: "min", of };
}

export function greatest(...of: readonly Length[]): Length {
	return { kind: "max", of };
}

/**
 * A Note's place inside `[data-deck-frame]`: how far its inline-start edge
 * sits from the frame's inline-start, how far its top sits below the frame's
 * top, and its width and height.
 */
export type Placement = {
	readonly inlineStart: Length;
	readonly top: Length;
	readonly width: Length;
	readonly height: Length;
};

/** Frame dimensions (and optional origin) used to evaluate a `Placement` in px. */
export type FrameBox = {
	readonly left?: number;
	readonly top?: number;
	readonly width: number;
	readonly height: number;
};

/** A length in px, inside a frame of `frame.width × frame.height` px at `rootPx`. */
export function lengthPx(
	length: Length,
	frame: { readonly width: number; readonly height: number },
	rootPx: number,
	vars?: Readonly<Record<string, number>>,
): number {
	switch (length.kind) {
		case "linear":
			return (
				length.rem * rootPx +
				length.width * frame.width +
				length.height * frame.height
			);
		case "px":
			return length.value;
		case "var": {
			const value = vars?.[length.name];
			return typeof value === "number" && Number.isFinite(value)
				? value
				: lengthPx(length.fallback, frame, rootPx, vars);
		}
		case "sum":
			return length.of.reduce(
				(total, term) => total + lengthPx(term, frame, rootPx, vars),
				0,
			);
		case "diff":
			return (
				lengthPx(length.a, frame, rootPx, vars) -
				lengthPx(length.b, frame, rootPx, vars)
			);
		case "times":
			return length.by * lengthPx(length.of, frame, rootPx, vars);
		case "min":
			return Math.min(
				...length.of.map((term) => lengthPx(term, frame, rootPx, vars)),
			);
		case "max":
			return Math.max(
				...length.of.map((term) => lengthPx(term, frame, rootPx, vars)),
			);
	}
}

/**
 * A placement's box in px, in the coordinates `frame` was measured in. In
 * right-to-left text the inline-start edge is the frame's right edge.
 */
export function placementBox(
	placement: Placement,
	frame: FrameBox,
	rootPx: number,
	direction: WritingDirection = "ltr",
	vars?: Readonly<Record<string, number>>,
): Box {
	const leftOrigin = frame.left ?? 0;
	const topOrigin = frame.top ?? 0;
	const start = lengthPx(placement.inlineStart, frame, rootPx, vars);
	const width = lengthPx(placement.width, frame, rootPx, vars);
	return {
		left:
			direction === "rtl"
				? leftOrigin + frame.width - start - width
				: leftOrigin + start,
		top: topOrigin + lengthPx(placement.top, frame, rootPx, vars),
		width,
		height: lengthPx(placement.height, frame, rootPx, vars),
	};
}

/**
 * Logical CSS positioning inside `[data-deck-frame]`. Every Note is absolutely
 * positioned with `[data-deck-frame]` as its containing block.
 */
export type PlacementStyle = {
	readonly insetInlineStart: string;
	readonly top: string;
	readonly width: string;
	readonly height: string;
};

/**
 * Deterministic CSS custom property names for a contextual Deck's resting
 * position and pile height, scoped by `deckId` so a hidden Ground Deck and an
 * open Cover Deck never collide.
 */
export function deckVarNames(deckId: string): {
	readonly inlineStart: string;
	readonly top: string;
	readonly pile: string;
} {
	const safe = deckId.replace(/[^A-Za-z0-9_-]/g, "_");
	return {
		inlineStart: `--deck-inline-${safe}`,
		top: `--deck-top-${safe}`,
		pile: `--deck-pile-${safe}`,
	};
}

type AxisContext = "inline" | "block";

function frameSizeCss(axis: "width" | "height", context: AxisContext): string {
	if (context === "inline" && axis === "width") return "100%";
	if (context === "block" && axis === "height") return "100%";
	throw new Error(`A ${context} property cannot read the frame's ${axis}.`);
}

function linearTerms(
	length: Extract<Length, { readonly kind: "linear" }>,
	context: AxisContext,
): readonly string[] {
	const terms: string[] = [];
	if (length.rem !== 0) terms.push(`${length.rem.toString()}rem`);
	for (const axis of ["width", "height"] as const) {
		const by = length[axis];
		if (by === 0) continue;
		const pct = frameSizeCss(axis, context);
		terms.push(by === 1 ? pct : `${by.toString()} * ${pct}`);
	}
	return terms;
}

function cssInner(length: Length, context: AxisContext): string {
	switch (length.kind) {
		case "linear": {
			const terms = linearTerms(length, context);
			if (terms.length === 0) return "0px";
			return terms.length === 1
				? (terms[0] as string)
				: `(${terms.join(" + ")})`;
		}
		case "px":
			return `${length.value.toString()}px`;
		case "var":
			return `var(${length.name}, ${cssRoot(length.fallback, context)})`;
		case "sum":
			return `(${length.of.map((term) => cssInner(term, context)).join(" + ")})`;
		case "diff":
			return `(${cssInner(length.a, context)} - ${cssInner(length.b, context)})`;
		case "times":
			return `(${length.by.toString()} * ${cssInner(length.of, context)})`;
		case "min":
		case "max":
			return `${length.kind}(${length.of.map((term) => cssInner(term, context)).join(", ")})`;
	}
}

function cssRoot(length: Length, context: AxisContext): string {
	switch (length.kind) {
		case "px":
		case "var":
		case "min":
		case "max":
			return cssInner(length, context);
		case "linear": {
			const terms = linearTerms(length, context);
			if (terms.length === 0) return "0px";
			if (terms.length === 1 && !terms[0]?.includes("*"))
				return terms[0] as string;
			return `calc(${terms.join(" + ")})`;
		}
		case "sum":
			return `calc(${length.of.map((term) => cssInner(term, context)).join(" + ")})`;
		case "diff":
			return `calc(${cssInner(length.a, context)} - ${cssInner(length.b, context)})`;
		case "times":
			return `calc(${length.by.toString()} * ${cssInner(length.of, context)})`;
	}
}

/** A resting placement as standard container-relative CSS inside `[data-deck-frame]`. */
export function placementStyle(placement: Placement): PlacementStyle {
	return {
		insetInlineStart: cssRoot(placement.inlineStart, "inline"),
		top: cssRoot(placement.top, "block"),
		width: cssRoot(placement.width, "inline"),
		height: cssRoot(placement.height, "block"),
	};
}
