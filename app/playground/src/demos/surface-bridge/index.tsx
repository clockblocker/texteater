import { cn, ReaderSegment } from "lego";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	type FixtureText,
	type FixtureWord,
	langAttrs,
	wordsOf,
} from "@/fixtures";
import {
	DemoInspector,
	type InspectorAvoid,
	InspectorCheck,
	InspectorChoice,
	InspectorSection,
	InspectorTry,
	useDemoParam,
	useInspectorAvoid,
	usePlaygroundEnv,
} from "@/shell";
import { BridgeDeck } from "./deck";
import { groundEchoUnitIds, seededMetUnits } from "./logic";
import type { CardKind, DeckApproach, EncounterStage } from "./model";
import { type Box, type Placement, placeBeside, type Scene } from "./placement";
import { BridgeCoverSheet } from "./sheet";
import {
	bridgeEntries,
	bridgeStory,
	defaultUnitId,
	entryByUnit,
} from "./story";

const deckWidth = 372;
type Measured = Omit<Scene, "stack">;

const approachOptions: readonly {
	readonly value: DeckApproach;
	readonly label: string;
	readonly hint: string;
}[] = [
	{
		value: "compare",
		label: "Side by side",
		hint: "Compare Adaptive Deck vs. Deterministic Deck live on the same click",
	},
	{
		value: "adaptive",
		label: "Adaptive Deck",
		hint: "Compresses mastered regular rules into a hairline collar",
	},
	{
		value: "deterministic",
		label: "Deterministic Deck",
		hint: "Keeps fixed ADR 0011 tails; adaptation lives inside selected cards",
	},
];

const stageOptions: readonly {
	readonly value: EncounterStage;
	readonly label: string;
	readonly hint: string;
}[] = [
	{
		value: "first",
		label: "1st",
		hint: "Full scaffold: Lathe + 2×2 Spotlight + contrast",
	},
	{
		value: "fifth",
		label: "5th",
		hint: "Drops contrast prose; shows transfer connection",
	},
	{
		value: "mastered",
		label: "20th",
		hint: "Adaptive Deck compresses regular rules into a hairline collar",
	},
	{
		value: "lapse",
		label: "Lapse (24d)",
		hint: "Snaps full tail & past quote back up",
	},
	{
		value: "leech",
		label: "Leech (4×)",
		hint: "Escalates to interference contrast (e.g. prefix siblings)",
	},
];

/**
 * Surface Bridge: compares Adaptive Deck (hairline collar on mastered regular
 * rules) against Deterministic Deck (fixed tails, adaptation inside selected
 * cards) on authentic German prose. Clicking a word deals Reading on top;
 * selecting any card below Reading unfolds the Morph Lathe, Rule Chip,
 * Encounter Adaptation, Wardrobe Sibling Lens, and 5-Axis Cover Sheet.
 */
