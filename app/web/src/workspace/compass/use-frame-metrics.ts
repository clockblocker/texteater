import { isNarrow, type WritingDirection } from "compass";
import { type RefObject, useLayoutEffect, useState } from "react";
import { remPx } from "@/presentation/deck-geometry";

export type FrameMetrics = {
	readonly rem: number;
	readonly direction: WritingDirection;
	readonly narrow: boolean;
};

function directionOf(element: Element | null): WritingDirection {
	return element && getComputedStyle(element).direction === "rtl"
		? "rtl"
		: "ltr";
}

function viewportWidth(): number {
	return typeof window === "undefined" ? 0 : window.innerWidth;
}

function measureFrame(frame: HTMLElement | null): FrameMetrics {
	const rem = remPx();
	const direction = directionOf(frame);
	const frameWidth = frame?.getBoundingClientRect().width ?? 0;
	const viewport = viewportWidth();
	const effectiveWidth =
		frameWidth > 0 && viewport > 0
			? Math.min(frameWidth, viewport)
			: frameWidth > 0
				? frameWidth
				: viewport;
	return {
		rem,
		direction,
		narrow: effectiveWidth > 0 ? isNarrow(effectiveWidth, rem) : false,
	};
}

/**
 * Observes `[data-deck-frame]` for effective compact breakpoint (`narrow`),
 * root font size (`rem`), and writing direction (`ltr` / `rtl`). Resting Notes
 * are placed purely by container-relative CSS (web ADR 0012), so no per-Pane
 * pixel box map is ever kept in React state.
 */
export function useFrameMetrics(
	root: RefObject<HTMLElement | null>,
): FrameMetrics {
	const [metrics, setMetrics] = useState<FrameMetrics>(() => ({
		rem: remPx(),
		direction: "ltr",
		narrow: false,
	}));

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes ResizeObserver/window resize to keep narrow breakpoint and writing direction synced with frame DOM metrics
	useLayoutEffect(() => {
		const frame = root.current;
		if (!frame) return;
		const sync = () => {
			const next = measureFrame(frame);
			setMetrics((prev) =>
				prev.rem === next.rem &&
				prev.direction === next.direction &&
				prev.narrow === next.narrow
					? prev
					: next,
			);
		};
		sync();
		const observer =
			typeof ResizeObserver === "function"
				? new ResizeObserver(sync)
				: null;
		observer?.observe(frame);
		window.addEventListener("resize", sync);
		return () => {
			observer?.disconnect();
			window.removeEventListener("resize", sync);
		};
	}, [root]);

	return metrics;
}
