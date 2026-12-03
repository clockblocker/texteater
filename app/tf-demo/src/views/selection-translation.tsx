import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useAction } from "convex/react";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { NoteTranslationList, NoteTranslationRow } from "lego";
import { CheckIcon, CopyIcon } from "lucide-react";
import {
	type ReactNode,
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { visitorErrorMessage } from "@/lib/visitor-error";
import type { Box } from "@/views/pen-strokes";
import {
	type CapturedSelection,
	captureReaderSelection,
	type GlossPlacement,
	isTranslateSelectionShortcut,
	placeSelectionGloss,
} from "@/views/selection-gloss-geometry";
import { api } from "../../convex/_generated/api";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../../shared/knowledge-preferences";

type TranslationEntry = {
	readonly language: Dumrel.TranslationLanguage;
	readonly translation: string;
};

type GlossState =
	| {
			readonly status: "Loading";
			readonly selection: CapturedSelection;
			readonly languages: readonly Dumrel.TranslationLanguage[];
	  }
	| {
			readonly status: "Translated";
			readonly selection: CapturedSelection;
			readonly translations: readonly TranslationEntry[];
	  }
	| {
			readonly status: "Error";
			readonly selection: CapturedSelection;
			readonly message: string;
	  };

const HIGHLIGHT_NAME = "tf-selection-gloss";
const MAX_CACHE_ENTRIES = 200;
const COPY_FEEDBACK_MS = 1200;

/** Session-scoped cache so re-translating the same span in the same reading session is instant. */
const sessionTranslationCache = new Map<string, readonly TranslationEntry[]>();

function cacheKeyOf(
	selection: CapturedSelection,
	languages: readonly Dumrel.TranslationLanguage[],
): string {
	return `${selection.startSentenceId}:${selection.startOffset}:${selection.endSentenceId}:${selection.endOffset}:${languages.join(",")}:${selection.selectedText}`;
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

function syncPinnedHighlight(range: Range | null): void {
	if (
		typeof CSS === "undefined" ||
		!("highlights" in CSS) ||
		typeof Highlight === "undefined"
	)
		return;
	if (!range) {
		CSS.highlights.delete(HIGHLIGHT_NAME);
		return;
	}
	try {
		CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(range));
	} catch {
		CSS.highlights.delete(HIGHLIGHT_NAME);
	}
}

const boxOf = ({ left, top, right, bottom }: Box): Box => ({
	left,
	top,
	right,
	bottom,
});

function measureDeckTop(reader: HTMLElement): number | null {
	const pane = reader.closest<HTMLElement>("[data-pane], [data-deck-pane]");
	const cards = pane?.querySelectorAll<HTMLElement>('[data-form="card"]');
	if (!cards || cards.length === 0) return null;
	let top = Number.POSITIVE_INFINITY;
	for (const card of cards) {
		const rect = card.getBoundingClientRect();
		if (rect.height > 0 && rect.top < top) top = rect.top;
	}
	return Number.isFinite(top) ? top : null;
}

/**
 * Contextual selection translation for a Scroll's reader: selecting any span
 * and pressing Opt+T / Alt+T mounts an anchored gloss card at 0 ms with bone
 * lines while Luna translates the span using surrounding sentences as context.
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
	return (
		<>
			{children}
			<SelectionGlossHost key={scrollId} reader={reader} />
		</>
	);
}

function SelectionGlossHost({
	reader,
}: {
	readonly reader: RefObject<HTMLElement | null>;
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
	const [copied, setCopied] = useState(false);
	const glossRef = useRef<HTMLDivElement>(null);
	const requestSeqRef = useRef(0);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
		syncPinnedHighlight(gloss?.selection.range ?? null);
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

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches window capture-phase keydown listener for Opt+T and Escape
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape" && gloss !== null) {
				event.preventDefault();
				event.stopImmediatePropagation();
				dismiss();
				return;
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
	}, [dismiss, gloss, reader, triggerTranslation]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches window capture-phase pointerdown listener to dismiss on outside click
	useEffect(() => {
		if (!gloss) return;
		const onPointerDown = (event: PointerEvent) => {
			if (
				event.target instanceof Node &&
				glossRef.current?.contains(event.target)
			)
				return;
			dismiss();
		};
		window.addEventListener("pointerdown", onPointerDown, {
			capture: true,
		});
		return () =>
			window.removeEventListener("pointerdown", onPointerDown, {
				capture: true,
			});
	}, [dismiss, gloss]);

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

	if (!gloss) return null;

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

function AnchoredGlossPopover({
	gloss,
	glossRef,
	reader,
	copied,
	onCopy,
}: {
	readonly gloss: GlossState;
	readonly glossRef: RefObject<HTMLDivElement | null>;
	readonly reader: RefObject<HTMLElement | null>;
	readonly copied: boolean;
	readonly onCopy: () => void;
}) {
	const [placement, setPlacement] = useState<GlossPlacement | null>(null);
	const estimatedBones = gloss.selection.selectedText.length > 55 ? 2 : 1;

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- measures Range client rects and tracks scroll/resize to anchor the portal popover
	useLayoutEffect(() => {
		const root = reader.current;
		const popover = glossRef.current;
		if (!root || !popover) return;

		const measure = () => {
			const rectList = Array.from(gloss.selection.range.getClientRects());
			const rawRects =
				rectList.length > 0
					? rectList.map(boxOf)
					: [boxOf(gloss.selection.range.getBoundingClientRect())];
			const scroller =
				root.closest<HTMLElement>("[data-scroller]") ?? root;
			const article = root.querySelector<HTMLElement>("article") ?? root;
			const popBox = popover.getBoundingClientRect();
			const glossSize = {
				width: popBox.width > 0 ? popBox.width : 260,
				height: popBox.height > 0 ? popBox.height : 48,
			};
			setPlacement(
				placeSelectionGloss({
					rawRects,
					scrollerRect: boxOf(scroller.getBoundingClientRect()),
					columnRect: boxOf(article.getBoundingClientRect()),
					deckTop: measureDeckTop(root),
					glossSize,
					viewportWidth: window.innerWidth || 1024,
					dir: gloss.selection.dir,
				}),
			);
		};

		measure();
		let frame = 0;
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(measure);
		};
		window.addEventListener("scroll", schedule, {
			capture: true,
			passive: true,
		});
		window.addEventListener("resize", schedule);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", schedule, { capture: true });
			window.removeEventListener("resize", schedule);
		};
	}, [gloss, glossRef, reader]);

	return createPortal(
		<div
			ref={glossRef}
			role={gloss.status === "Error" ? "alert" : "status"}
			aria-live="polite"
			aria-busy={gloss.status === "Loading" || undefined}
			data-slot="selection-gloss"
			data-state={gloss.status}
			data-placement={placement?.placement ?? "below"}
			style={
				placement
					? {
							left: `${placement.left}px`,
							top: `${placement.top}px`,
						}
					: {
							left: "-9999px",
							top: "-9999px",
							visibility: "hidden",
						}
			}
			className="fixed z-50 w-max max-w-[min(24rem,calc(100vw-1.5rem))] rounded-xl border border-[var(--border-card-rest)] bg-paper-elevated py-2.5 ps-3.5 pe-2.5 text-ink shadow-[var(--shadow-gloss)]"
		>
			{placement ? (
				<span
					aria-hidden="true"
					style={{ left: `${placement.caretLeft}px` }}
					className={`pointer-events-none absolute size-[9px] rounded-tl-[2px] border-s border-t border-[var(--border-card-rest)] bg-paper-elevated ${
						placement.placement === "above"
							? "-bottom-[5px] rotate-[225deg]"
							: "-top-[5px] rotate-45"
					}`}
				/>
			) : null}

			{gloss.status === "Loading" ? (
				<NoteTranslationList className="grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1.5">
					{gloss.languages.map((language) => (
						<NoteTranslationRow key={language} language={language}>
							<span className="flex min-w-[12.5rem] flex-col gap-1.5 py-0.5 pe-1">
								<span className="bone-sheen block h-2.5 w-[92%] rounded bg-skeleton" />
								{estimatedBones > 1 ? (
									<span className="bone-sheen block h-2.5 w-[64%] rounded bg-skeleton" />
								) : null}
							</span>
						</NoteTranslationRow>
					))}
				</NoteTranslationList>
			) : gloss.status === "Translated" ? (
				<div className="flex items-start gap-2.5">
					<NoteTranslationList className="min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1.5">
						{gloss.translations.map(({ language, translation }) => (
							<NoteTranslationRow
								key={language}
								language={language}
							>
								<span className="note-arrival block text-[0.9375rem] leading-[1.45] font-[430] text-pretty text-ink">
									{translation}
								</span>
							</NoteTranslationRow>
						))}
					</NoteTranslationList>
					<button
						type="button"
						data-slot="selection-gloss-copy"
						onClick={onCopy}
						aria-label={copied ? "Copied" : "Copy translation"}
						title={copied ? "Copied" : "Copy translation"}
						className={`relative -mt-0.5 grid size-6 shrink-0 place-items-center rounded-md transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-2 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.96] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&_svg]:size-3.5 [&_svg]:stroke-[1.65] ${
							copied ? "text-gender-neuter" : "text-ink-faint"
						}`}
					>
						{copied ? (
							<CheckIcon aria-hidden="true" />
						) : (
							<CopyIcon aria-hidden="true" />
						)}
					</button>
				</div>
			) : (
				<p className="pe-1 text-xs leading-snug text-destructive">
					{gloss.message}
				</p>
			)}
		</div>,
		document.body,
	);
}
