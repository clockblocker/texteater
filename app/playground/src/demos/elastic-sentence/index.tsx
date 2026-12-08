import { cn } from "lego";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { langAttrs } from "@/fixtures";
import {
	DemoInspector,
	InspectorChoice,
	InspectorSection,
	InspectorTry,
	useDemoParam,
	useInspectorAvoid,
	usePlaygroundEnv,
} from "@/shell";
import { ElasticFrontCard, ElasticTail } from "./cards";
import { PageModeProse, ReflowElasticProse } from "./elastic-prose";
import { elasticDeckOrder } from "./geometry";
import type { CardKind, PenMarkTiming, SurfaceMode } from "./model";
import { ElasticSheet } from "./sheet";
import {
	defaultElasticCaseId,
	elasticCaseById,
	elasticCases,
	elasticParagraphs,
} from "./story";

const spring = { type: "spring", duration: 0.28, bounce: 0 } as const;

const modeOptions: readonly {
	readonly value: SurfaceMode;
	readonly label: string;
	readonly hint: string;
}[] = [
	{
		value: "compare",
		label: "Side by side",
		hint: "Compare live in-situ Reflow Mode against immutable Page Mode",
	},
	{
		value: "reflow",
		label: "Reflow only",
		hint: "SVG governor arcs, inline fusion crack, and magnetic telescope right on the text",
	},
	{
		value: "page",
		label: "Page mode only",
		hint: "Immutable fixed page — elastic clause lives inside the selected Attestation card",
	},
];

const timingOptions: readonly {
	readonly value: PenMarkTiming;
	readonly label: string;
	readonly hint: string;
}[] = [
	{
		value: "interim-only",
		label: "Only on interim cards",
		hint: "Reading stays 100% quiet; pen-marks wake up when you select Attestation/Surface",
	},
	{
		value: "subtle-on-reading",
		label: "Subtle preview on Reading",
		hint: "Faint pen-marks hint at syntax even while on the Reading card",
	},
];

/**
 * Elastic Sentence: generalizes Explainer pen-marks onto German prose
 * (governor arcs, Satzklammer under-bridges, inline fusion cracks, magnetic
 * telescope collapse), coupled directly to the Attestation & Surface cards
 * selected beneath the Reading — and compared side-by-side against fixed Page Mode.
 */
