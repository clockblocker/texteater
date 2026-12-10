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
import { useInspectionEnabled } from "@/hooks/use-inspection-enabled";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { AnchoredContextPopover } from "@/views/selection-context-popover";
import {
	type CapturedSelection,
	captureReaderSelection,
	captureSentenceElement,
	selectionSpanKey,
} from "@/views/selection-gloss-geometry";
import {
	AnchoredGlossPopover,
	type ContextEntry,
	type GlossState,
	SelectionActionPill,
} from "@/views/selection-gloss-popovers";
import {
	contextCacheKeyOf,
	resolvedDigestFor,
	type SentenceResolutionSnapshot,
	sessionContextCache,
	sessionTranslationCache,
	translationCacheKeyOf,
	useSelectionGlossListeners,
	writeCache,
} from "@/views/selection-translation-cache";
import {
	type TranslationAnchor,
	useScrollSentenceStyles,
} from "@/views/sentence-styles";
import { api } from "../../convex/_generated/api";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../shared/knowledge-preferences";
import type { TextStyleKind } from "../../shared/sentence-decorations";
import { stripTranslationMarkup } from "../../shared/translation-markup";

export { clearSelectionTranslationCache } from "@/views/selection-translation-cache";

const COPY_FEEDBACK_MS = 1200;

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

/** Imperatively opens passage context for a full `[data-sentence]` element using the live SelectionTranslation host. */
export function useSentenceContextProvider():
	| ((sentenceEl: HTMLElement) => void)
	| null {
	return useContext(SentenceGlossActionsContext)?.provideContext ?? null;
}

/**
 * Contextual selection translation & passage context for a Scroll's reader:
 * selecting any span offers a floating "Translate | Context | B I" pill (or
 * pressing Opt+T / Alt+T for translation, Cmd+B / Cmd+I for styling) that
 * mounts an anchored card at 0 ms with bone lines while Luna responds.
 */