export default function SurfaceBridgeDemo() {
	const env = usePlaygroundEnv();
	const [approachParam, setApproachParam] = useDemoParam("mode");
	const [stageParam, setStageParam] = useDemoParam("stage");
	const [unitParam, setUnitParam] = useDemoParam("word");

	const approach: DeckApproach =
		approachOptions.find((item) => item.value === approachParam)?.value ??
		"compare";
	const stage: EncounterStage =
		stageOptions.find((item) => item.value === stageParam)?.value ??
		"mastered";

	const [seeded, setSeeded] = useState(true);
	const [clickedUnits, setClickedUnits] = useState<readonly string[]>(() => [
		defaultUnitId,
	]);
	const [sheetKind, setSheetKind] = useState<CardKind | null>(null);
	const [pulsedUnitId, setPulsedUnitId] = useState<string | null>(null);

	const activeUnitId =
		unitParam === "none" ? null : (unitParam ?? defaultUnitId);
	const entry = entryByUnit(activeUnitId);

	const metUnitIds = useMemo(() => {
		const set = new Set<string>(seeded ? seededMetUnits() : []);
		for (const id of clickedUnits) set.add(id);
		if (activeUnitId) set.add(activeUnitId);
		return set;
	}, [seeded, clickedUnits, activeUnitId]);

	const echoUnitIds = useMemo(
		() => groundEchoUnitIds(entry, metUnitIds),
		[entry, metUnitIds],
	);

	const allWords = useMemo(() => wordsOf(bridgeStory), []);
	const activeWord = useMemo(
		() => allWords.find((word) => word.unitId === activeUnitId) ?? null,
		[allWords, activeUnitId],
	);

	const selectUnit = useCallback(
		(unitId: string | null) => {
			setSheetKind(null);
			if (!unitId) {
				setUnitParam("none", { push: true });
				return;
			}
			setUnitParam(unitId === defaultUnitId ? null : unitId, {
				push: true,
			});
			setClickedUnits((prev) =>
				prev.includes(unitId) ? prev : [...prev, unitId],
			);
		},
		[setUnitParam],
	);

	const scrollerRef = useRef<HTMLDivElement>(null);

	const jumpToUnit = useCallback(
		(targetUnitId: string) => {
			selectUnit(targetUnitId);
			setPulsedUnitId(targetUnitId);
			const el = scrollerRef.current?.querySelector<HTMLElement>(
				`[data-sb-unit="${CSS.escape(targetUnitId)}"]`,
			);
			el?.scrollIntoView({
				block: "center",
				behavior: env.reducedMotion ? "auto" : "smooth",
			});
			window.setTimeout(() => {
				setPulsedUnitId((curr) =>
					curr === targetUnitId ? null : curr,
				);
			}, 1100);
		},
		[selectUnit, env.reducedMotion],
	);

	// Floating single-deck measurement
	const [area, setArea] = useState<HTMLDivElement | null>(null);
	const [deckContent, setDeckContent] = useState<HTMLDivElement | null>(null);
	const [measured, setMeasured] = useState<Measured | null>(null);
	const [naturalHeight, setNaturalHeight] = useState(0);

	const remeasure = useCallback(() => {
		const scroller = scrollerRef.current;
		if (!area || !scroller || !activeWord || approach === "compare") {
			setMeasured(null);
			return;
		}
		setMeasured(measure(area, scroller, activeWord.id, env.dir));
	}, [area, activeWord, approach, env.dir]);

	useLayoutEffect(remeasure, [remeasure, naturalHeight]);

	useEffect(() => {
		const scroller = scrollerRef.current;
		if (!area || !scroller || approach === "compare") return;
		let frame = 0;
		const onChange = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(remeasure);
		};
		const observer = new ResizeObserver(onChange);
		observer.observe(area);
		scroller.addEventListener("scroll", onChange, { passive: true });
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			scroller.removeEventListener("scroll", onChange);
		};
	}, [area, approach, remeasure]);

	useEffect(() => {
		if (!deckContent) return;
		const observer = new ResizeObserver(([observed]) => {
			const height = observed?.borderBoxSize[0]?.blockSize;
			if (height !== undefined) setNaturalHeight(Math.round(height));
		});
		observer.observe(deckContent);
		return () => observer.disconnect();
	}, [deckContent]);

	const placement: Placement | null =
		approach !== "compare" && measured && naturalHeight > 0
			? placeBeside({
					...measured,
					stack: { width: deckWidth, height: naturalHeight },
				})
			: null;

	// Escape closes Sheet first, then Deck.
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented) return;
			if (sheetKind) setSheetKind(null);
			else if (activeUnitId) selectUnit(null);
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [sheetKind, activeUnitId, selectUnit]);

	useInspectorAvoid(avoidSide(sheetKind !== null, approach, placement));

	return (
		<div className="flex h-full flex-col bg-canvas text-ink">
			<DemoInspector>
				<InspectorSection>
					<InspectorTry>
						<p>
							Click any word to deal its Reading on top. Select
							the cards below/behind the Reading to unfold the
							Morph Lathe, Rule Chip, Wardrobe Sibling Lens, and ⤢
							5-Axis Cover Sheet.
						</p>
					</InspectorTry>
				</InspectorSection>
				<InspectorSection title="Deck Approach">
					<InspectorChoice
						label="Compare or isolate"
						options={approachOptions}
						value={approach}
						onChange={(next) =>
							setApproachParam(next === "compare" ? null : next)
						}
					/>
				</InspectorSection>
				<InspectorSection title="Encounter Stage">
					<InspectorChoice
						label="Rule & item familiarity"
						options={stageOptions}
						value={stage}
						onChange={(next) =>
							setStageParam(next === "mastered" ? null : next)
						}
					/>
					<InspectorCheck
						checked={seeded}
						onChange={(checked) => {
							setSeeded(checked);
							if (!checked) setClickedUnits([]);
						}}
						title="Pre-seed ging (¶1) and geht (¶2) so clicking ist … gegangen shows Ground Encounter Echoes"
					>
						Pre-seed earlier paragraph sightings
					</InspectorCheck>
				</InspectorSection>
				<InspectorSection title="German Cases">
					<InspectorChoice
						label="Jump to word"
						options={bridgeEntries.map((item) => ({
							value: item.unitId,
							label: item.label,
						}))}
						value={activeUnitId ?? ""}
						onChange={(id) => selectUnit(id)}
					/>
				</InspectorSection>
				<InspectorSection title="Try">
					<InspectorTry>
						<p>
							On <i>Häusern</i> at <i>20th</i>, watch Adaptive
							compress the Surface into a hairline collar while
							Deterministic keeps its tail. Click the collar or
							tail to compare both.
						</p>
						<p>
							Switch <i>Häusern</i> or <i>abgewandt</i> across{" "}
							<i>1st</i> → <i>5th</i> → <i>20th</i> → <i>Lapse</i>{" "}
							→ <i>Leech</i>.
						</p>
						<p>
							Click <i>ist … gegangen</i> (¶4): dotted echoes
							light up <i>ging</i> (¶1) and <i>geht</i> (¶2) in
							the text, and Lemma Hub lets you swap siblings in
							place.
						</p>
						<p>
							Compare <i>der Hund</i> (bare Nom.Sg → Reading only)
							against <i>im … Wald</i> (fusion + zero-mark) and{" "}
							<i>Unabhängigkeit</i> (derivational breakdown).
						</p>
					</InspectorTry>
				</InspectorSection>
			</DemoInspector>

			<div ref={setArea} className="relative min-h-0 flex-1">
				<div
					ref={scrollerRef}
					className="absolute inset-0 overflow-y-auto"
				>
					<div
						className={cn(
							"mx-auto grid gap-6 px-4 py-5 @min-[640px]/frame:px-6",
							approach === "compare"
								? "max-w-[54rem]"
								: "max-w-[36rem]",
						)}
						style={
							approach !== "compare"
								? {
										paddingBlockEnd: Math.round(
											(measured?.view.height ??
												area?.clientHeight ??
												0) * 0.55,
										),
									}
								: undefined
						}
					>
						<div data-sb-column="">
							<BridgeStoryText
								text={bridgeStory}
								selectedUnitId={activeUnitId}
								echoUnitIds={echoUnitIds}
								pulsedUnitId={pulsedUnitId}
								onSelectUnit={(unitId) => selectUnit(unitId)}
							/>
						</div>

						{approach === "compare" && entry ? (
							<section
								aria-label="Deck comparison"
								className="grid gap-4 border-t border-line pt-4 @min-[720px]/frame:grid-cols-2"
							>
								<div className="grid content-start gap-2">
									<span
										{...langAttrs("en")}
										className="font-mono text-[0.65rem] font-bold tracking-[0.12em] text-ink-faint uppercase"
									>
										Adaptive
									</span>
									<BridgeDeck
										entry={entry}
										approach="adaptive"
										stage={stage}
										metUnitIds={metUnitIds}
										onJumpToUnit={jumpToUnit}
										onExpand={(kind) => setSheetKind(kind)}
									/>
								</div>
								<div className="grid content-start gap-2 @min-[720px]/frame:border-s @min-[720px]/frame:border-line @min-[720px]/frame:ps-4">
									<span
										{...langAttrs("en")}
										className="font-mono text-[0.65rem] font-bold tracking-[0.12em] text-ink-faint uppercase"
									>
										Deterministic
									</span>
									<BridgeDeck
										entry={entry}
										approach="deterministic"
										stage={stage}
										metUnitIds={metUnitIds}
										onJumpToUnit={jumpToUnit}
										onExpand={(kind) => setSheetKind(kind)}
									/>
								</div>
							</section>
						) : null}
					</div>
				</div>

				{/* Single-approach floating Deck beside sentence */}
				{approach !== "compare" && entry ? (
					<div className="pointer-events-none absolute inset-0 overflow-hidden">
						<div
							className={cn(
								"pointer-events-auto absolute",
								!placement && "invisible",
							)}
							style={{
								insetInlineStart: placement?.box.start ?? 0,
								top: placement?.box.top ?? 0,
								width: placement?.box.width ?? deckWidth,
							}}
						>
							<motion.div
								key={entry.unitId}
								initial={
									env.reducedMotion
										? false
										: { opacity: 0, scale: 0.97 }
								}
								animate={{ opacity: 1, scale: 1 }}
								transition={{ duration: 0.16, ease: "easeOut" }}
							>
								<div
									className="overflow-y-auto overscroll-contain rounded-xl"
									style={{ maxHeight: placement?.maxHeight }}
								>
									<div ref={setDeckContent}>
										<BridgeDeck
											entry={entry}
											approach={approach}
											stage={stage}
											metUnitIds={metUnitIds}
											onJumpToUnit={jumpToUnit}
											onExpand={(kind) =>
												setSheetKind(kind)
											}
										/>
									</div>
								</div>
							</motion.div>
							<button
								type="button"
								aria-label="Close Deck"
								onClick={() => selectUnit(null)}
								className="absolute -end-2 -top-2 z-10 grid size-6 cursor-pointer place-items-center rounded-full border border-line bg-paper text-ink-soft shadow transition-colors hover:text-ink active:scale-[0.96]"
							>
								<X aria-hidden="true" className="size-3.5" />
							</button>
						</div>
					</div>
				) : null}

				{/* 5-Axis Cover Sheet */}
				<AnimatePresence>
					{sheetKind && entry ? (
						<BridgeCoverSheet
							key={`${entry.unitId}:${sheetKind}`}
							entry={entry}
							kind={sheetKind}
							stage={stage}
							metUnitIds={metUnitIds}
							onJumpToUnit={jumpToUnit}
							onClose={() => setSheetKind(null)}
						/>
					) : null}
				</AnimatePresence>
			</div>
		</div>
	);
}