export default function ElasticSentenceDemo() {
	const { reducedMotion } = usePlaygroundEnv();
	const [modeParam, setModeParam] = useDemoParam("mode");
	const [timingParam, setTimingParam] = useDemoParam("marks");
	const [caseParam, setCaseParam] = useDemoParam("word");

	const mode: SurfaceMode =
		modeOptions.find((item) => item.value === modeParam)?.value ??
		"compare";
	const timing: PenMarkTiming =
		timingOptions.find((item) => item.value === timingParam)?.value ??
		"interim-only";

	const activeCase =
		elasticCaseById(caseParam ?? defaultElasticCaseId) ?? elasticCases[0];

	const [deckState, setDeckState] = useState<{
		readonly caseId: string;
		readonly front: CardKind;
		readonly cracked: boolean;
		readonly telescoped: boolean;
	}>({
		caseId: defaultElasticCaseId,
		front: "reading",
		cracked: false,
		telescoped: false,
	});
	const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
	const [sheetOpen, setSheetOpen] = useState(false);

	if (!activeCase) return null;

	const current =
		deckState.caseId === activeCase.id
			? deckState
			: {
					caseId: activeCase.id,
					front: "reading" as CardKind,
					cracked: false,
					telescoped: false,
				};

	const penMarksActive =
		current.front === "attestation" || current.front === "surface";

	const selectCase = (caseId: string) => {
		setCaseParam(caseId === defaultElasticCaseId ? null : caseId, {
			push: true,
		});
		setDeckState({
			caseId,
			front: "reading",
			cracked: false,
			telescoped: false,
		});
		setHoveredSlot(null);
		setSheetOpen(false);
	};

	const setFront = (front: CardKind) => {
		setDeckState({ ...current, front });
		if (front === "reading") setHoveredSlot(null);
	};

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented) return;
			if (sheetOpen) setSheetOpen(false);
			else if (current.front !== "reading")
				setDeckState({ ...current, front: "reading" });
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [sheetOpen, current]);

	useInspectorAvoid(sheetOpen ? "inline-end" : null);

	const cards = elasticDeckOrder();
	const frontIndex = cards.indexOf(current.front);

	return (
		<div className="flex h-full flex-col bg-canvas text-ink">
			<DemoInspector>
				<InspectorSection>
					<InspectorTry>
						<p>
							Click a German construction to open its calm Reading
							Card. Select the <i>Attestation</i> or{" "}
							<i>Surface</i> card below the Reading to wake up SVG
							governor arcs, crack fusions in place, and telescope
							German <i>Satzklammer</i> brackets.
						</p>
					</InspectorTry>
				</InspectorSection>
				<InspectorSection title="Surface Mode">
					<InspectorChoice
						label="Reflow vs. fixed Page Mode"
						options={modeOptions}
						value={mode}
						onChange={(next) =>
							setModeParam(next === "compare" ? null : next)
						}
					/>
				</InspectorSection>
				<InspectorSection title="Pen-Marks">
					<InspectorChoice
						label="While Reading is in front"
						options={timingOptions}
						value={timing}
						onChange={(next) =>
							setTimingParam(
								next === "interim-only" ? null : next,
							)
						}
					/>
				</InspectorSection>
				<InspectorSection title="German Constructions">
					<InspectorChoice
						label="Jump to construction"
						options={elasticCases.map((item) => ({
							value: item.id,
							label: item.label,
						}))}
						value={activeCase.id}
						onChange={selectCase}
					/>
				</InspectorSection>
				<InspectorSection title="Try">
					<InspectorTry>
						<p>
							Select the <i>fängt … an</i> Attestation card below
							Reading, then press <i>Telescope bracket</i> to
							watch <i>das Konzert heute Abend</i> collapse so{" "}
							<i>fängt</i> and <i>an</i> meet.
						</p>
						<p>
							Try <i>im … Wald</i> or <i>zum Bahnhof</i> and
							toggle <i>Crack fusion</i> right inside the sentence
							— compare Reflow against immutable Page Mode!
						</p>
						<p>
							Hover role chips on <i>hilft der Frau</i> or{" "}
							<i>die Mädchen</i> to light up their governor &
							agreement arcs; drag the frame to <i>390</i> to see
							wrap-safe pins replace crossing curves.
						</p>
					</InspectorTry>
				</InspectorSection>
			</DemoInspector>

			<div className="relative min-h-0 flex-1">
				<div className="absolute inset-0 overflow-y-auto">
					<div className="mx-auto grid max-w-[58rem] gap-6 px-4 py-5 @min-[640px]/frame:px-6">
						{/* Reading surface(s): Reflow, Page Mode, or Side-by-Side */}
						{mode === "compare" ? (
							<div className="grid gap-5 @min-[760px]/frame:grid-cols-2">
								<section className="grid content-start gap-2">
									<span
										{...langAttrs("en")}
										className="font-mono text-[0.65rem] font-bold tracking-[0.12em] text-ink-faint uppercase"
									>
										Reflow
									</span>
									<ReflowElasticProse
										paragraphs={elasticParagraphs}
										activeCase={activeCase}
										penMarksActive={penMarksActive}
										timing={timing}
										cracked={current.cracked}
										telescoped={current.telescoped}
										hoveredSlot={hoveredSlot}
										onSelectCase={selectCase}
									/>
								</section>
								<section className="grid content-start gap-2 @min-[760px]/frame:border-s @min-[760px]/frame:border-line @min-[760px]/frame:ps-5">
									<span
										{...langAttrs("en")}
										className="font-mono text-[0.65rem] font-bold tracking-[0.12em] text-ink-faint uppercase"
									>
										Page mode
									</span>
									<PageModeProse
										paragraphs={elasticParagraphs}
										activeCase={activeCase}
										penMarksActive={penMarksActive}
										hoveredSlot={hoveredSlot}
										onSelectCase={selectCase}
									/>
								</section>
							</div>
						) : mode === "reflow" ? (
							<div className="mx-auto w-full max-w-[36rem]">
								<ReflowElasticProse
									paragraphs={elasticParagraphs}
									activeCase={activeCase}
									penMarksActive={penMarksActive}
									timing={timing}
									cracked={current.cracked}
									telescoped={current.telescoped}
									hoveredSlot={hoveredSlot}
									onSelectCase={selectCase}
								/>
							</div>
						) : (
							<div className="mx-auto w-full max-w-[36rem]">
								<PageModeProse
									paragraphs={elasticParagraphs}
									activeCase={activeCase}
									penMarksActive={penMarksActive}
									hoveredSlot={hoveredSlot}
									onSelectCase={selectCase}
								/>
							</div>
						)}

						{/* Synchronized Reading-first Deck; selecting cards below Reading drives syntax */}
						<section
							aria-label="Word Deck"
							className="mx-auto flex w-full max-w-[34rem] flex-col"
						>
							{cards.map((kind, index) => {
								const distance = Math.abs(frontIndex - index);
								const before = index < frontIndex;
								const isFront = index === frontIndex;
								return (
									<motion.div
										key={`${activeCase.id}:${kind}`}
										layout={
											reducedMotion ? false : "position"
										}
										transition={spring}
										style={{
											marginInline: `${Math.min(distance, 3) * 0.45}rem`,
											zIndex: before
												? index
												: cards.length - distance,
										}}
										className={cn(
											"relative",
											before && "-mb-1.5",
											index > frontIndex && "-mt-1.5",
										)}
									>
										{isFront ? (
											<ElasticFrontCard
												elasticCase={activeCase}
												kind={kind}
												showInlineClause={
													mode !== "reflow"
												}
												cracked={current.cracked}
												telescoped={current.telescoped}
												hoveredSlot={hoveredSlot}
												onToggleCrack={() =>
													setDeckState({
														...current,
														cracked:
															!current.cracked,
													})
												}
												onToggleTelescope={() =>
													setDeckState({
														...current,
														telescoped:
															!current.telescoped,
													})
												}
												onHoverSlot={setHoveredSlot}
												onSelectFront={setFront}
												onExpand={() =>
													setSheetOpen(true)
												}
											/>
										) : (
											<ElasticTail
												elasticCase={activeCase}
												kind={kind}
												position={
													before ? "above" : "below"
												}
												onClick={() => setFront(kind)}
											/>
										)}
									</motion.div>
								);
							})}
						</section>
					</div>
				</div>

				<AnimatePresence>
					{sheetOpen ? (
						<ElasticSheet
							title={activeCase.lemma.title}
							onClose={() => setSheetOpen(false)}
						>
							<ElasticFrontCard
								elasticCase={activeCase}
								kind="attestation"
								showInlineClause
								cracked={current.cracked}
								telescoped={current.telescoped}
								hoveredSlot={hoveredSlot}
								onToggleCrack={() =>
									setDeckState({
										...current,
										cracked: !current.cracked,
									})
								}
								onToggleTelescope={() =>
									setDeckState({
										...current,
										telescoped: !current.telescoped,
									})
								}
								onHoverSlot={setHoveredSlot}
								onSelectFront={setFront}
							/>
							<ElasticFrontCard
								elasticCase={activeCase}
								kind="surface"
								showInlineClause={false}
								cracked={current.cracked}
								telescoped={current.telescoped}
								hoveredSlot={hoveredSlot}
								onToggleCrack={() => {}}
								onToggleTelescope={() => {}}
								onHoverSlot={setHoveredSlot}
								onSelectFront={setFront}
							/>
							<ElasticFrontCard
								elasticCase={activeCase}
								kind="lemma"
								showInlineClause={false}
								cracked={current.cracked}
								telescoped={current.telescoped}
								hoveredSlot={hoveredSlot}
								onToggleCrack={() => {}}
								onToggleTelescope={() => {}}
								onHoverSlot={setHoveredSlot}
								onSelectFront={setFront}
							/>
						</ElasticSheet>
					) : null}
				</AnimatePresence>
			</div>
		</div>
	);
}