export function SelectionTranslation({
	scrollId,
	reader,
	sentences,
	onGlossOpenChange,
	onOpenGuide,
	children,
}: {
	readonly scrollId: string;
	readonly reader: RefObject<HTMLElement | null>;
	readonly sentences?: readonly SentenceResolutionSnapshot[];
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
				sentences={sentences}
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
	sentences,
	onGlossOpenChange,
	onOpenGuide,
	translateSentenceRef,
	contextSentenceRef,
}: {
	readonly reader: RefObject<HTMLElement | null>;
	readonly sentences?: readonly SentenceResolutionSnapshot[];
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
	const inspect = useInspectionEnabled();
	const sentenceStylesHost = useScrollSentenceStyles();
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

	const sentencesById = useMemo(
		() =>
			new Map(
				(sentences ?? []).map((sentence) => [
					sentence.sentenceId,
					sentence,
				]),
			),
		[sentences],
	);

	const [gloss, setGloss] = useState<GlossState | null>(null);
	const [pendingSelection, setPendingSelection] =
		useState<CapturedSelection | null>(null);
	const [copied, setCopied] = useState(false);
	const [pinnedAnchorId, setPinnedAnchorId] = useState<string | null>(null);
	const glossRef = useRef<HTMLDivElement>(null);
	const actionRef = useRef<HTMLDivElement>(null);
	const requestSeqRef = useRef(0);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const glossSpanKeyRef = useRef<string | null>(null);
	glossSpanKeyRef.current = gloss ? selectionSpanKey(gloss.selection) : null;
	const glossOpenRef = useRef(false);
	const onGlossOpenChangeRef = useRef(onGlossOpenChange);
	onGlossOpenChangeRef.current = onGlossOpenChange;
	const sentenceStylesRef = useRef(sentenceStylesHost);
	sentenceStylesRef.current = sentenceStylesHost;

	const notifyGlossOpen = useCallback((open: boolean) => {
		if (glossOpenRef.current === open) return;
		glossOpenRef.current = open;
		onGlossOpenChangeRef.current?.(open);
	}, []);

	const dismiss = useCallback(() => {
		requestSeqRef.current += 1;
		setGloss(null);
		setCopied(false);
		setPinnedAnchorId(null);
		sentenceStylesRef.current?.setOpenAnchors([]);
		notifyGlossOpen(false);
		if (copyTimerRef.current !== null) {
			clearTimeout(copyTimerRef.current);
			copyTimerRef.current = null;
		}
	}, [notifyGlossOpen]);

	// Publish active translation anchors to ScrollSentenceStyles for bidirectional hover/tap highlighting.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- synchronizes open translation popover anchors with ScrollSentenceStyles cross-highlight context
	useEffect(() => {
		const anchors =
			gloss?.kind === "Translation" && gloss.status === "Translated"
				? gloss.anchors
				: [];
		sentenceStylesRef.current?.setOpenAnchors(anchors);
		setPinnedAnchorId(null);
		return () => {
			sentenceStylesRef.current?.setOpenAnchors([]);
		};
	}, [gloss]);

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

			const sentenceIds =
				selection.sentenceSlices.length > 0
					? selection.sentenceSlices.map((slice) => slice.sentenceId)
					: [selection.startSentenceId];
			const stylesDigest =
				sentenceStylesRef.current?.styleDigestFor(sentenceIds) ?? "";
			const resolvedDigest = resolvedDigestFor(
				sentenceIds,
				sentencesById,
			);
			const key = translationCacheKeyOf(
				selection,
				enabledLanguages,
				stylesDigest,
				resolvedDigest,
			);
			const cached = sessionTranslationCache.get(key);
			if (cached) {
				setGloss({
					kind: "Translation",
					status: "Translated",
					selection,
					translations: cached.translations,
					anchors: cached.anchors,
				});
				return;
			}

			setGloss({
				kind: "Translation",
				status: "Loading",
				selection,
				languages: enabledLanguages,
			});

			const inspectRequestId = inspect ? crypto.randomUUID() : undefined;
			void translateAction({
				visitorId,
				startSentenceId: selection.startSentenceId,
				endSentenceId: selection.endSentenceId,
				startOffset: selection.startOffset,
				endOffset: selection.endOffset,
				selectedText: selection.selectedText,
				...(inspectRequestId === undefined
					? {}
					: { requestId: inspectRequestId, inspect: true }),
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
					const anchors: readonly TranslationAnchor[] = (
						result.anchors ?? []
					).map((anchor) => ({
						id: anchor.id,
						sentenceId: String(anchor.sentenceId),
						attestationId: String(anchor.attestationId),
						memberSegmentIndices: anchor.memberSegmentIndices,
						lemma: anchor.lemma,
						surface: anchor.surface,
					}));
					const actualLanguages = result.translations.map(
						(entry) => entry.language,
					);
					writeCache(
						sessionTranslationCache,
						translationCacheKeyOf(
							selection,
							actualLanguages,
							stylesDigest,
							resolvedDigest,
						),
						{
							translations: result.translations,
							anchors,
						},
					);
					setGloss({
						kind: "Translation",
						status: "Translated",
						selection,
						translations: result.translations,
						anchors,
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
		[
			enabledLanguages,
			inspect,
			notifyGlossOpen,
			sentencesById,
			translateAction,
			visitorId,
		],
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

			const inspectRequestId = inspect ? crypto.randomUUID() : undefined;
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
				...(inspectRequestId === undefined
					? {}
					: { requestId: inspectRequestId, inspect: true }),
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
		[contextAction, enabledLanguages, inspect, notifyGlossOpen, visitorId],
	);

	translateSentenceRef.current = (sentenceEl: HTMLElement) => {
		const captured = captureSentenceElement(sentenceEl);
		if (captured) triggerTranslation(captured);
	};

	contextSentenceRef.current = (sentenceEl: HTMLElement) => {
		const captured = captureSentenceElement(sentenceEl);
		if (captured) triggerContext(captured);
	};

	useSelectionGlossListeners({
		reader,
		gloss,
		pendingSelection,
		setPendingSelection,
		glossSpanKeyRef,
		glossRef,
		actionRef,
		dismiss,
		triggerTranslation,
	});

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
				gloss.translations
					.map((entry) => stripTranslationMarkup(entry.translation))
					.join("\n"),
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

	const handleToggleStylePill = useCallback(
		(fallbackSelection: CapturedSelection, style: TextStyleKind) => {
			const host = sentenceStylesRef.current;
			if (!host) return;
			const root = reader.current;
			const fresh = root ? captureReaderSelection(root) : null;
			host.toggleSelectionStyle(fresh ?? fallbackSelection, style);
		},
		[reader],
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

	const handleActivateAnchor = useCallback(
		(id: string | null) => {
			if (id !== null) {
				sentenceStylesRef.current?.setActiveAnchorId(id);
				return;
			}
			// Keep touch-pinned anchor active when hover leaves.
			sentenceStylesRef.current?.setActiveAnchorId(pinnedAnchorId);
		},
		[pinnedAnchorId],
	);

	const handleToggleAnchor = useCallback((id: string) => {
		setPinnedAnchorId((previous) => {
			const next = previous === id ? null : id;
			sentenceStylesRef.current?.setActiveAnchorId(next);
			return next;
		});
	}, []);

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
				activeAnchorId={sentenceStylesHost?.activeAnchorId ?? null}
				onActivateAnchor={handleActivateAnchor}
				onToggleAnchor={handleToggleAnchor}
			/>
		);
	}

	if (!pendingSelection) return null;

	const isBold =
		sentenceStylesHost?.isSelectionStyled(pendingSelection, "bold") ??
		false;
	const isItalic =
		sentenceStylesHost?.isSelectionStyled(pendingSelection, "italic") ??
		false;

	return (
		<SelectionActionPill
			selection={pendingSelection}
			actionRef={actionRef}
			reader={reader}
			onTranslate={handleTranslatePill}
			onContext={handleContextPill}
			isBold={isBold}
			isItalic={isItalic}
			onToggleStyle={
				sentenceStylesHost ? handleToggleStylePill : undefined
			}
		/>
	);
}
