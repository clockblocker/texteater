import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useAction } from "convex/react";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import {
	createContext,
	type ReactNode,
	type RefObject,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { visitorErrorMessage } from "@/lib/visitor-error";
import {
	type CapturedSelection,
	captureReaderSelection,
	isTranslateSelectionShortcut,
	selectionSpanKey,
} from "@/views/selection-gloss-geometry";
import {
	AnchoredGlossPopover,
	type GlossState,
	SelectionActionPill,
	type TranslationEntry,
} from "@/views/selection-gloss-popovers";
import { api } from "../../convex/_generated/api";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../shared/knowledge-preferences";

const HIGHLIGHT_NAME = "tf-selection-gloss";
const MAX_CACHE_ENTRIES = 200;
const COPY_FEEDBACK_MS = 1200;

/** Session-scoped cache so re-translating the same span in the same reading session is instant. */
const sessionTranslationCache = new Map<string, readonly TranslationEntry[]>();

function cacheKeyOf(
	selection: CapturedSelection,
	languages: readonly Dumrel.TranslationLanguage[],
): string {
	return `${selectionSpanKey(selection)}:${languages.join(",")}`;
}

function writeCache(key: string, entries: readonly TranslationEntry[]): void {
	if (sessionTranslationCache.size >= MAX_CACHE_ENTRIES) {
		const oldest = sessionTranslationCache.keys().next().value;
		if (oldest !== undefined) sessionTranslationCache.delete(oldest);
	}
	sessionTranslationCache.set(key, entries);
}

/** Clears the in-memory session translation cache (used in tests). */
export function clearSelectionTranslationCache(): void {
	sessionTranslationCache.clear();
}

function syncPinnedHighlight(ranges: readonly Range[] | null): void {
	if (
		typeof CSS === "undefined" ||
		!("highlights" in CSS) ||
		typeof Highlight === "undefined"
	)
		return;
	if (!ranges || ranges.length === 0) {
		CSS.highlights.delete(HIGHLIGHT_NAME);
		return;
	}
	try {
		CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...ranges));
	} catch {
		CSS.highlights.delete(HIGHLIGHT_NAME);
	}
}

const SentenceTranslateContext = createContext<
	((sentenceEl: HTMLElement) => void) | null
>(null);

/** Imperatively translates a full `[data-sentence]` element using the live SelectionTranslation host. */
export function useSentenceTranslator():
	| ((sentenceEl: HTMLElement) => void)
	| null {
	return useContext(SentenceTranslateContext);
}

/**
 * Contextual selection translation for a Scroll's reader: selecting any span
 * offers a floating "Translate" pill (or pressing Opt+T / Alt+T) that mounts
 * an anchored gloss card at 0 ms with bone lines while Luna translates.
 */
export function SelectionTranslation({
	scrollId,
	reader,
	children,
}: {
	readonly scrollId: string;
	readonly reader: RefObject<HTMLElement | null>;
	readonly children: ReactNode;
}) {
	const translateSentenceRef = useRef<
		((sentenceEl: HTMLElement) => void) | null
	>(null);
	const translateSentence = useCallback((sentenceEl: HTMLElement) => {
		translateSentenceRef.current?.(sentenceEl);
	}, []);
	return (
		<SentenceTranslateContext.Provider value={translateSentence}>
			{children}
			<SelectionGlossHost
				key={scrollId}
				reader={reader}
				translateSentenceRef={translateSentenceRef}
			/>
		</SentenceTranslateContext.Provider>
	);
}

