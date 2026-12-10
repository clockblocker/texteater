/**
 * Pure telemetry types and automated glitch detectors for the Motion Workbench.
 * Consumes dense per-rAF DOM/geometry/computed-style/Web-Animations snapshots
 * captured in real Chromium and flags visual defects that discrete DOM tests
 * miss (content swaps during fade-outs, sibling reflow jitter, abrupt unmounts,
 * vertical prose shift, asymmetric invisible ghost chrome, non-composited
 * animations, flicker, and reduced-motion leaks).
 */

export type MotionAnimationSample = {
	readonly name: string;
	readonly properties: readonly string[];
	readonly playState: string;
	readonly iterations: number | "Infinity";
};

export type MotionElementSample = {
	readonly selector: string;
	readonly slot: string | null;
	readonly parentSelector: string | null;
	readonly present: boolean;
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
	readonly opacity: number;
	readonly transform: string;
	readonly visibility: string;
	readonly text: string;
	readonly iconSignature: string;
	readonly animations: readonly MotionAnimationSample[];
};

export type MotionFrame = {
	readonly tMs: number;
	readonly step: string;
	readonly elements: Readonly<Record<string, MotionElementSample>>;
};

export type MotionGlitchKind =
	| "ghost-swap"
	| "abrupt-pop"
	| "layout-shift"
	| "sibling-jitter"
	| "orphan-ghost"
	| "non-composited-animation"
	| "flicker"
	| "reduced-motion-sweep";

export type MotionGlitch = {
	readonly kind: MotionGlitchKind;
	readonly severity: "error" | "warn";
	readonly tMs: number;
	readonly step: string;
	readonly selector: string;
	readonly summary: string;
	readonly detail: string;
};

export type MotionRuleConfig = {
	readonly watchSelectors: readonly string[];
	readonly anchorSelectors?: readonly string[];
	readonly allowPopSelectors?: readonly string[];
	readonly ignoreJitterSelectors?: readonly string[];
	readonly reducedMotion?: boolean;
};

export type MotionAuditResult = {
	readonly frameCount: number;
	readonly durationMs: number;
	readonly glitches: readonly MotionGlitch[];
	readonly errors: number;
	readonly warnings: number;
	readonly maxAnchorShiftPx: number;
	readonly maxSiblingJitterPx: number;
};

const NON_COMPOSITED_PROPERTIES = new Set([
	"width",
	"height",
	"min-width",
	"min-height",
	"max-width",
	"max-height",
	"top",
	"left",
	"right",
	"bottom",
	"margin",
	"margin-top",
	"margin-right",
	"margin-bottom",
	"margin-left",
	"margin-inline",
	"margin-block",
	"padding",
	"padding-top",
	"padding-right",
	"padding-bottom",
	"padding-left",
	"font-size",
	"line-height",
	"border-width",
	"gap",
]);

const KINETIC_PROPERTIES = new Set([
	"transform",
	"translate",
	"scale",
	"rotate",
]);

function round1(value: number): number {
	return Math.round(value * 10) / 10;
}

function isFadingOutAt(
	frames: readonly MotionFrame[],
	index: number,
	selector: string,
): boolean {
	const current = frames[index]?.elements[selector];
	if (!current?.present) return false;
	if (current.opacity > 0.02 && current.opacity < 0.98) {
		const next = frames[index + 1]?.elements[selector];
		if (!next?.present || next.opacity <= current.opacity) return true;
	}
	// Check if this exact frame initiates a fade toward opacity <= 0.1 within the next 350ms.
	const startOpacity = current.opacity;
	if (startOpacity <= 0.05) return false;
	const deadline = (frames[index]?.tMs ?? 0) + 350;
	for (let j = index + 1; j < frames.length; j += 1) {
		const future = frames[j];
		if (!future || future.tMs > deadline) break;
		const sample = future.elements[selector];
		if (!sample?.present || sample.opacity <= 0.1) {
			return true;
		}
		if (sample.opacity < startOpacity - 0.15) {
			return true;
		}
	}
	return false;
}

