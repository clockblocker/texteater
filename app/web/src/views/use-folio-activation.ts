import {
	type RefObject,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	type FolioView,
	folioBySentence,
	folioOpenings,
} from "@/views/folio-request";

/**
 * Coordinates session-scoped Folio activation feedback inside a Scroll reader:
 * - retains activated Folios in `openings` so their confirmation beat and
 *   hairline retirement stay mounted with 0px vertical prose shift;
 * - briefly flags prose rows as awakened when a Folio completes;
 * - nudges the visible divider or reveals the floating rescue chip when a
 *   Learner taps an unprocessed Sentence.
 */
export function useFolioActivation(
	positioned:
		| readonly {
				readonly sentenceId: string;
				readonly position: number;
		  }[]
		| undefined,
	folios: readonly FolioView[] | undefined,
	readerRef: RefObject<HTMLDivElement | null>,
) {
	const [retainedFolioIds, setRetainedFolioIds] = useState<
		ReadonlySet<string>
	>(() => new Set());
	const [awakenedFolioIds, setAwakenedFolioIds] = useState<
		ReadonlySet<string>
	>(() => new Set());
	const [nudgedFolioId, setNudgedFolioId] = useState<string | null>(null);
	const [rescueFolioId, setRescueFolioId] = useState<string | null>(null);
	const awakenTimersRef = useRef(new Map<string, number>());
	const nudgeTimerRef = useRef<number | undefined>(undefined);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- clears pending folio visual-feedback timers on unmount
	useEffect(
		() => () => {
			for (const timer of awakenTimersRef.current.values()) {
				window.clearTimeout(timer);
			}
			awakenTimersRef.current.clear();
			if (nudgeTimerRef.current !== undefined) {
				window.clearTimeout(nudgeTimerRef.current);
			}
		},
		[],
	);

	const onActivateFolio = useCallback((folioId: string) => {
		setRetainedFolioIds((prev) => {
			if (prev.has(folioId)) return prev;
			const next = new Set(prev);
			next.add(folioId);
			return next;
		});
		setRescueFolioId((prev) => (prev === folioId ? null : prev));
	}, []);

	const onFolioAwakened = useCallback((folioId: string) => {
		setAwakenedFolioIds((prev) => {
			if (prev.has(folioId)) return prev;
			const next = new Set(prev);
			next.add(folioId);
			return next;
		});
		const existing = awakenTimersRef.current.get(folioId);
		if (existing !== undefined) window.clearTimeout(existing);
		awakenTimersRef.current.set(
			folioId,
			window.setTimeout(() => {
				awakenTimersRef.current.delete(folioId);
				setAwakenedFolioIds((prev) => {
					if (!prev.has(folioId)) return prev;
					const next = new Set(prev);
					next.delete(folioId);
					return next;
				});
			}, 300),
		);
	}, []);

	const openings = useMemo(
		() => folioOpenings(positioned ?? [], folios, retainedFolioIds),
		[positioned, folios, retainedFolioIds],
	);

	const sentenceFolioMap = useMemo(
		() => folioBySentence(positioned ?? [], folios),
		[positioned, folios],
	);

	const onUnprocessedSentenceTap = useCallback(
		(sentenceId: string) => {
			const folio = sentenceFolioMap.get(sentenceId);
			if (!folio || folio.state === "Processed") return;
			const divider = readerRef.current?.querySelector<HTMLElement>(
				`[data-folio-divider="${folio.folioId}"]`,
			);
			const scroller =
				readerRef.current?.closest<HTMLElement>("[data-scroller]");
			if (divider) {
				const rect = divider.getBoundingClientRect();
				const bounds = scroller
					? scroller.getBoundingClientRect()
					: { top: 0, bottom: window.innerHeight };
				const visible =
					rect.bottom > bounds.top + 16 &&
					rect.top < bounds.bottom - 16;
				if (visible) {
					setRescueFolioId(null);
					setNudgedFolioId(folio.folioId);
					if (nudgeTimerRef.current !== undefined) {
						window.clearTimeout(nudgeTimerRef.current);
					}
					nudgeTimerRef.current = window.setTimeout(() => {
						setNudgedFolioId(null);
					}, 320);
					return;
				}
			}
			setRescueFolioId(folio.folioId);
		},
		[readerRef, sentenceFolioMap],
	);

	const rescueFolio = useMemo(() => {
		if (!rescueFolioId || !folios) return null;
		const found = folios.find((item) => item.folioId === rescueFolioId);
		return found && found.state !== "Processed" ? found : null;
	}, [rescueFolioId, folios]);

	const dismissRescue = useCallback(() => setRescueFolioId(null), []);

	const isSentenceAwakened = useCallback(
		(sentenceId: string) => {
			const folio = sentenceFolioMap.get(sentenceId);
			return folio !== undefined && awakenedFolioIds.has(folio.folioId);
		},
		[awakenedFolioIds, sentenceFolioMap],
	);

	return {
		openings,
		nudgedFolioId,
		rescueFolio,
		onActivateFolio,
		onFolioAwakened,
		onUnprocessedSentenceTap,
		isSentenceAwakened,
		dismissRescue,
	} as const;
}
