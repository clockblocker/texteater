import type * as React from "react";
import { createContext, type ElementType, useContext } from "react";

import { cn } from "../utils";

/** Discrete presentation form for a Note surface. */
export type NoteSurfaceForm = "card" | "sheet";

export type NoteSurfaceState = {
	readonly form: NoteSurfaceForm;
	/**
	 * True when an enclosing host (such as `PresentationContent`) owns the
	 * surface attributes so nested `NoteFrame` elements inherit them directly.
	 */
	readonly managed: boolean;
};

const DEFAULT_SURFACE: NoteSurfaceState = {
	form: "sheet",
	managed: false,
};

const NoteSurfaceContext = createContext<NoteSurfaceState>(DEFAULT_SURFACE);

/** Reads the enclosing Note presentation surface state. */
export function useNoteSurface(): NoteSurfaceState {
	return useContext(NoteSurfaceContext);
}

/**
 * Provides Note surface state (`form`, `managed`) without emitting an extra
 * DOM wrapper. Used by hosts whose outer element already carries
 * `data-note-surface` and `data-density`.
 */
export function NoteSurfaceProvider({
	value,
	children,
}: {
	readonly value: NoteSurfaceState;
	readonly children: React.ReactNode;
}) {
	return (
		<NoteSurfaceContext.Provider value={value}>
			{children}
		</NoteSurfaceContext.Provider>
	);
}

interface NoteSurfaceProps extends React.ComponentProps<"div"> {
	readonly form?: NoteSurfaceForm;
	readonly managed?: boolean;
}

/**
 * Declares the discrete presentation surface (`"card"` | `"sheet"`) for all
 * Note molecules beneath it, setting `data-note-surface` and `data-density`.
 */
export function NoteSurface({
	form,
	managed = false,
	className,
	children,
	...props
}: NoteSurfaceProps) {
	const parent = useNoteSurface();
	const resolvedForm: NoteSurfaceForm = form ?? parent.form;

	return (
		<NoteSurfaceContext.Provider
			value={{
				form: resolvedForm,
				managed: managed || parent.managed,
			}}
		>
			<div
				data-note-surface={resolvedForm}
				data-density={
					resolvedForm === "card" ? "compact" : "comfortable"
				}
				className={cn("min-w-0", className)}
				{...props}
			>
				{children}
			</div>
		</NoteSurfaceContext.Provider>
	);
}

interface NoteFrameProps extends React.ComponentProps<"div"> {
	readonly form?: NoteSurfaceForm;
	/** True when a host renders the Heading row above this Body frame. */
	readonly underHeading?: boolean;
	readonly frameAs?: "article" | "div";
	readonly frameLabel?: string;
	readonly frameBusy?: boolean;
	readonly frameHidden?: boolean;
	readonly frameClassName?: string;
}

/**
 * The shared paper column framing a Note's blocks (loaded, resolving, or
 * skeleton). Inherits discrete Card vs Sheet typography and spacing from its
 * enclosing `NoteSurface`.
 */
export function NoteFrame({
	form,
	underHeading = false,
	frameAs = "article",
	frameLabel,
	frameBusy,
	frameHidden,
	frameClassName,
	className,
	children,
	...props
}: NoteFrameProps) {
	const FrameElement: ElementType = frameAs;
	return (
		<NoteSurface
			form={form}
			className={cn(
				"min-h-full bg-[var(--note-bg,var(--paper))] text-ink",
				className,
			)}
			{...props}
		>
			<FrameElement
				data-slot="note-frame"
				data-under-heading={underHeading || undefined}
				aria-label={frameLabel}
				aria-busy={frameBusy || undefined}
				aria-hidden={frameHidden || undefined}
				className={cn("mx-auto w-full max-w-note", frameClassName)}
			>
				{children}
			</FrameElement>
		</NoteSurface>
	);
}

/**
 * Renders `children` only when the enclosing `NoteSurface` matches `surface`
 * (`"card"` or `"sheet"`). Avoids mounting hidden subtrees or hooks on the
 * opposite surface.
 */
export function NoteSurfaceOnly({
	surface,
	children,
}: {
	readonly surface: NoteSurfaceForm;
	readonly children: React.ReactNode;
}) {
	const { form } = useNoteSurface();
	return form === surface ? children : null;
}
