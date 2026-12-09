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
import { AnchoredContextPopover } from "@/views/selection-context-popover";
import {
	type CapturedSelection,
	captureReaderSelection,
	isTranslateSelectionShortcut,
	selectionSpanKey,
} from "@/views/selection-gloss-geometry";
import {
	AnchoredGlossPopover,
	type ContextEntry,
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
/** Session-scoped cache so re-opening Encyclopedia context for the same span & language is instant. */
const sessionContextCache = new Map<string, ContextEntry>();

function translationCacheKeyOf(
	selection: CapturedSelection,
	languages: readonly Dumrel.TranslationLanguage[],
): string {
	return `${selectionSpanKey(selection)}:${languages.join(",")}`;
}

function contextCacheKeyOf(
	selection: CapturedSelection,
	language: Dumrel.TranslationLanguage,
): string {
	return `${selectionSpanKey(selection)}:${language}`;
}

function writeCache<V>(cache: Map<string, V>, key: string, value: V): void {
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

function captureSentenceElement(
	sentenceEl: HTMLElement,
): CapturedSelection | null {
	const sentenceId = sentenceEl.dataset.sentence;
	const selectedText = (sentenceEl.textContent ?? "").trim();
	if (!sentenceId || selectedText.length === 0) return null;
	const range = document.createRange();
	range.selectNodeContents(sentenceEl);
	const dir =
		getComputedStyle(sentenceEl).direction === "rtl" ? "rtl" : "ltr";
	return {
		range,
		highlightRanges: [range],
		startSentenceId: sentenceId,
		endSentenceId: sentenceId,
		startOffset: 0,
		endOffset: selectedText.length,
		selectedText,
		dir,
	};
}

type SentenceGlossActions = {
	readonly translate: (sentenceEl: HTMLElement) => void;
	readonly provideContext: (sentenceEl: HTMLElement) => void;
};

const SentenceGlossActionsContext = createContext<SentenceGlossActions | null>(
	null,
);

/** Imperatively translates a full `[data-sentence]` element using the live SelectionTranslation host. */
export function useSentenceTranslator():
	| ((sentenceEl: HTMLElement) => void)
	| null {
	return useContext(SentenceGlossActionsContext)?.translate ?? null;
}

/** Imperatively opens Encyclopedia context for a full `[data-sentence]` element using the live SelectionTranslation host. */
export function useSentenceContextProvider():
	| ((sentenceEl: HTMLElement) => void)
	| null {
	return useContext(SentenceGlossActionsContext)?.provideContext ?? null;
}

/**
 * Contextual selection translation & Encyclopedia context for a Scroll's reader:
 * selecting any span offers a floating "Translate | Context" pill (or pressing
 * Opt+T / Alt+T for translation) that mounts an anchored card at 0 ms with bone
 * lines while Luna responds.
 */
export function SelectionTranslation({
	scrollId,
	reader,
	onGlossOpenChange,
	onOpenGuide,
	children,
}: {
	readonly scrollId: string;
	readonly reader: RefObject<HTMLElement | null>;
	readonly onGlossOpenChange?: (open: boolean) => void;
	readonly onOpenGuide?: (guideId: string) => void;
	readonly children: ReactNode;
}) {
	const translateSentenceRef = useRef<
		((sentenceEl: HTMLElement) => void) | null
	>(null);
	const contextSentenceRef = useRef<
		((sentenceEl: HTMLElement) => void) | null
	>(null);
	const actions = useMemo<SentenceGlossActions>(
		() => ({
			translate: (sentenceEl) =>
				translateSentenceRef.current?.(sentenceEl),
			provideContext: (sentenceEl) =>
				contextSentenceRef.current?.(sentenceEl),
		}),
		[],
	);
	return (
		<SentenceGlossActionsContext.Provider value={actions}>
			{children}
			<SelectionGlossHost
				key={scrollId}
				reader={reader}
				onGlossOpenChange={onGlossOpenChange}
				onOpenGuide={onOpenGuide}
				translateSentenceRef={translateSentenceRef}
				contextSentenceRef={contextSentenceRef}
			/>
		</SentenceGlossActionsContext.Provider>
	);
}

function SelectionGlossHost({
	reader,
	onGlossOpenChange,
	onOpenGuide,
	translateSentenceRef,
	contextSentenceRef,
}: {
	readonly reader: RefObject<HTMLElement | null>;
	readonly onGlossOpenChange?: (open: boolean) => void;
	readonly onOpenGuide?: (guideId: string) => void;
	readonly translateSentenceRef: RefObject<
		((sentenceEl: HTMLElement) => void) | null
	>;
	readonly contextSentenceRef: RefObject<
		((sentenceEl: HTMLElement) => void) | null
	>;
}) {
	const visitorId = useAnonymousVisitorId();
	const translateAction = useAction(
		api.selectionTranslationActions.translate,
	);
	const contextAction = useAction(
		api.selectionTranslationActions.provideContext,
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
	const glossOpenRef = useRef(false);
	const onGlossOpenChangeRef = useRef(onGlossOpenChange);
	onGlossOpenChangeRef.current = onGlossOpenChange;

	const notifyGlossOpen = useCallback((open: boolean) => {
		if (glossOpenRef.current === open) return;
		glossOpenRef.current = open;
		onGlossOpenChangeRef.current?.(open);
	}, []);

	const dismiss = useCallback(() => {
		requestSeqRef.current += 1;
		setGloss(null);
		setCopied(false);
		notifyGlossOpen(false);
		if (copyTimerRef.current !== null) {
			clearTimeout(copyTimerRef.current);
			copyTimerRef.current = null;
		}
	}, [notifyGlossOpen]);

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
			if (glossOpenRef.current) {
				glossOpenRef.current = false;
				onGlossOpenChangeRef.current?.(false);
			}
		},
		[],
	);

	const triggerTranslation = useCallback(
		(selection: CapturedSelection) => {
			setPendingSelection(null);
			notifyGlossOpen(true);
			const requestId = ++requestSeqRef.current;
			setCopied(false);
			const key = translationCacheKeyOf(selection, enabledLanguages);
			const cached = sessionTranslationCache.get(key);
			if (cached) {
				setGloss({
					kind: "Translation",
					status: "Translated",
					selection,
					translations: cached,
				});
				return;
			}

			setGloss({
				kind: "Translation",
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
							kind: "Translation",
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
						sessionTranslationCache,
						translationCacheKeyOf(selection, actualLanguages),
						result.translations,
					);
					setGloss({
						kind: "Translation",
						status: "Translated",
						selection,
						translations: result.translations,
					});
				})
				.catch((cause: unknown) => {
					if (requestSeqRef.current !== requestId) return;
					setGloss({
						kind: "Translation",
						status: "Error",
						selection,
						message: visitorErrorMessage(
							cause,
							"Translation could not be completed right now.",
						),
					});
				});
		},
		[enabledLanguages, notifyGlossOpen, translateAction, visitorId],
	);

	const triggerContext = useCallback(
		(
			selection: CapturedSelection,
			requestedLanguage?: Dumrel.TranslationLanguage,
			bypassGuideShortCircuit = false,
		) => {
			setPendingSelection(null);
			notifyGlossOpen(true);
			const requestId = ++requestSeqRef.current;
			setCopied(false);
			const language = requestedLanguage ?? enabledLanguages[0] ?? "en";
			const key = contextCacheKeyOf(selection, language);
			const cached = bypassGuideShortCircuit
				? undefined
				: sessionContextCache.get(key);
			if (cached) {
				setGloss({
					kind: "Context",
					status: "Provided",
					selection,
					entry: cached,
				});
				return;
			}

			setGloss({
				kind: "Context",
				status: "Loading",
				selection,
				language,
			});

			void contextAction({
				visitorId,
				startSentenceId: selection.startSentenceId,
				endSentenceId: selection.endSentenceId,
				startOffset: selection.startOffset,
				endOffset: selection.endOffset,
				selectedText: selection.selectedText,
				language,
				...(bypassGuideShortCircuit
					? { bypassGuideShortCircuit: true }
					: {}),
			})
				.then((result) => {
					if (requestSeqRef.current !== requestId) return;
					if (result.kind === "Rejected") {
						setGloss({
							kind: "Context",
							status: "Error",
							selection,
							language,
							message: result.message,
						});
						return;
					}
					const entry: ContextEntry =
						result.kind === "Nothing"
							? {
									kind: "Nothing",
									language: result.language,
									...(result.note === undefined
										? {}
										: { note: result.note }),
								}
							: {
									kind: "Context",
									language: result.language,
									difficulty: result.difficulty,
									subject: result.subject,
									body: result.body,
									...(result.aside === undefined
										? {}
										: { aside: result.aside }),
									...(result.guideId === undefined
										? {}
										: { guideId: result.guideId }),
								};
					if (!bypassGuideShortCircuit) {
						writeCache(
							sessionContextCache,
							contextCacheKeyOf(selection, result.language),
							entry,
						);
					}
					setGloss({
						kind: "Context",
						status: "Provided",
						selection,
						entry,
					});
				})
				.catch((cause: unknown) => {
					if (requestSeqRef.current !== requestId) return;
					setGloss({
						kind: "Context",
						status: "Error",
						selection,
						language,
						message: visitorErrorMessage(
							cause,
							"Context could not be retrieved right now.",
						),
					});
				});
		},
		[contextAction, enabledLanguages, notifyGlossOpen, visitorId],
	);

	translateSentenceRef.current = (sentenceEl: HTMLElement) => {
		const captured = captureSentenceElement(sentenceEl);
		if (captured) triggerTranslation(captured);
	};

	contextSentenceRef.current = (sentenceEl: HTMLElement) => {
		const captured = captureSentenceElement(sentenceEl);
		if (captured) triggerContext(captured);
	};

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

	const copyTextWithFeedback = useCallback((text: string) => {
		void navigator.clipboard?.writeText(text).catch(() => undefined);
		setCopied(true);
		if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
		copyTimerRef.current = setTimeout(() => {
			setCopied(false);
			copyTimerRef.current = null;
		}, COPY_FEEDBACK_MS);
	}, []);

	const handleCopy = useCallback(() => {
		if (!gloss) return;
		if (gloss.kind === "Translation" && gloss.status === "Translated") {
			copyTextWithFeedback(
				gloss.translations.map((entry) => entry.translation).join("\n"),
			);
			return;
		}
		if (
			gloss.kind === "Context" &&
			gloss.status === "Provided" &&
			gloss.entry.kind === "Context"
		) {
			const { subject, body, aside } = gloss.entry;
			const plain = (value: string) =>
				value.replace(/\*([^*\n]+)\*/g, "$1");
			copyTextWithFeedback(
				[
					plain(subject),
					plain(body),
					...(aside ? [plain(aside)] : []),
				].join("\n\n"),
			);
		}
	}, [copyTextWithFeedback, gloss]);

	const handleTranslatePill = useCallback(
		(fallbackSelection: CapturedSelection) => {
			const root = reader.current;
			const fresh = root ? captureReaderSelection(root) : null;
			triggerTranslation(fresh ?? fallbackSelection);
		},
		[reader, triggerTranslation],
	);

	const handleContextPill = useCallback(
		(fallbackSelection: CapturedSelection) => {
			const root = reader.current;
			const fresh = root ? captureReaderSelection(root) : null;
			triggerContext(fresh ?? fallbackSelection);
		},
		[reader, triggerContext],
	);

	const handleSelectContextLanguage = useCallback(
		(language: Dumrel.TranslationLanguage) => {
			if (gloss?.kind !== "Context") return;
			const currentLanguage =
				gloss.status === "Provided"
					? gloss.entry.language
					: gloss.language;
			if (currentLanguage === language && gloss.status !== "Error")
				return;
			triggerContext(gloss.selection, language);
		},
		[gloss, triggerContext],
	);

	if (gloss) {
		if (gloss.kind === "Context") {
			const activeLanguage =
				gloss.status === "Provided"
					? gloss.entry.language
					: gloss.language;
			return (
				<AnchoredContextPopover
					context={gloss}
					popoverRef={glossRef}
					reader={reader}
					availableLanguages={enabledLanguages}
					copied={copied}
					onCopy={handleCopy}
					onSelectLanguage={handleSelectContextLanguage}
					onOpenGuide={
						onOpenGuide
							? (guideId) => {
									dismiss();
									onOpenGuide(guideId);
								}
							: undefined
					}
					onAskCulturalContext={() =>
						triggerContext(gloss.selection, activeLanguage, true)
					}
				/>
			);
		}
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
			onContext={handleContextPill}
		/>
	);
}