/**
 * German reading passage with Ground Encounter Echoes: previously met siblings
 * of the active lemma carry subtle dotted underlines right in the prose.
 */
function BridgeStoryText({
	text,
	selectedUnitId,
	echoUnitIds,
	pulsedUnitId,
	onSelectUnit,
}: {
	readonly text: FixtureText;
	readonly selectedUnitId: string | null;
	readonly echoUnitIds: ReadonlySet<string>;
	readonly pulsedUnitId: string | null;
	readonly onSelectUnit: (unitId: string | null) => void;
}) {
	return (
		<div
			{...langAttrs("de")}
			className="grid gap-3.5 text-lg leading-[1.7] text-ink"
		>
			{text.paragraphs.map((paragraph) => (
				<p key={paragraph.id} className="text-pretty">
					{paragraph.sentences.map((sentence, index) => (
						<span key={sentence.id} data-sentence-id={sentence.id}>
							{index > 0 ? " " : null}
							{glueTokens(sentence.tokens).map(
								(piece, pieceIndex) =>
									typeof piece === "string" ? (
										<span key={`gap-${pieceIndex}`}>
											{piece}
										</span>
									) : (
										<span
											key={piece.word.id}
											className="whitespace-nowrap"
										>
											{piece.before}
											<StoryWordButton
												word={piece.word}
												selected={
													piece.word.unitId !==
														undefined &&
													piece.word.unitId ===
														selectedUnitId
												}
												echo={
													piece.word.unitId !==
														undefined &&
													echoUnitIds.has(
														piece.word.unitId,
													)
												}
												pulsed={
													piece.word.unitId !==
														undefined &&
													piece.word.unitId ===
														pulsedUnitId
												}
												onClick={() =>
													onSelectUnit(
														piece.word.unitId ??
															null,
													)
												}
											/>
											{piece.after}
										</span>
									),
							)}
						</span>
					))}
				</p>
			))}
		</div>
	);
}

