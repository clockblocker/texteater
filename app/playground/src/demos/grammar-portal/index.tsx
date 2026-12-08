import { cn, ReaderSegment } from "lego";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { type FixtureText, type FixtureWord, langAttrs } from "@/fixtures";
import {
	DemoInspector,
	InspectorChoice,
	InspectorSection,
	InspectorTry,
	useDemoParam,
	useInspectorAvoid,
	usePlaygroundEnv,
} from "@/shell";
import { BloomCellCard } from "./bloom-cell";
import { FrontCard, LemmaPortalCard, PortalTail } from "./cards";
import {
	caseByUnit,
	defaultCaseUnitId,
	grammarCases,
	portalStory,
} from "./cases";
import { EchoLoomCard } from "./echo-loom";
import { deckCardsFor } from "./logic";
import type { CardKind, HistoryMode, PortalApproach } from "./model";
import { PortalSheet } from "./sheet";

const spring = { type: "spring", duration: 0.28, bounce: 0 } as const;

const approachOptions: readonly {
	readonly value: PortalApproach;
	readonly label: string;
	readonly hint: string;
}[] = [
	{
		value: "compare",
		label: "Side by side",
		hint: "Judge Deductive Bloom Cell against Inductive Echo Loom on the same click",
	},
	{
		value: "bloom",
		label: "Bloom Cell",
		hint: "Deductive coordinate cell blooming into 2×2/4×2 spotlight + Syncretism X-Ray",
	},
	{
		value: "echo",
		label: "Echo Loom",
		hint: "Inductive spine-aligned constellation of your own reading sightings",
	},
];

const historyOptions: readonly {
	readonly value: HistoryMode;
	readonly label: string;
	readonly hint: string;
}[] = [
	{
		value: "chapter-5",
		label: "Chapter 5 (personal)",
		hint: "Rich personal reading sightings across books",
	},
	{
		value: "day-1",
		label: "Day 1 (cold start)",
		hint: "Only today's sighting is solid; Echo Loom falls back to dotted corpus seeds",
	},
];

/**
 * Grammar Portal: compares Deductive Bloom Cell against Inductive Echo Loom
 * on German morphology. Clicking any word opens the calm Reading Card in front;
 * selecting the Surface or Lemma cards beneath Reading unfolds the full portal.
 */
