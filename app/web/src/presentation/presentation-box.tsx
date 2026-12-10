import type { ComponentPropsWithRef, ElementType } from "react";
import type { PresentationForm } from "./form";
import { boxClass, paperShadow } from "./skin";

/**
 * The paper surface of one Presentation: its skin in `form`, and nothing
 * about where it sits or how it moves. A host draws it as the element its
 * engine moves (`as`), and adds its own placement, handlers and motion:
 * the app's renderer as a `motion.article` placed in CSS against its
 * Pane, Deck interactions as one on its own px values, a gallery as a
 * plain element in the page's flow.
 */
type PresentationBoxOwnProps<T extends ElementType> = {
	/** The element the box is drawn as; an `article` unless a host names one. */
	readonly as?: T;
	readonly form: PresentationForm;
	/**
	 * How far the Card is lifted, 0 at rest to 1 in the hand: its shadow
	 * follows. A host that animates the lift passes its own `boxShadow`
	 * from `paperShadow` instead.
	 */
	readonly lift?: number;
	/** Distance behind the open front Card for folded Tails (`1..3+`). */
	readonly depth?: number;
	/** A hand can pick the Card up; off where nothing does, as in a gallery. */
	readonly liftable?: boolean;
};

type PresentationBoxProps<T extends ElementType = "article"> = {
	[K in keyof PresentationBoxOwnProps<T>]: PresentationBoxOwnProps<T>[K];
} & Omit<ComponentPropsWithRef<T>, keyof PresentationBoxOwnProps<T>>;

export function PresentationBox<T extends ElementType = "article">({
	as,
	form,
	lift = 0,
	depth = 1,
	liftable = true,
	className = "",
	style,
	...rest
}: PresentationBoxProps<T>) {
	const Element: ElementType = as ?? "article";
	const shadow = (style as { boxShadow?: unknown } | undefined)?.boxShadow;
	const isTail = form === "tail-above" || form === "tail-below";
	return (
		<Element
			data-presentation={form}
			data-tail-depth={
				isTail ? Math.min(3, Math.max(1, depth)) : undefined
			}
			{...rest}
			className={`${boxClass(form, liftable, depth)} ${className as string}`}
			style={
				shadow === undefined
					? { boxShadow: paperShadow(form, lift, depth), ...style }
					: style
			}
		/>
	);
}
