import { animate, type MotionValue, useMotionValue } from "motion/react";
import { type RefObject, useLayoutEffect, useRef } from "react";
import type { motionOf, Spec, Tween } from "@/workspace/motion/motion-spec";
import type { Form } from "./subject";

type Transition = ReturnType<typeof motionOf>;

/**
 * The Heading and the Blocks sliding when a Card's place flips between
 * open and below with its form unchanged: they are laid out at their new
 * ends at once, then offset back to where they were and animated home on
 * `HEADING_EDGE`. A held Card, reduced motion or a zero-length edge
 * jumps.
 */
export function useHeadingEdgeSlide({
	section,
	form,
	below,
	held,
	reduce,
	HEADING_EDGE,
	transition,
}: {
	section: RefObject<HTMLElement | null>;
	form: Form;
	below: boolean;
	held: boolean;
	reduce: boolean;
	HEADING_EDGE: Tween;
	transition: (value: Spec) => Transition;
}): {
	headingOffset: MotionValue<number>;
	bodyOffset: MotionValue<number>;
} {
	const headingOffset = useMotionValue(0);
	const bodyOffset = useMotionValue(0);
	const previousPositions = useRef<{
		form: Form;
		below: boolean;
		heading: number;
		body: number;
	} | null>(null);
	useLayoutEffect(() => {
		const heading =
			section.current?.querySelector<HTMLElement>("[data-heading]");
		const body =
			section.current?.querySelector<HTMLElement>("[data-scroller]");
		if (!heading || !body) return;
		const previous = previousPositions.current;
		previousPositions.current = {
			form,
			below,
			heading: heading.offsetTop,
			body: body.offsetTop,
		};
		if (
			previous?.form === form &&
			previous.below !== below &&
			!held &&
			!reduce &&
			HEADING_EDGE.ms > 0
		) {
			headingOffset.set(
				headingOffset.get() + previous.heading - heading.offsetTop,
			);
			bodyOffset.set(bodyOffset.get() + previous.body - body.offsetTop);
			const controls = [
				animate(headingOffset, 0, transition(HEADING_EDGE)),
				animate(bodyOffset, 0, transition(HEADING_EDGE)),
			];
			return () => {
				for (const control of controls) control.stop();
			};
		}
		headingOffset.jump(0);
		bodyOffset.jump(0);
	}, [
		below,
		form,
		held,
		reduce,
		HEADING_EDGE,
		transition,
		headingOffset,
		bodyOffset,
		section,
	]);
	return { headingOffset, bodyOffset };
}
