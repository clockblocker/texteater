import type * as Dumrel from "dumrel/types";
import { type RefObject, useEffect } from "react";
import {
	type CapturedSelection,
	captureReaderSelection,
	isTranslateSelectionShortcut,
	selectionSpanKey,
} from "@/views/selection-gloss-geometry";
import type {
	ContextEntry,
	GlossState,
	TranslationEntry,
} from "@/views/selection-gloss-popovers";
import type { TranslationAnchor } from "@/views/sentence-styles";

const MAX_CACHE_ENTRIES = 200;

type CachedTranslationPayload = {
	readonly translations: readonly TranslationEntry[];
	readonly anchors: readonly TranslationAnchor[];
};

/** Session-scoped cache keyed by span, languages, active styles digest, and resolved words digest. */
export const sessionTranslationCache = new Map<
	string,
	CachedTranslationPayload
>();
/** Session-scoped cache so re-opening passage context for the same span & language is instant. */
export const sessionContextCache = new Map<string, ContextEntry>();

export type SentenceResolutionSnapshot = {
	readonly sentenceId: string;
	readonly segments: readonly {
		readonly index: number;
		readonly encountered: boolean;
		readonly familiar?: true;
		readonly attestationId?: string;
	}[];
};

export function resolvedDigestFor(
	sentenceIds: readonly string[],
	sentencesById: ReadonlyMap<string, SentenceResolutionSnapshot>,
): string {
	const parts: string[] = [];
	for (const sentenceId of sentenceIds) {
		const sentence = sentencesById.get(sentenceId);
		if (!sentence) continue;
		const markers: string[] = [];
		for (const seg of sentence.segments) {
			if (!seg.attestationId) continue;
			if (seg.encountered)
				markers.push(`e${seg.index}:${seg.attestationId}`);
			else if (seg.familiar)
				markers.push(`f${seg.index}:${seg.attestationId}`);
		}
		if (markers.length > 0)
			parts.push(`${sentenceId}=${markers.join(",")}`);
	}
	return parts.join(";");
}

export function translationCacheKeyOf(
	selection: CapturedSelection,
	languages: readonly Dumrel.TranslationLanguage[],
	stylesDigest: string,
	resolvedDigest: string,
): string {
	return `${selectionSpanKey(selection)}:${languages.join(",")}:s=${stylesDigest}:r=${resolvedDigest}`;
}

export function contextCacheKeyOf(
	selection: CapturedSelection,
	language: Dumrel.TranslationLanguage,
): string {
	return `${selectionSpanKey(selection)}:${language}`;
}

export function writeCache<V>(
	cache: Map<string, V>,
	key: string,
	value: V,
): void {
	if (cache.size >= MAX_CACHE_ENTRIES) {
		const oldest = cache.keys().next().value;
		if (oldest !== undefined) cache.delete(oldest);
	}
	cache.set(key, value);
}

/** Clears the in-memory session translation and context caches (used in tests). */
export function clearSelectionTranslationCache(): void {
	sessionTranslationCache.clear();
	sessionContextCache.clear();
}

/** Tracks reader text selection, Opt+T / Escape shortcuts, and outside-click dismissal. */
export function useSelectionGlossListeners({
	reader,
	gloss,
	pendingSelection,
	setPendingSelection,
	glossSpanKeyRef,
	glossRef,
	actionRef,
	dismiss,
	triggerTranslation,
}: {
	readonly reader: RefObject<HTMLElement | null>;
	readonly gloss: GlossState | null;
	readonly pendingSelection: CapturedSelection | null;
	readonly setPendingSelection: (
		next:
			| CapturedSelection
			| null
			| ((prev: CapturedSelection | null) => CapturedSelection | null),
	) => void;
	readonly glossSpanKeyRef: RefObject<string | null>;
	readonly glossRef: RefObject<HTMLDivElement | null>;
	readonly actionRef: RefObject<HTMLDivElement | null>;
	readonly dismiss: () => void;
	readonly triggerTranslation: (selection: CapturedSelection) => void;
}): void {
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- tracks non-collapsed text selections inside the reader to offer the floating action pill
	useEffect(() => {
		const syncSelection = () => {
			if (document.body.dataset.sentenceLiftOpen === "true") {
				setPendingSelection(null);
				return;
			}
			const root = reader.current;
			if (!root) {
				setPendingSelection(null);
				return;
			}
			const captured = captureReaderSelection(root);
			if (!captured) {
				setPendingSelection(null);
				return;
			}
			const nextKey = selectionSpanKey(captured);
			if (glossSpanKeyRef.current === nextKey) {
				setPendingSelection(null);
				return;
			}
			setPendingSelection((previous) =>
				previous &&
				selectionSpanKey(previous) === nextKey &&
				previous.range.startContainer.isConnected &&
				previous.range.endContainer.isConnected
					? previous
					: captured,
			);
		};
		const onPointerEnd = (event: Event) => {
			if (
				event.target instanceof Node &&
				(actionRef.current?.contains(event.target) ||
					glossRef.current?.contains(event.target))
			) {
				return;
			}
			syncSelection();
		};
		document.addEventListener("selectionchange", syncSelection);
		window.addEventListener("pointerup", onPointerEnd, { capture: true });
		window.addEventListener("touchend", onPointerEnd, { capture: true });
		return () => {
			document.removeEventListener("selectionchange", syncSelection);
			window.removeEventListener("pointerup", onPointerEnd, {
				capture: true,
			});
			window.removeEventListener("touchend", onPointerEnd, {
				capture: true,
			});
		};
	}, [actionRef, glossRef, glossSpanKeyRef, reader, setPendingSelection]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches window capture-phase keydown listener for Opt+T and Escape
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				if (gloss !== null) {
					event.preventDefault();
					event.stopImmediatePropagation();
					dismiss();
					return;
				}
				if (pendingSelection !== null) {
					event.preventDefault();
					event.stopImmediatePropagation();
					setPendingSelection(null);
					return;
				}
			}
			if (!isTranslateSelectionShortcut(event)) return;
			const root = reader.current;
			if (!root) return;
			const captured = captureReaderSelection(root);
			if (!captured) return;
			event.preventDefault();
			event.stopPropagation();
			triggerTranslation(captured);
		};
		window.addEventListener("keydown", onKeyDown, { capture: true });
		return () =>
			window.removeEventListener("keydown", onKeyDown, { capture: true });
	}, [
		dismiss,
		gloss,
		pendingSelection,
		reader,
		setPendingSelection,
		triggerTranslation,
	]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches window capture-phase pointerdown listener to dismiss the gloss or action pill on outside click
	useEffect(() => {
		if (!gloss && !pendingSelection) return;
		const onPointerDown = (event: PointerEvent) => {
			const target = event.target;
			if (
				target instanceof Node &&
				(glossRef.current?.contains(target) ||
					actionRef.current?.contains(target))
			)
				return;
			if (gloss) dismiss();
			if (pendingSelection) setPendingSelection(null);
		};
		window.addEventListener("pointerdown", onPointerDown, {
			capture: true,
		});
		return () =>
			window.removeEventListener("pointerdown", onPointerDown, {
				capture: true,
			});
	}, [
		actionRef,
		dismiss,
		gloss,
		glossRef,
		pendingSelection,
		setPendingSelection,
	]);
}
