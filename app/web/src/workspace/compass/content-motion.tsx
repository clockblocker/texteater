import { clampMorph } from "lego";
import { motion, useMotionValue } from "motion/react";
import { type CSSProperties, type RefObject, useLayoutEffect } from "react";
import type { ContentDrawing } from "@/presentation/presentation-content";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { Form } from "./subject";
import { useHeadingEdgeSlide } from "./use-note-box";

/**
 * How the Compass draws a Presentation's content: sets `--note-morph`
 * (`0` = Card, `1` = Sheet) on the surface and animates a settled Cover's
 * Heading row height when scrolling folds or unfolds it (`HEADING_RESIZE`).
 */
export function useContentMotion({
	section,
	form,
	below,
	held,
}: {
	/** The Note's element, which holds the Heading row and the scroller. */
	section: RefObject<HTMLElement | null>;
	form: Form;
	/** A Card folded below the open one: its Heading sits at its lower edge. */
	below: boolean;
	held: boolean;
}): ContentDrawing {
	const { transition, HEADING_EDGE, HEADING_RESIZE } = useDeckMotion();
	const reduce = useDeckReducedMotion();
	const targetMorph = clampMorph(form === "sheet" ? 1 : 0);
	const morphProgress = useMotionValue(targetMorph);

	useLayoutEffect(() => {
		morphProgress.jump(targetMorph);
	}, [morphProgress, targetMorph]);

	const rowSpec = reduce
		? transition(HEADING_EDGE)
		: transition(HEADING_RESIZE);
	const { headingOffset, bodyOffset } = useHeadingEdgeSlide({
		section,
		form,
		below,
		held,
		reduce,
		HEADING_EDGE,
		transition,
	});

	const isSheet = form === "sheet";
	return {
		surface: (dom) => (
			<motion.div
				{...dom}
				style={
					{
						...dom.style,
						"--note-morph": morphProgress,
					} as CSSProperties
				}
			/>
		),
		row: (dom, { face, heightRem, flexible }) => {
			/* Ground's Heading folds shut permanently; skip Motion wrappers to
			   avoid holding an idle animation layer on the Ground Sheet. */
			if (isSheet && face === null) {
				return (
					<div
						{...dom}
						style={{
							...dom.style,
							height: `${heightRem.toString()}rem`,
							minHeight: "0rem",
							opacity: 0,
						}}
					/>
				);
			}
			return (
				<motion.div
					{...dom}
					/* `initial={false}`: a Note mounts at its form's height; settled Cover
					   scroll-fold glides cleanly on `HEADING_RESIZE`, while unfolded Covers
					   allow 2-line headwords to expand cleanly past `heightRem` via `minHeight`. */
					initial={false}
					transition={rowSpec}
					animate={{
						height: flexible
							? "auto"
							: `${heightRem.toString()}rem`,
						minHeight: flexible
							? `${heightRem.toString()}rem`
							: "0rem",
						opacity: face ? 1 : 0,
					}}
					style={
						isSheet ? dom.style : { ...dom.style, y: headingOffset }
					}
				/>
			);
		},
		/* Sheets never slide along the Card heading-edge axis; rendering a
		   plain `<div>` avoids promoting the entire scrollable body into an
		   extra transform-composited layer. */
		scroller: (dom) =>
			isSheet ? (
				<div {...dom} />
			) : (
				<motion.div {...dom} style={{ ...dom.style, y: bodyOffset }} />
			),
		fade: (dom) => <div {...dom} />,
	};
}