function describeGhostChange(
	prev: MotionElementSample,
	curr: MotionElementSample,
): string | null {
	const changes: string[] = [];
	if (prev.text !== curr.text) {
		changes.push(`text "${prev.text}" -> "${curr.text}"`);
	}
	const iconChanged =
		prev.iconSignature !== curr.iconSignature &&
		prev.iconSignature !== "" &&
		curr.iconSignature !== "";
	if (iconChanged) {
		changes.push("icon SVG swapped");
	}
	return changes.length > 0 ? changes.join(", ") : null;
}

function detectGhostSwaps(
	frames: readonly MotionFrame[],
	selectors: readonly string[],
): MotionGlitch[] {
	const glitches: MotionGlitch[] = [];
	const reported = new Set<string>();
	for (let i = 1; i < frames.length; i += 1) {
		const prevFrame = frames[i - 1];
		const frame = frames[i];
		if (!prevFrame || !frame) continue;
		for (const selector of selectors) {
			const prev = prevFrame.elements[selector];
			const curr = frame.elements[selector];
			if (!prev?.present || !curr?.present) continue;
			const change = describeGhostChange(prev, curr);
			if (!change || !isFadingOutAt(frames, i, selector)) continue;
			const dedupeKey = `${frame.step}:${selector}`;
			if (reported.has(dedupeKey)) continue;
			reported.add(dedupeKey);
			glitches.push({
				kind: "ghost-swap",
				severity: "error",
				tMs: round1(frame.tMs),
				step: frame.step,
				selector,
				summary: `Content swapped while fading out (${change})`,
				detail: `At t=${round1(frame.tMs)}ms (${frame.step}), ${selector} changed ${change} while opacity transitioned toward 0 (opacity=${round1(curr.opacity)}). Keep the retiring element's label/icon frozen until invisible.`,
			});
		}
	}
	return glitches;
}

function detectAbruptPops(
	frames: readonly MotionFrame[],
	selectors: readonly string[],
	allowPop: ReadonlySet<string>,
): MotionGlitch[] {
	const glitches: MotionGlitch[] = [];
	const reported = new Set<string>();
	for (let i = 1; i < frames.length; i += 1) {
		const prevFrame = frames[i - 1];
		const frame = frames[i];
		if (!prevFrame || !frame) continue;
		// Only inspect within the same step or natural transition; deliberate scene resets
		// to a completely different branch (e.g. jumping to "failed" or "rescue") are still
		// checked unless the element was already invisible.
		for (const selector of selectors) {
			if (allowPop.has(selector)) continue;
			const prev = prevFrame.elements[selector];
			const curr = frame.elements[selector];
			if (!prev?.present) continue;
			const vanished =
				!curr?.present ||
				curr.visibility === "hidden" ||
				(curr.opacity === 0 && prev.opacity > 0.25);
			if (!vanished) continue;
			if (prev.opacity <= 0.15) continue;
			const dedupeKey = `${frame.step}:${selector}`;
			if (reported.has(dedupeKey)) continue;
			reported.add(dedupeKey);
			glitches.push({
				kind: "abrupt-pop",
				severity: "warn",
				tMs: round1(frame.tMs),
				step: frame.step,
				selector,
				summary: `Element vanished abruptly from opacity ${round1(prev.opacity)}`,
				detail: `At t=${round1(frame.tMs)}ms (${frame.step}), ${selector} disappeared in a single frame while still at opacity ${round1(prev.opacity)}. Let exit animations finish or fade opacity to 0 before unmounting.`,
			});
		}
	}
	return glitches;
}