function SelectionGlossHost({
	reader,
	translateSentenceRef,
}: {
	readonly reader: RefObject<HTMLElement | null>;
	readonly translateSentenceRef: RefObject<
		((sentenceEl: HTMLElement) => void) | null
	>;
}) {
	const visitorId = useAnonymousVisitorId();
	const translateAction = useAction(
		api.selectionTranslationActions.translate,
	);
	const settingsQuery = useQuery(
		convexQuery(api.knowledgeSettings.get, { visitorId }),
	);
	const enabledLanguages =
		useMemo((): readonly Dumrel.TranslationLanguage[] => {
			const translations =
				settingsQuery.data?.translations ??
				DEFAULT_KNOWLEDGE_SETTINGS.translations;
			const active = translationLanguageValues.filter(
				(language) => translations[language],
			);
			return active.length > 0 ? active : ["en"];
		}, [settingsQuery.data?.translations]);

	const [gloss, setGloss] = useState<GlossState | null>(null);
	const [pendingSelection, setPendingSelection] =
		useState<CapturedSelection | null>(null);
	const [copied, setCopied] = useState(false);
	const glossRef = useRef<HTMLDivElement>(null);
	const actionRef = useRef<HTMLDivElement>(null);
	const requestSeqRef = useRef(0);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const glossSpanKeyRef = useRef<string | null>(null);
	glossSpanKeyRef.current = gloss ? selectionSpanKey(gloss.selection) : null;

	const dismiss = useCallback(() => {
		requestSeqRef.current += 1;
		setGloss(null);
		setCopied(false);
		if (copyTimerRef.current !== null) {
			clearTimeout(copyTimerRef.current);
			copyTimerRef.current = null;
		}
	}, []);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs the CSS Custom Highlight registry with the active gloss DOM Range
	useEffect(() => {
		syncPinnedHighlight(gloss?.selection.highlightRanges ?? null);
		return () => syncPinnedHighlight(null);
	}, [gloss?.selection.range]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- clears the copy-feedback timeout held until unmount
	useEffect(
		() => () => {
			if (copyTimerRef.current !== null) {
				clearTimeout(copyTimerRef.current);
				copyTimerRef.current = null;
			}
		},
		[],
	);

	const triggerTranslation = useCallback(
		(selection: CapturedSelection) => {
			setPendingSelection(null);
			const requestId = ++requestSeqRef.current;
			setCopied(false);
			const key = cacheKeyOf(selection, enabledLanguages);
			const cached = sessionTranslationCache.get(key);
			if (cached) {
				setGloss({
					status: "Translated",
					selection,
					translations: cached,
				});
				return;
			}

			setGloss({
				status: "Loading",
				selection,
				languages: enabledLanguages,
			});

			void translateAction({
				visitorId,
				startSentenceId: selection.startSentenceId,
				endSentenceId: selection.endSentenceId,
				startOffset: selection.startOffset,
				endOffset: selection.endOffset,
				selectedText: selection.selectedText,
			})
				.then((result) => {
					if (requestSeqRef.current !== requestId) return;
					if (result.kind === "Rejected") {
						setGloss({
							status: "Error",
							selection,
							message: result.message,
						});
						return;
					}
					const actualLanguages = result.translations.map(
						(entry) => entry.language,
					);
					writeCache(
						cacheKeyOf(selection, actualLanguages),
						result.translations,
					);
					setGloss({
						status: "Translated",
						selection,
						translations: result.translations,
					});
				})
				.catch((cause: unknown) => {
					if (requestSeqRef.current !== requestId) return;
					setGloss({
						status: "Error",
						selection,
						message: visitorErrorMessage(
							cause,
							"Translation could not be completed right now.",
						),
					});
				});
		},
		[enabledLanguages, translateAction, visitorId],
	);

	translateSentenceRef.current = (sentenceEl: HTMLElement) => {
		const sentenceId = sentenceEl.dataset.sentence;
		const selectedText = (sentenceEl.textContent ?? "").trim();
		if (!sentenceId || selectedText.length === 0) return;
		const range = document.createRange();
		range.selectNodeContents(sentenceEl);
		const dir =
			getComputedStyle(sentenceEl).direction === "rtl" ? "rtl" : "ltr";
		triggerTranslation({
			range,
			highlightRanges: [range],
			startSentenceId: sentenceId,
			endSentenceId: sentenceId,
			startOffset: 0,
			endOffset: selectedText.length,
			selectedText,
			dir,
		});
	};

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- tracks non-collapsed text selections inside the reader to offer the floating Translate pill
	useEffect(() => {
		const syncSelection = () => {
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
				previous && selectionSpanKey(previous) === nextKey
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
	}, [reader]);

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
	}, [dismiss, gloss, pendingSelection, reader, triggerTranslation]);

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
	}, [dismiss, gloss, pendingSelection]);

	const handleCopy = useCallback(() => {
		if (gloss?.status !== "Translated") return;
		const text = gloss.translations
			.map((entry) => entry.translation)
			.join("\n");
		void navigator.clipboard?.writeText(text).catch(() => undefined);
		setCopied(true);
		if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => {
			setCopied(false);
			copyTimerRef.current = null;
		}, COPY_FEEDBACK_MS);
	}, [gloss]);

	const handleTranslatePill = useCallback(
		(fallbackSelection: CapturedSelection) => {
			const root = reader.current;
			const fresh = root ? captureReaderSelection(root) : null;
			triggerTranslation(fresh ?? fallbackSelection);
		},
		[reader, triggerTranslation],
	);

	if (gloss) {
		return (
			<AnchoredGlossPopover
				gloss={gloss}
				glossRef={glossRef}
				reader={reader}
				copied={copied}
				onCopy={handleCopy}
			/>
		);
	}

	if (!pendingSelection) return null;

	return (
		<SelectionActionPill
			selection={pendingSelection}
			actionRef={actionRef}
			reader={reader}
			onTranslate={handleTranslatePill}
		/>
	);
}