function StoryWordButton({
	word,
	selected,
	echo,
	pulsed,
	onClick,
}: {
	readonly word: FixtureWord;
	readonly selected: boolean;
	readonly echo: boolean;
	readonly pulsed: boolean;
	readonly onClick: () => void;
}) {
	const entry = entryByUnit(word.unitId);
	const gender =
		entry?.genderTone === "feminine"
			? "Fem"
			: entry?.genderTone === "masculine"
				? "Masc"
				: entry?.genderTone === "neuter"
					? "Neut"
					: undefined;

	return (
		<ReaderSegment
			data-word-id={word.id}
			data-sb-unit={word.unitId}
			tone={entry ? "known" : "plain"}
			gender={entry ? gender : undefined}
			interaction={selected ? "selected" : "hover"}
			onClick={onClick}
			className={cn(
				echo &&
					!selected &&
					"underline decoration-link/65 decoration-dotted decoration-[0.12em] underline-offset-[0.22em]",
				pulsed &&
					"rounded-sm ring-2 ring-link/70 ring-offset-2 ring-offset-canvas",
			)}
		>
			{word.text}
		</ReaderSegment>
	);
}

type GluedWord = {
	readonly word: FixtureWord;
	readonly before: string;
	readonly after: string;
};

type StoryToken =
	FixtureText["paragraphs"][number]["sentences"][number]["tokens"][number];