export default function GrammarPortalDemo() {
	const { reducedMotion } = usePlaygroundEnv();
	const [approachParam, setApproachParam] = useDemoParam("approach");
	const [historyParam, setHistoryParam] = useDemoParam("history");
	const [unitParam, setUnitParam] = useDemoParam("word");

	const approach: PortalApproach =
		approachOptions.find((item) => item.value === approachParam)?.value ??
		"compare";
	const history: HistoryMode =
		historyOptions.find((item) => item.value === historyParam)?.value ??
		"chapter-5";

	const activeUnitId = unitParam ?? defaultCaseUnitId;
	const activeCase = caseByUnit(activeUnitId) ?? grammarCases[0];

	const [frontByUnit, setFrontByUnit] = useState<{
		readonly unitId: string;
		readonly front: CardKind;
	} | null>(null);
	const [sheetKind, setSheetKind] = useState<
		"bloom" | "echo" | "lemma" | null
	>(null);

	const frontKind: CardKind =
		activeCase && frontByUnit?.unitId === activeCase.unitId
			? frontByUnit.front
			: "reading";

	const selectUnit = (unitId: string) => {
		setUnitParam(unitId === defaultCaseUnitId ? null : unitId, {
			push: true,
		});
		setFrontByUnit({ unitId, front: "reading" });
		setSheetKind(null);
	};

	const selectFront = (kind: CardKind) => {
		if (!activeCase) return;
		setFrontByUnit({ unitId: activeCase.unitId, front: kind });
	};

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented) return;
			if (sheetKind) setSheetKind(null);
			else if (frontKind !== "reading" && activeCase)
				setFrontByUnit({ unitId: activeCase.unitId, front: "reading" });
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [sheetKind, frontKind, activeCase]);

	useInspectorAvoid(sheetKind ? "inline-end" : null);

	if (!activeCase) return null;
	const dealtCards = deckCardsFor(activeCase);
	const frontIndex = dealtCards.indexOf(frontKind);

	return (
		<div className="flex h-full flex-col bg-canvas text-ink">
			<DemoInspector>
				<InspectorSection>
					<InspectorTry>
						<p>
							Click a German word to open its calm Reading Card,
							then select the <i>Surface</i> or <i>Lemma</i> tail
							beneath/behind the Reading to enter the Grammar
							Portal.
						</p>
					</InspectorTry>
				</InspectorSection>
				<InspectorSection title="Explanation Model">
					<InspectorChoice
						label="Philosophy"
						options={approachOptions}
						value={approach}
						onChange={(value) =>
							setApproachParam(value === "compare" ? null : value)
						}
					/>
				</InspectorSection>
				<InspectorSection title="Personal History">
					<InspectorChoice
						label="Sighting density"
						options={historyOptions}
						value={history}
						onChange={(value) =>
							setHistoryParam(
								value === "chapter-5" ? null : value,
							)
						}
					/>
				</InspectorSection>
				<InspectorSection title="German Cases">
					<InspectorChoice
						label="Select word"
						options={grammarCases.map((item) => ({
							value: item.unitId,
							label: item.label,
						}))}
						value={activeCase.unitId}
						onChange={selectUnit}
					/>
				</InspectorSection>
				<InspectorSection title="Try">
					<InspectorTry>
						<p>
							Select <i>Häusern</i> → tap its Surface tail: Bloom
							Cell maps Sighting Dots on the 4×2 grid while Echo
							Loom aligns{" "}
							<i>Häus·ern / Kind·ern / Büch·ern / Männ·ern</i> on
							one spine.
						</p>
						<p>
							Switch History to <i>Day 1</i> to see Echo Loom's
							dotted corpus seeds.
						</p>
						<p>
							Try <i>der Frau</i> (2×2 Article Confusion Square),{" "}
							<i>detaillierte</i> (Syncretism X-Ray), <i>Bänke</i>{" "}
							(🪑 vs. 🏦 LicenceGroup), <i>die Mädchen</i> (∅
							zero-mark trap), and <i>hatte … zu tun</i> (Locution
							slot-frame fallback).
						</p>
					</InspectorTry>
				</InspectorSection>
			</DemoInspector>

			<div className="relative min-h-0 flex-1">
				<div className="absolute inset-0 overflow-y-auto">
					<div className="mx-auto grid max-w-[54rem] gap-6 px-4 py-5 @min-[640px]/frame:px-6">
						<PortalStoryText
							text={portalStory}
							selectedUnitId={activeCase.unitId}
							onSelectUnit={selectUnit}
						/>

						{/* Reading-first Deck; Surface/Lemma below Reading bursts into Portal */}
						<section
							aria-label="Word Deck"
							className={cn(
								"mx-auto flex w-full flex-col",
								frontKind === "surface" &&
									approach === "compare"
									? "max-w-[52rem]"
									: "max-w-[30rem]",
							)}
						>
							{dealtCards.map((kind, index) => {
								const distance = Math.abs(frontIndex - index);
								const before = index < frontIndex;
								const isFront = index === frontIndex;
								return (
									<motion.div
										key={`${activeCase.unitId}:${kind}`}
										layout={
											reducedMotion ? false : "position"
										}
										transition={spring}
										style={{
											marginInline: `${Math.min(distance, 3) * 0.45}rem`,
											zIndex: before
												? index
												: dealtCards.length - distance,
										}}
										className={cn(
											"relative",
											before && "-mb-1.5",
											index > frontIndex && "-mt-1.5",
										)}
									>
										{isFront ? (
											<FrontCard
												grammarCase={activeCase}
												kind={kind}
												approach={approach}
												history={history}
												onSelectFront={selectFront}
												onExpand={(sheet) =>
													setSheetKind(sheet)
												}
											/>
										) : (
											<PortalTail
												grammarCase={activeCase}
												kind={kind}
												position={
													before ? "above" : "below"
												}
												onClick={() =>
													selectFront(kind)
												}
											/>
										)}
									</motion.div>
								);
							})}
						</section>
					</div>
				</div>

				<AnimatePresence>
					{sheetKind ? (
						<PortalSheet
							key={sheetKind}
							title={
								sheetKind === "lemma"
									? activeCase.lemma.title
									: activeCase.surface.title
							}
							onClose={() => setSheetKind(null)}
						>
							{sheetKind === "bloom" ? (
								<BloomCellCard
									grammarCase={activeCase}
									history={history}
									onToLemma={() => setSheetKind("lemma")}
								/>
							) : sheetKind === "echo" ? (
								<EchoLoomCard
									grammarCase={activeCase}
									history={history}
								/>
							) : (
								<LemmaPortalCard grammarCase={activeCase} />
							)}
						</PortalSheet>
					) : null}
				</AnimatePresence>
			</div>
		</div>
	);
}

function PortalStoryText({
	text,
	selectedUnitId,
	onSelectUnit,
}: {
	readonly text: FixtureText;
	readonly selectedUnitId: string;
	readonly onSelectUnit: (unitId: string) => void;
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
											<PortalWordButton
												word={piece.word}
												selected={
													piece.word.unitId ===
													selectedUnitId
												}
												onSelectUnit={onSelectUnit}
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

function PortalWordButton({
	word,
	selected,
	onSelectUnit,
}: {
	readonly word: FixtureWord;
	readonly selected: boolean;
	readonly onSelectUnit: (unitId: string) => void;
}) {
	const entry = caseByUnit(word.unitId);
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
			tone={entry ? "known" : "plain"}
			gender={entry ? gender : undefined}
			interaction={selected ? "selected" : "hover"}
			onClick={() => {
				if (word.unitId) onSelectUnit(word.unitId);
			}}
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
