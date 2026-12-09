import { LinkButton, NoteAnnotationField, NoteSection } from "lego";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { visitorErrorMessage } from "@/lib/visitor-error";

export type PersonalAnnotationEditorProps = {
	readonly value: string;
	readonly save: ((next: string) => Promise<void>) | null;
	readonly isSaving?: boolean;
	readonly error?: string | null;
	readonly sectionLabel?: string;
	readonly ariaLabel?: string;
	readonly placeholder?: string;
	readonly alwaysVisible?: boolean;
};

/**
 * Shared borderless marginalia note editor used on Reading Notes, Feature
 * Guide Sheets, and Grammar Category Hubs (ADR 0060). Saves on blur or
 * ⌘/Ctrl+Enter, restores on Escape, and auto-grows cleanly.
 */
export function PersonalAnnotationEditor({
	value,
	save: saveCallback,
	isSaving: externalSaving = false,
	error: externalError = null,
	sectionLabel = "",
	ariaLabel = "Margin note",
	placeholder = "Margin note — memory hook, nuance, or own example…",
	alwaysVisible = false,
}: PersonalAnnotationEditorProps) {
	const id = useId();
	const editor = useRef<HTMLTextAreaElement>(null);
	const [draftOverride, setDraftOverride] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const draft = draftOverride ?? value;
	const isEmpty = draft.trim() === "";
	const isSaving = saving || externalSaving;
	const errorMessage = error ?? externalError;
	const hasStatus = isSaving || Boolean(errorMessage);

	useLayoutEffect(() => {
		const element = editor.current;
		if (!element) return;
		const supportsFieldSizing =
			typeof CSS !== "undefined" &&
			typeof CSS.supports === "function" &&
			CSS.supports("field-sizing", "content");
		if (supportsFieldSizing) return;
		if (isEmpty) {
			element.style.height = "";
			return;
		}
		const fit = () => {
			element.style.height = "0px";
			element.style.height = `${element.scrollHeight}px`;
		};
		fit();
		/* Defer width-triggered refits until the container settles so Card <-> Sheet
		   morphing never thrashes layout at 60–120fps. */
		let width = element.clientWidth;
		let settleTimer: ReturnType<typeof setTimeout> | undefined;
		const observer = new ResizeObserver(() => {
			if (element.clientWidth === width) return;
			width = element.clientWidth;
			if (settleTimer !== undefined) clearTimeout(settleTimer);
			settleTimer = setTimeout(fit, 120);
		});
		observer.observe(element);
		return () => {
			if (settleTimer !== undefined) clearTimeout(settleTimer);
			observer.disconnect();
		};
	}, [draft, isEmpty]);

	async function commitSave() {
		if (!saveCallback || isSaving || draft === value) {
			return;
		}
		setSaving(true);
		setError(null);
		try {
			await saveCallback(draft);
			setDraftOverride(null);
		} catch (cause) {
			setError(
				visitorErrorMessage(
					cause,
					"Unable to save note. Check your connection and try again.",
				),
			);
		} finally {
			setSaving(false);
		}
	}

	const hasVisibleLabel = sectionLabel.length > 0;

	return (
		<NoteSection
			label={sectionLabel}
			labelFor={hasVisibleLabel ? id : undefined}
			aria-label={hasVisibleLabel ? undefined : ariaLabel}
			data-block-kind="personal-annotation"
			visibility={
				alwaysVisible || !isEmpty || hasStatus ? "always" : "sheet"
			}
			data-empty={isEmpty ? "true" : "false"}
		>
			{hasVisibleLabel ? null : (
				<label htmlFor={id} className="sr-only">
					{ariaLabel}
				</label>
			)}
			<NoteAnnotationField
				id={id}
				name="personal-annotation"
				ref={editor}
				value={draft}
				placeholder={placeholder}
				className="field-sizing-content"
				readOnly={!saveCallback}
				disabled={isSaving}
				onChange={(event) => setDraftOverride(event.target.value)}
				onBlur={() => void commitSave()}
				onKeyDown={(event) => {
					if (event.key === "Escape") {
						event.stopPropagation();
						setDraftOverride(null);
						setError(null);
					}
					if (
						event.key === "Enter" &&
						(event.metaKey || event.ctrlKey)
					) {
						event.preventDefault();
						void commitSave();
					}
				}}
				aria-invalid={Boolean(errorMessage) || undefined}
				aria-describedby={errorMessage ? `${id}-error` : undefined}
			/>
			<p
				role="status"
				className={isSaving ? "mt-2 text-xs text-ink-muted" : "sr-only"}
			>
				{isSaving ? "Saving…" : ""}
			</p>
			{errorMessage ? (
				<div
					id={`${id}-error`}
					role="alert"
					className="mt-2 flex flex-col items-start gap-1 text-sm text-destructive"
				>
					<p>{errorMessage}</p>
					<LinkButton onClick={() => void commitSave()}>
						Try again
					</LinkButton>
				</div>
			) : null}
		</NoteSection>
	);
}