function detectAnchorShifts(
	frames: readonly MotionFrame[],
	anchors: readonly string[],
): { readonly glitches: MotionGlitch[]; readonly maxShiftPx: number } {
	const glitches: MotionGlitch[] = [];
	const baselines = new Map<string, { x: number; y: number }>();
	const reported = new Set<string>();
	let maxShiftPx = 0;

	for (const frame of frames) {
		for (const selector of anchors) {
			const sample = frame.elements[selector];
			if (!sample?.present) continue;
			const base = baselines.get(selector);
			if (!base) {
				baselines.set(selector, { x: sample.x, y: sample.y });
				continue;
			}
			const dx = Math.abs(sample.x - base.x);
			const dy = Math.abs(sample.y - base.y);
			const shift = Math.max(dx, dy);
			if (shift > maxShiftPx) maxShiftPx = shift;
			if (shift <= 0.5) continue;
			const key = `${frame.step}:${selector}`;
			if (reported.has(key)) continue;
			reported.add(key);
			glitches.push({
				kind: "layout-shift",
				severity: "error",
				tMs: round1(frame.tMs),
				step: frame.step,
				selector,
				summary: `Anchor shifted by dx=${round1(dx)}px, dy=${round1(dy)}px`,
				detail: `At t=${round1(frame.tMs)}ms (${frame.step}), anchor ${selector} moved from (${round1(base.x)}, ${round1(base.y)}) to (${round1(sample.x)}, ${round1(sample.y)}).`,
			});
		}
	}
	return { glitches, maxShiftPx: round1(maxShiftPx) };
}

function hasOwnKineticAnimation(sample: MotionElementSample): boolean {
	return sample.animations.some(
		(anim) =>
			anim.playState === "running" &&
			anim.properties.some((prop) => KINETIC_PROPERTIES.has(prop)),
	);
}

function measureStationaryJitter(
	prev: MotionElementSample | undefined,
	curr: MotionElementSample | undefined,
): { dx: number; dy: number; dw: number; max: number } | null {
	if (!prev?.present || !curr?.present) return null;
	if (hasOwnKineticAnimation(prev) || hasOwnKineticAnimation(curr)) {
		return null;
	}
	if (prev.text !== curr.text || prev.width === 0 || curr.width === 0) {
		return null;
	}
	const dx = Math.abs(curr.x - prev.x);
	const dy = Math.abs(curr.y - prev.y);
	const dw = Math.abs(curr.width - prev.width);
	return { dx, dy, dw, max: Math.max(dx, dy, dw) };
}

function detectSiblingJitter(
	frames: readonly MotionFrame[],
	selectors: readonly string[],
	ignoreJitter: ReadonlySet<string>,
): { readonly glitches: MotionGlitch[]; readonly maxJitterPx: number } {
	const glitches: MotionGlitch[] = [];
	const reported = new Set<string>();
	let maxJitterPx = 0;

	for (let i = 1; i < frames.length; i += 1) {
		const prevFrame = frames[i - 1];
		const frame = frames[i];
		if (!prevFrame || !frame) continue;
		for (const selector of selectors) {
			if (ignoreJitter.has(selector)) continue;
			const prev = prevFrame.elements[selector];
			const curr = frame.elements[selector];
			const delta = measureStationaryJitter(prev, curr);
			if (!delta) continue;
			if (delta.max > maxJitterPx) maxJitterPx = delta.max;
			if (delta.max <= 2) continue;
			const key = `${frame.step}:${selector}`;
			if (reported.has(key)) continue;
			reported.add(key);
			glitches.push({
				kind: "sibling-jitter",
				severity: "error",
				tMs: round1(frame.tMs),
				step: frame.step,
				selector,
				summary: `Box jumped without content change (dx=${round1(delta.dx)}px, dy=${round1(delta.dy)}px, dw=${round1(delta.dw)}px)`,
				detail: `At t=${round1(frame.tMs)}ms (${frame.step}), ${selector} shifted from x=${round1(prev?.x ?? 0)} w=${round1(prev?.width ?? 0)} to x=${round1(curr?.x ?? 0)} w=${round1(curr?.width ?? 0)} when a sibling changed size/state.`,
			});
		}
	}
	return { glitches, maxJitterPx: round1(maxJitterPx) };
}