function glueTokens(tokens: readonly StoryToken[]): (GluedWord | string)[] {
	const pieces: (GluedWord | string)[] = [];
	let before = "";
	tokens.forEach((token, index) => {
		if (token.kind === "word") {
			pieces.push({ word: token, before, after: "" });
			before = "";
			return;
		}
		let rest = token.text;
		const previous = pieces.at(-1);
		if (typeof previous === "object" && previous !== null) {
			const head = /^\S*/u.exec(rest)?.[0] ?? "";
			pieces[pieces.length - 1] = { ...previous, after: head };
			rest = rest.slice(head.length);
		}
		if (tokens[index + 1]?.kind === "word") {
			const tail = /\S*$/u.exec(rest)?.[0] ?? "";
			before = tail;
			rest = rest.slice(0, rest.length - tail.length);
		}
		if (rest) pieces.push(rest);
	});
	return pieces;
}

function avoidSide(
	sheetOpen: boolean,
	approach: DeckApproach,
	placement: Placement | null,
): InspectorAvoid | null {
	if (sheetOpen) return "inline-end";
	if (approach === "compare" || !placement) return null;
	if (placement.where.endsWith("end side")) return "inline-end";
	if (placement.where.endsWith("start side")) return "inline-start";
	return null;
}

function measure(
	area: HTMLElement,
	scroller: HTMLElement,
	wordId: string,
	dir: "ltr" | "rtl",
): Measured | null {
	const wordElement = scroller.querySelector<HTMLElement>(
		`[data-word-id="${CSS.escape(wordId)}"]`,
	);
	if (!wordElement) return null;
	const sentenceElement =
		wordElement.closest<HTMLElement>("[data-sentence-id]") ?? wordElement;
	const origin = area.getBoundingClientRect();
	const toBox = (rect: DOMRect): Box => ({
		start:
			dir === "rtl" ? origin.right - rect.right : rect.left - origin.left,
		top: rect.top - origin.top,
		width: rect.width,
		height: rect.height,
	});
	return {
		view: { width: origin.width, height: origin.height },
		word: toBox(wordElement.getBoundingClientRect()),
		column: toBox(
			(
				scroller.querySelector("[data-sb-column]") ?? scroller
			).getBoundingClientRect(),
		),
		lines: [...sentenceElement.getClientRects()]
			.filter((rect) => rect.width > 1)
			.map(toBox),
		scrollRoom: {
			back: scroller.scrollTop,
			forward:
				scroller.scrollHeight -
				scroller.clientHeight -
				scroller.scrollTop,
		},
	};
}
