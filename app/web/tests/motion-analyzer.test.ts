import { expect, test } from "bun:test";
import {
	analyzeMotionTrace,
	type MotionElementSample,
	type MotionFrame,
} from "../tooling/motion-analyzer";

function sample(
	selector: string,
	overrides: Partial<MotionElementSample> = {},
): MotionElementSample {
	return {
		selector,
		slot: null,
		parentSelector: null,
		present: true,
		x: 0,
		y: 0,
		width: 160,
		height: 28,
		opacity: 1,
		transform: "none",
		visibility: "visible",
		text: "Passage clickable",
		iconSignature: "check-svg",
		animations: [],
		...overrides,
	};
}

test("detects ghost-swap when text or icon changes while fading out", () => {
	const frames: MotionFrame[] = [
		{
			tMs: 0,
			step: "retire",
			elements: {
				pill: sample("pill", {
					opacity: 1,
					text: "Passage clickable",
					iconSignature: "check",
				}),
			},
		},
		{
			tMs: 16,
			step: "retire",
			elements: {
				pill: sample("pill", {
					opacity: 0.85,
					text: "Make this passage clickable",
					iconSignature: "pointer",
				}),
			},
		},
		{
			tMs: 120,
			step: "retire",
			elements: {
				pill: sample("pill", {
					opacity: 0.05,
					text: "Make this passage clickable",
					iconSignature: "pointer",
				}),
			},
		},
	];

	const audit = analyzeMotionTrace(frames, { watchSelectors: ["pill"] });
	expect(audit.errors).toBe(1);
	expect(audit.glitches[0]?.kind).toBe("ghost-swap");
});

test("detects sibling-jitter when a stationary sibling jumps horizontally without content change", () => {
	const frames: MotionFrame[] = [
		{
			tMs: 0,
			step: "running",
			elements: {
				rail: sample("rail", { x: 200, width: 320, text: "" }),
			},
		},
		{
			tMs: 16,
			step: "running",
			elements: {
				rail: sample("rail", { x: 248, width: 272, text: "" }),
			},
		},
	];

	const audit = analyzeMotionTrace(frames, { watchSelectors: ["rail"] });
	expect(audit.errors).toBe(1);
	expect(audit.glitches[0]?.kind).toBe("sibling-jitter");
	expect(audit.maxSiblingJitterPx).toBe(48);
});

test("ignores elements animating their own transform during sibling-jitter check", () => {
	const frames: MotionFrame[] = [
		{
			tMs: 0,
			step: "running",
			elements: {
				sheen: sample("sheen", {
					x: 10,
					width: 100,
					text: "",
					animations: [
						{
							name: "tf-folio-sheen",
							properties: ["transform"],
							playState: "running",
							iterations: "Infinity",
						},
					],
				}),
			},
		},
		{
			tMs: 16,
			step: "running",
			elements: {
				sheen: sample("sheen", {
					x: 24,
					width: 100,
					text: "",
					animations: [
						{
							name: "tf-folio-sheen",
							properties: ["transform"],
							playState: "running",
							iterations: "Infinity",
						},
					],
				}),
			},
		},
	];

	const audit = analyzeMotionTrace(frames, { watchSelectors: ["sheen"] });
	expect(audit.errors).toBe(0);
});

test("detects layout-shift on anchors, orphan-ghost gaps, abrupt-pop, and reduced-motion sweeps", () => {
	const frames: MotionFrame[] = [
		{
			tMs: 0,
			step: "retire",
			elements: {
				prose: sample("prose", {
					x: 24,
					y: 100,
					width: 500,
					height: 120,
				}),
				pill: sample("pill", { x: 24, y: 40, width: 180, opacity: 1 }),
				rail: sample("rail", { x: 216, y: 54, width: 300, height: 1 }),
				fill: sample("fill", {
					x: 216,
					y: 54,
					width: 300,
					opacity: 0.8,
				}),
			},
		},
		{
			tMs: 32,
			step: "retire",
			elements: {
				prose: sample("prose", {
					x: 24,
					y: 64,
					width: 500,
					height: 120,
				}),
				pill: sample("pill", {
					x: 24,
					y: 40,
					width: 180,
					opacity: 0,
					animations: [
						{
							name: "transform",
							properties: ["transform"],
							playState: "running",
							iterations: 1,
						},
					],
				}),
				rail: sample("rail", { x: 216, y: 54, width: 300, height: 1 }),
				fill: sample("fill", { present: false, opacity: 0 }),
			},
		},
	];

	const audit = analyzeMotionTrace(frames, {
		watchSelectors: ["pill", "rail", "fill"],
		anchorSelectors: ["prose"],
		reducedMotion: true,
	});
	const kinds = new Set(audit.glitches.map((g) => g.kind));
	expect(kinds.has("layout-shift")).toBe(true);
	expect(kinds.has("orphan-ghost")).toBe(true);
	expect(kinds.has("abrupt-pop")).toBe(true);
	expect(kinds.has("reduced-motion-sweep")).toBe(true);
});

test("reports clean pass when retiring pill preserves label and full-width rail stays stationary", () => {
	const frames: MotionFrame[] = [
		{
			tMs: 0,
			step: "retire",
			elements: {
				prose: sample("prose", {
					x: 24,
					y: 100,
					width: 500,
					height: 120,
				}),
				rail: sample("rail", {
					x: 24,
					y: 54,
					width: 500,
					height: 1,
					text: "",
				}),
				controls: sample("controls", {
					x: 24,
					y: 40,
					width: 150,
					opacity: 1,
					text: "Passage clickable",
				}),
			},
		},
		{
			tMs: 120,
			step: "retire",
			elements: {
				prose: sample("prose", {
					x: 24,
					y: 100,
					width: 500,
					height: 120,
				}),
				rail: sample("rail", {
					x: 24,
					y: 54,
					width: 500,
					height: 1,
					text: "",
				}),
				controls: sample("controls", {
					x: 24,
					y: 40,
					width: 150,
					opacity: 0.4,
					text: "Passage clickable",
				}),
			},
		},
		{
			tMs: 210,
			step: "retire",
			elements: {
				prose: sample("prose", {
					x: 24,
					y: 100,
					width: 500,
					height: 120,
				}),
				rail: sample("rail", {
					x: 24,
					y: 54,
					width: 500,
					height: 1,
					text: "",
				}),
				controls: sample("controls", {
					x: 24,
					y: 40,
					width: 150,
					opacity: 0.1,
					text: "Passage clickable",
				}),
			},
		},
		{
			tMs: 240,
			step: "retire",
			elements: {
				prose: sample("prose", {
					x: 24,
					y: 100,
					width: 500,
					height: 120,
				}),
				rail: sample("rail", {
					x: 24,
					y: 54,
					width: 500,
					height: 1,
					text: "",
				}),
				controls: sample("controls", {
					x: 24,
					y: 40,
					width: 150,
					opacity: 0,
					text: "Passage clickable",
				}),
			},
		},
	];

	const audit = analyzeMotionTrace(frames, {
		watchSelectors: ["rail", "controls"],
		anchorSelectors: ["prose"],
	});
	expect(audit.errors).toBe(0);
	expect(audit.warnings).toBe(0);
	expect(audit.maxAnchorShiftPx).toBe(0);
	expect(audit.maxSiblingJitterPx).toBe(0);
});
