import { PenLineIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "../utils";

/**
 * Paper-integrated editorial margin note shared by Card and Sheet forms.
 *
 * Rests borderless beneath a whisper-thin top hairline beside a quiet pen
 * glyph, illuminating softly on fine-pointer hover and keyboard focus.
 */
export function NoteAnnotationField({
	className,
	rows = 1,
	value,
	defaultValue,
	...props
}: React.ComponentProps<"textarea">) {
	const empty =
		typeof value === "string"
			? value.trim() === ""
			: typeof defaultValue === "string"
				? defaultValue.trim() === ""
				: undefined;
	return (
		<div
			data-slot="note-annotation-well"
			data-empty={
				empty === undefined ? undefined : empty ? "true" : "false"
			}
			className="group flex max-w-[36rem] items-start gap-2 border-t border-hairline pt-3.5"
		>
			<PenLineIcon
				aria-hidden="true"
				className="mt-[0.3em] size-3.5 shrink-0 stroke-[1.75] text-ink-faint transition-colors duration-150 group-focus-within:text-ink-muted motion-reduce:transition-none"
			/>
			<textarea
				data-slot="note-annotation-field"
				data-empty={
					empty === undefined ? undefined : empty ? "true" : "false"
				}
				rows={rows}
				value={value}
				defaultValue={defaultValue}
				className={cn(
					"-mx-1.5 -my-1 block w-[calc(100%_+_0.75rem)] min-w-0 flex-1 resize-none overflow-hidden rounded-md border border-transparent bg-transparent px-1.5 py-1 text-base leading-[1.55] text-foreground outline-2 outline-transparent transition-[background-color,box-shadow] duration-150 ease-out placeholder:text-ink-placeholder focus-visible:bg-ink/[0.05] focus-visible:outline-2 focus-visible:outline-transparent focus-visible:ring-2 focus-visible:ring-link/50 disabled:opacity-60 sm:text-[inherit] pointer-coarse:text-[max(16px,1rem)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-ink/[0.04]",
					className,
				)}
				{...props}
			/>
		</div>
	);
}