function detectOrphanGhosts(
	frames: readonly MotionFrame[],
	selectors: readonly string[],
): MotionGlitch[] {
	const glitches: MotionGlitch[] = [];
	// Inspect the settled (final) frame of each step.
	const lastFrameByStep = new Map<string, MotionFrame>();
	for (const frame of frames) {
		lastFrameByStep.set(frame.step, frame);
	}
	for (const [step, frame] of lastFrameByStep) {
		const present = selectors
			.map((selector) => frame.elements[selector])
			.filter((sample): sample is MotionElementSample =>
				Boolean(sample?.present),
			);
		for (const ghost of present) {
			if (ghost.opacity > 0.02 || ghost.width < 24 || ghost.height < 8) {
				continue;
			}
			// Check whether a visible sibling sits horizontally beside this invisible box
			// without overlapping it (creating an asymmetric floating gap).
			const visibleHorizontalNeighbor = present.find((other) => {
				if (other.selector === ghost.selector) return false;
				if (other.opacity < 0.2 || other.width < 16) return false;
				const verticallyAligned =
					other.y < ghost.y + ghost.height &&
					other.y + other.height > ghost.y;
				if (!verticallyAligned) return false;
				const horizontallyDisjoint =
					other.x >= ghost.x + ghost.width - 2 ||
					ghost.x >= other.x + other.width - 2;
				return horizontallyDisjoint;
			});
			if (!visibleHorizontalNeighbor) continue;
			glitches.push({
				kind: "orphan-ghost",
				severity: "error",
				tMs: round1(frame.tMs),
				step,
				selector: ghost.selector,
				summary: `Invisible box (${round1(ghost.width)}px wide) leaves gap beside ${visibleHorizontalNeighbor.selector}`,
				detail: `When step "${step}" settles, ${ghost.selector} sits at opacity 0 while still reserving ${round1(ghost.width)}px next to visible ${visibleHorizontalNeighbor.selector} (x=${round1(visibleHorizontalNeighbor.x)}), creating an asymmetric dead gap.`,
			});
		}
	}
	return glitches;
}

function collectSampleAnimationIssues(
	frame: MotionFrame,
	selector: string,
	sample: MotionElementSample,
	reducedMotion: boolean,
	reportedNonComposited: Set<string>,
	reportedReduced: Set<string>,
): MotionGlitch[] {
	const found: MotionGlitch[] = [];
	for (const anim of sample.animations) {
		if (anim.playState !== "running") continue;
		for (const prop of anim.properties) {
			if (
				NON_COMPOSITED_PROPERTIES.has(prop) &&
				!reportedNonComposited.has(`${selector}:${prop}`)
			) {
				reportedNonComposited.add(`${selector}:${prop}`);
				found.push({
					kind: "non-composited-animation",
					severity: "error",
					tMs: round1(frame.tMs),
					step: frame.step,
					selector,
					summary: `Animates layout property "${prop}"`,
					detail: `At t=${round1(frame.tMs)}ms (${frame.step}), ${selector} runs "${anim.name}" animating non-composited property "${prop}". Prefer transform/opacity/clip-path.`,
				});
			}
			const reducedKey = `${selector}:${anim.name}:${prop}`;
			if (
				reducedMotion &&
				KINETIC_PROPERTIES.has(prop) &&
				!reportedReduced.has(reducedKey)
			) {
				reportedReduced.add(reducedKey);
				found.push({
					kind: "reduced-motion-sweep",
					severity: "error",
					tMs: round1(frame.tMs),
					step: frame.step,
					selector,
					summary: `Kinetic "${prop}" animation still running under reduced motion`,
					detail: `Under prefers-reduced-motion: reduce, ${selector} still ran "${anim.name}" on "${prop}" at t=${round1(frame.tMs)}ms (${frame.step}).`,
				});
			}
		}
	}
	return found;
}

