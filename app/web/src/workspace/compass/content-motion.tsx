import { motion } from "motion/react";
import type { ContentDrawing } from "@/presentation/presentation-content";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { Form } from "./subject";

/**
 * How the Compass draws a Presentation's Heading row: animates a settled
 * Cover's Heading row height when scrolling folds or unfolds it
 * (`HEADING_RESIZE`), and skips Motion wrappers on Grounds where the Heading
 * row stays permanently collapsed.
 */
export function useContentMotion({
	form,
}: {
	readonly form: Form;
}): ContentDrawing {
	const { transition, INSTANT, HEADING_RESIZE } = useDeckMotion();
	const reduce = useDeckReducedMotion();
	const rowSpec = reduce ? transition(INSTANT) : transition(HEADING_RESIZE);
	const isSheet = form === "sheet";

	return {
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
				/>
			);
		},
	};
}
