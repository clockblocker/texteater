import type * as React from "react";

import { cn } from "../utils";
import { type LinkTone, linkToneClasses } from "./link-tone";

/* Consistent typography and neutral 1.5px pseudo-rail across Card and Sheet;
   inline-start indent shifts discretely between 0.875rem (Card) and 1.75rem
   (Sheet) via `--note-quote-indent` in `note-surface.css`. Quoted prose sits in
   calm `--ink-muted` (warming to `--ink-soft` on quote hover/focus) while
   attested hit words lift cleanly to `text-ink font-[550]` with zero resting
   underline, revealing a crisp 1px `decoration-link/55` underline on hover/focus. */
const passage =
	"max-w-[38rem] py-0.5 text-start leading-[1.55] font-[430] text-pretty transition-colors duration-150 motion-reduce:transition-none [&_[data-slot=reader-segment]]:font-[550] [&_[data-slot=reader-segment]]:text-ink [&_[data-slot=reader-segment]]:decoration-1 [&_[data-slot=reader-segment]]:decoration-link/55 [&_[data-slot=reader-segment]]:underline-offset-[0.22em] [&_[data-slot=reader-segment]]:[text-decoration-skip-ink:auto]";

interface QuoteProps extends React.ComponentProps<"blockquote"> {
	readonly tone?: LinkTone;
	readonly onFollow?: () => void;
	readonly followLabel?: string;
}

/**
 * A quoted passage from a source Text. The passage itself is ordinary,
 * selectable text; the words that form the occurrence are rendered inside
 * it as `ReaderSegment` links styled with the same coloured text and solid
 * underline as selected words in reader prose, and the quote rail lights up
 * while one of them is hovered (on fine-pointer devices) or focused.
 *
 * With `onFollow`, the quote as a whole leads where its members lead: the
 * rail and the empty space around the passage hover and click like a member
 * (lighting the rail with zero background wash), so the reader need not aim
 * for a word. The passage stays on top of that surface and keeps its
 * selection, which is why its plain runs must be elements, not bare text nodes.
 */
export function Quote({
	className,
	children,
	tone = "default",
	onFollow,
	followLabel = "Open in the source Text",
	...props
}: QuoteProps) {
	if (!onFollow) {
		return (
			<blockquote
				data-slot="quote"
				data-quote-static=""
				className={cn(linkToneClasses[tone], "m-0", passage, className)}
				{...props}
			>
				{children}
			</blockquote>
		);
	}
	return (
		<blockquote
			data-slot="quote"
			className={cn(linkToneClasses[tone], "relative m-0", className)}
			{...props}
		>
			{/* Pointer-only: the members already give keyboard and assistive
			    users the same destination, so this adds no tab stop. */}
			<button
				data-slot="quote-surface"
				type="button"
				tabIndex={-1}
				aria-hidden
				title={followLabel}
				className="absolute inset-0 cursor-pointer appearance-none rounded-e-md border-0 bg-transparent p-0"
				onClick={(event) => {
					if (event.detail > 0) event.currentTarget.blur();
					onFollow();
				}}
			/>
			<p
				data-slot="quote-passage"
				className={cn(
					passage,
					"pointer-events-none relative m-0 [&>*]:pointer-events-auto",
				)}
			>
				{children}
			</p>
		</blockquote>
	);
}