function detectAnimationPolicyIssues(
	frames: readonly MotionFrame[],
	selectors: readonly string[],
	reducedMotion: boolean,
): MotionGlitch[] {
	const glitches: MotionGlitch[] = [];
	const reportedNonComposited = new Set<string>();
	const reportedReduced = new Set<string>();

	for (const frame of frames) {
		for (const selector of selectors) {
			const sample = frame.elements[selector];
			if (!sample?.present) continue;
			glitches.push(
				...collectSampleAnimationIssues(
					frame,
					selector,
					sample,
					reducedMotion,
					reportedNonComposited,
					reportedReduced,
				),
			);
		}
	}
	return glitches;
}

function isOpacityReversal(
	a: MotionElementSample | undefined,
	b: MotionElementSample | undefined,
	c: MotionElementSample | undefined,
): boolean {
	if (!a?.present || !b?.present || !c?.present) return false;
	const d1 = b.opacity - a.opacity;
	const d2 = c.opacity - b.opacity;
	return (
		Math.abs(d1) > 0.25 &&
		Math.abs(d2) > 0.25 &&
		Math.sign(d1) !== Math.sign(d2)
	);
}

function detectFlicker(
	frames: readonly MotionFrame[],
	selectors: readonly string[],
): MotionGlitch[] {
	const glitches: MotionGlitch[] = [];
	const reported = new Set<string>();
	for (const selector of selectors) {
		for (let i = 2; i < frames.length; i += 1) {
			const f0 = frames[i - 2];
			const f1 = frames[i - 1];
			const f2 = frames[i];
			if (!f0 || !f1 || !f2) continue;
			if (
				f0.step !== f1.step ||
				f1.step !== f2.step ||
				f2.tMs - f0.tMs > 150
			) {
				continue;
			}
			const a = f0.elements[selector];
			const b = f1.elements[selector];
			const c = f2.elements[selector];
			if (!isOpacityReversal(a, b, c)) continue;
			const key = `${f2.step}:${selector}`;
			if (reported.has(key)) continue;
			reported.add(key);
			glitches.push({
				kind: "flicker",
				severity: "warn",
				tMs: round1(f2.tMs),
				step: f2.step,
				selector,
				summary: `Opacity flickered (${round1(a?.opacity ?? 0)} -> ${round1(b?.opacity ?? 0)} -> ${round1(c?.opacity ?? 0)})`,
				detail: `Within ${round1(f2.tMs - f0.tMs)}ms during "${f2.step}", ${selector} reversed opacity sharply.`,
			});
		}
	}
	return glitches;
}

/** Runs all motion glitch detectors over a captured per-frame trace. */
export function analyzeMotionTrace(
	frames: readonly MotionFrame[],
	config: MotionRuleConfig,
): MotionAuditResult {
	const allowPop = new Set(config.allowPopSelectors ?? []);
	const ignoreJitter = new Set(config.ignoreJitterSelectors ?? []);
	const anchors = config.anchorSelectors ?? [];

	const anchorResult = detectAnchorShifts(frames, anchors);
	const jitterResult = detectSiblingJitter(
		frames,
		config.watchSelectors,
		ignoreJitter,
	);
	const glitches: MotionGlitch[] = [
		...detectGhostSwaps(frames, config.watchSelectors),
		...detectAbruptPops(frames, config.watchSelectors, allowPop),
		...anchorResult.glitches,
		...jitterResult.glitches,
		...detectOrphanGhosts(frames, config.watchSelectors),
		...detectAnimationPolicyIssues(
			frames,
			config.watchSelectors,
			config.reducedMotion ?? false,
		),
		...detectFlicker(frames, config.watchSelectors),
	].sort((left, right) => left.tMs - right.tMs);

	const errors = glitches.filter((item) => item.severity === "error").length;
	const warnings = glitches.filter((item) => item.severity === "warn").length;
	const firstT = frames[0]?.tMs ?? 0;
	const lastT = frames[frames.length - 1]?.tMs ?? firstT;

	return {
		frameCount: frames.length,
		durationMs: round1(lastT - firstT),
		glitches,
		errors,
		warnings,
		maxAnchorShiftPx: anchorResult.maxShiftPx,
		maxSiblingJitterPx: jitterResult.maxJitterPx,
	};
}
