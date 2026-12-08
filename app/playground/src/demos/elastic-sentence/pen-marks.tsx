import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { type ArcGeometry, computeArcGeometry, type RectBox } from "./geometry";
import type { SyntaxArcSpec } from "./model";

type MeasuredArc = {
	readonly spec: SyntaxArcSpec;
	readonly geometry: ArcGeometry;
};

/**
 * Live measured SVG pen-mark layer drawn cleanly over a prose container.
 * Measures real token DOM boxes via ResizeObserver + layout pass; switches
 * gracefully to paired numbered pins whenever an arc wraps across two lines
 * on narrow 390px viewports.
 */
export function PenMarkOverlay({
	container,
	arcs,
	activeSlot,
	subtle,
	recomputeKey,
}: {
	readonly container: HTMLElement | null;
	readonly arcs: readonly SyntaxArcSpec[];
	readonly activeSlot: string | null;
	readonly subtle: boolean;
	readonly recomputeKey: string;
}) {
	const [measured, setMeasured] = useState<readonly MeasuredArc[]>([]);

	const remeasure = useCallback(() => {
		if (!container || arcs.length === 0) {
			setMeasured([]);
			return;
		}
		const origin = container.getBoundingClientRect();
		const boxOf = (slot: string): RectBox | null => {
			const el = container.querySelector<HTMLElement>(
				`[data-es-slot="${CSS.escape(slot)}"]`,
			);
			if (!el) return null;
			const rect = el.getBoundingClientRect();
			if (rect.width < 1 || rect.height < 1) return null;
			return {
				left: rect.left - origin.left,
				top: rect.top - origin.top,
				width: rect.width,
				height: rect.height,
			};
		};
		const next: MeasuredArc[] = [];
		for (const spec of arcs) {
			const from = boxOf(spec.fromSlot);
			const to = boxOf(spec.toSlot);
			if (!from || !to) continue;
			next.push({
				spec,
				geometry: computeArcGeometry(from, to, spec.placement),
			});
		}
		setMeasured(next);
	}, [container, arcs]);

	useLayoutEffect(() => {
		void recomputeKey;
		remeasure();
	}, [remeasure, recomputeKey]);

	useEffect(() => {
		if (!container) return;
		let frame = 0;
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(remeasure);
		};
		const observer = new ResizeObserver(schedule);
		observer.observe(container);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
		};
	}, [container, remeasure]);

	if (measured.length === 0) return null;

	return (
		<svg
			aria-hidden="true"
			className="pointer-events-none absolute inset-0 size-full overflow-visible"
		>
			{measured.map(({ spec, geometry }, idx) => {
				const emphasized =
					activeSlot === spec.fromSlot || activeSlot === spec.toSlot;
				const strokeOpacity = subtle ? 0.35 : emphasized ? 1 : 0.78;
				const strokeWidth = emphasized ? 2 : 1.5;

				if (geometry.wrapped) {
					const pin = String(idx + 1);
					return (
						<g key={spec.id} opacity={strokeOpacity}>
							<circle
								cx={geometry.fromX}
								cy={geometry.fromY - 6}
								r={7}
								fill="var(--paper)"
								stroke="var(--link)"
								strokeWidth={1.25}
							/>
							<text
								x={geometry.fromX}
								y={geometry.fromY - 3}
								textAnchor="middle"
								fill="var(--link)"
								fontSize={9}
								fontFamily="var(--font-mono)"
							>
								{pin}
							</text>
							<circle
								cx={geometry.toX}
								cy={geometry.toY - 6}
								r={7}
								fill="var(--paper)"
								stroke="var(--link)"
								strokeWidth={1.25}
							/>
							<text
								x={geometry.toX}
								y={geometry.toY - 3}
								textAnchor="middle"
								fill="var(--link)"
								fontSize={9}
								fontFamily="var(--font-mono)"
							>
								{pin}
							</text>
						</g>
					);
				}

				return (
					<g key={spec.id} opacity={strokeOpacity}>
						<path
							d={geometry.path}
							fill="none"
							stroke="var(--link)"
							strokeWidth={strokeWidth}
							strokeDasharray={
								spec.style === "dashed" ? "3 3" : undefined
							}
							strokeLinecap="round"
						/>
						{!subtle ? (
							<g
								transform={`translate(${geometry.labelX}, ${geometry.labelY})`}
							>
								<rect
									x={
										-Math.max(
											22,
											spec.label.length * 3.5 + 8,
										)
									}
									y={-8}
									width={Math.max(
										44,
										spec.label.length * 7 + 16,
									)}
									height={16}
									rx={8}
									fill="var(--paper)"
									stroke="var(--line-strong)"
									strokeWidth={1}
								/>
								<text
									x={0}
									y={3}
									textAnchor="middle"
									fill="var(--link)"
									fontSize={9.5}
									fontFamily="var(--font-mono)"
								>
									{spec.label}
								</text>
							</g>
						) : null}
					</g>
				);
			})}
		</svg>
	);
}
