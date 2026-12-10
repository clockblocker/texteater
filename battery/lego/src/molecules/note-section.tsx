import type * as React from "react";
import { useId } from "react";

import { cn } from "../utils";
import { useNoteSurface } from "./note-surface";

/**
 * A titled block of a Note.
 *
 * Spacing between sections follows the enclosing discrete `NoteSurface`
 * (`"card"` or `"sheet"`). Pass `visibility="sheet"` for secondary sections
 * that render only in Sheet form (returning `null` on Card so hidden subtrees
 * and hooks never mount on Deck Cards).
 *
 * Generates a heading id and wires `aria-labelledby` automatically when a
 * visible label is present and no explicit `aria-label` / `aria-labelledby`
 * is passed. Pass `labelFor` with a control id when the block is a form
 * field so `<label>` is nested cleanly inside `<h2>`.
 */
interface NoteSectionProps extends React.ComponentProps<"section"> {
	readonly label: React.ReactNode;
	readonly labelFor?: string;
	readonly visibility?: "always" | "sheet";
	/** Marks a lower Card utility/grammar band separated by Editorial Index's single whisper hairline. */
	readonly cardBand?: "utility";
}

export function NoteSection({
	label,
	labelFor,
	visibility = "always",
	cardBand,
	className,
	children,
	"aria-label": ariaLabel,
	"aria-labelledby": ariaLabelledBy,
	...props
}: NoteSectionProps) {
	const { form } = useNoteSurface();
	const headingId = useId();
	if (visibility === "sheet" && form === "card") return null;
	const headless = label === "" || label === null || label === undefined;
	const resolvedLabelledBy =
		ariaLabelledBy ?? (!headless && !ariaLabel ? headingId : undefined);
	return (
		<section
			data-slot="note-section"
			data-visibility={visibility === "sheet" ? "sheet" : undefined}
			data-card-band={cardBand}
			data-headless={headless || undefined}
			aria-label={ariaLabel}
			aria-labelledby={resolvedLabelledBy}
			className={cn("min-w-0", className)}
			{...props}
		>
			<div data-slot="note-section-divider" aria-hidden="true" />
			{headless ? null : (
				<NoteSectionLabel id={headingId} htmlFor={labelFor}>
					{label}
				</NoteSectionLabel>
			)}
			{children}
		</section>
	);
}

/* Font size is owned in `@layer components` on `[data-slot="note-section-label"]`. */
const noteSectionLabelClassName =
	"block leading-4 font-medium tracking-[0.07em] text-ink-muted uppercase";

interface NoteSectionLabelProps
	extends React.HTMLAttributes<HTMLHeadingElement> {
	readonly htmlFor?: string;
}

/**
 * A section's micro-label. Always renders `<h2>` so landmark and heading
 * structure stay intact, nesting `<label htmlFor>` inside when `htmlFor`
 * names the control it titles.
 */
function NoteSectionLabel({
	children,
	className,
	htmlFor,
	...props
}: NoteSectionLabelProps) {
	return (
		<h2
			data-slot="note-section-label"
			className={cn(noteSectionLabelClassName, className)}
			{...props}
		>
			{htmlFor ? (
				<label htmlFor={htmlFor} className="block cursor-pointer">
					{children}
				</label>
			) : (
				children
			)}
		</h2>
	);
}
