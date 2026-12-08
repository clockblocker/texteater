import { cn, ReaderSegment } from "lego";
import { motion } from "motion/react";
import { useState } from "react";
import { langAttrs } from "@/fixtures";
import { usePlaygroundEnv } from "@/shell";
import { crackTokenDisplay } from "./geometry";
import type {
	ElasticCase,
	PenMarkTiming,
	ProseParagraph,
	ProseToken,
} from "./model";
import { PenMarkOverlay } from "./pen-marks";

const spring = { type: "spring", duration: 0.3, bounce: 0 } as const;

/**
 * Reflow Mode prose: supports live SVG governor arcs, discontinuous
 * Satzklammer under-bridges, inline animated fusion cracking (`im` → `in · dem`),
 * and magnetic telescope collapse (`fängt … an` → `an·fängt`) right on the
 * reading line.
 */
export function ReflowElasticProse({
	paragraphs,
	activeCase,
	penMarksActive,
	timing,
	cracked,
	telescoped,
	hoveredSlot,
	onSelectCase,
}: {
	readonly paragraphs: readonly ProseParagraph[];
	readonly activeCase: ElasticCase;
	readonly penMarksActive: boolean;
	readonly timing: PenMarkTiming;
	readonly cracked: boolean;
	readonly telescoped: boolean;
	readonly hoveredSlot: string | null;
	readonly onSelectCase: (caseId: string) => void;
}) {
	const { reducedMotion } = usePlaygroundEnv();
	const [proseEl, setProseEl] = useState<HTMLDivElement | null>(null);

	const showArcs =
		(penMarksActive || timing === "subtle-on-reading") && !telescoped;
	const subtle = !penMarksActive && timing === "subtle-on-reading";
	const fusion = activeCase.attestation.fusion;
	const telescope = activeCase.attestation.telescope;

	return (
		<div
			ref={setProseEl}
			{...langAttrs("de")}
			className="relative grid gap-5 py-2 text-lg leading-[2.15] text-ink"
		>
			{paragraphs.map((paragraph) => (
				<p key={paragraph.id} className="text-pretty">
					{renderParagraphTokens({
						tokens: paragraph.tokens,
						activeCase,
						fusion: penMarksActive && cracked ? fusion : undefined,
						telescope:
							penMarksActive && telescoped
								? telescope
								: undefined,
						hoveredSlot,
						reducedMotion,
						onSelectCase,
					})}
				</p>
			))}

			{showArcs ? (
				<PenMarkOverlay
					container={proseEl}
					arcs={activeCase.attestation.arcs}
					activeSlot={hoveredSlot}
					subtle={subtle}
					recomputeKey={`${activeCase.id}:${cracked}:${telescoped}:${penMarksActive}`}
				/>
			) : null}
		</div>
	);
}

/**
 * Page Mode fixed-layout surface: simulates a fixed book/comic page whose line
 * breaks CANNOT reflow. Words carry quiet highlight underlines & numbered pins
 * without mutating line geometry — offloading elastic manipulation cleanly into
 * the selected Attestation Card below Reading!
 */
export function PageModeProse({
	paragraphs,
	activeCase,
	penMarksActive,
	hoveredSlot,
	onSelectCase,
}: {
	readonly paragraphs: readonly ProseParagraph[];
	readonly activeCase: ElasticCase;
	readonly penMarksActive: boolean;
	readonly hoveredSlot: string | null;
	readonly onSelectCase: (caseId: string) => void;
}) {
	const arcSlots = new Map<string, number>();
	activeCase.attestation.arcs.forEach((arc, index) => {
		arcSlots.set(arc.fromSlot, index + 1);
		arcSlots.set(arc.toSlot, index + 1);
	});

	return (
		<div
			{...langAttrs("de")}
			className="grid gap-4 rounded-xl border border-line bg-paper/75 p-4 text-base leading-[1.85] text-ink shadow-inner"
		>
			{paragraphs.map((paragraph) => (
				<p key={paragraph.id} className="text-pretty">
					{paragraph.tokens.map((token, idx) => {
						if (token.kind === "gap") {
							return <span key={`g-${idx}`}>{token.text}</span>;
						}
						const isActive = token.caseId === activeCase.id;
						const isHovered =
							hoveredSlot !== null && token.slot === hoveredSlot;
						const pin =
							penMarksActive && token.slot
								? arcSlots.get(token.slot)
								: undefined;
						return (
							<span
								key={token.id}
								className="inline-flex items-baseline"
							>
								<ReaderSegment
									tone={token.caseId ? "known" : "plain"}
									gender={genderOf(token.genderTone)}
									interaction={
										isActive ? "selected" : "hover"
									}
									onClick={() => {
										if (token.caseId)
											onSelectCase(token.caseId);
									}}
									className={cn(
										isHovered &&
											"rounded-sm ring-2 ring-link/70 ring-offset-1 ring-offset-paper",
									)}
								>
									{token.text}
								</ReaderSegment>
								{pin ? (
									<sup className="ms-0.5 font-mono text-[0.6rem] font-semibold text-link">
										{pin}
									</sup>
								) : null}
							</span>
						);
					})}
				</p>
			))}
		</div>
	);
}

function isHiddenGap(
	tokens: readonly ProseToken[],
	index: number,
	intervening: ReadonlySet<string>,
): boolean {
	const prev = tokens[index - 1];
	const next = tokens[index + 1];
	const prevHidden =
		prev?.kind === "word" &&
		prev.slot !== undefined &&
		intervening.has(prev.slot);
	const nextHidden =
		next?.kind === "word" &&
		next.slot !== undefined &&
		intervening.has(next.slot);
	return prevHidden && nextHidden;
}

function renderParagraphTokens({
	tokens,
	activeCase,
	fusion,
	telescope,
	hoveredSlot,
	reducedMotion,
	onSelectCase,
}: {
	readonly tokens: readonly ProseToken[];
	readonly activeCase: ElasticCase;
	readonly fusion: ElasticCase["attestation"]["fusion"];
	readonly telescope: ElasticCase["attestation"]["telescope"];
	readonly hoveredSlot: string | null;
	readonly reducedMotion: boolean;
	readonly onSelectCase: (caseId: string) => void;
}) {
	const intervening = new Set(telescope?.interveningSlots ?? []);
	let ellipsisShown = false;

	return tokens.map((token, index) => {
		if (token.kind === "gap") {
			return isHiddenGap(tokens, index, intervening) ? null : (
				<span key={`g-${index}`}>{token.text}</span>
			);
		}
		if (token.slot && intervening.has(token.slot)) {
			if (ellipsisShown) return null;
			ellipsisShown = true;
			return (
				<TelescopeEllipsis
					key={`tele-${token.id}`}
					caption={telescope?.caption}
					reducedMotion={reducedMotion}
				/>
			);
		}
		const isHovered = hoveredSlot !== null && token.slot === hoveredSlot;
		if (fusion && token.slot === fusion.slot) {
			return (
				<CrackedFusionToken
					key={`crack-${token.id}`}
					slot={token.slot}
					parts={crackTokenDisplay(fusion, true)}
					hovered={isHovered}
					reducedMotion={reducedMotion}
				/>
			);
		}
		const telescopeMember = Boolean(
			telescope &&
				token.slot &&
				telescope.memberSlots.includes(token.slot),
		);
		return (
			<ProseWordToken
				key={token.id}
				token={token}
				active={token.caseId === activeCase.id}
				hovered={isHovered}
				telescopeMember={telescopeMember}
				reducedMotion={reducedMotion}
				onSelectCase={onSelectCase}
			/>
		);
	});
}

function TelescopeEllipsis({
	caption,
	reducedMotion,
}: {
	readonly caption?: string;
	readonly reducedMotion: boolean;
}) {
	return (
		<motion.span
			layout={reducedMotion ? false : "position"}
			initial={reducedMotion ? false : { opacity: 0, scale: 0.85 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={spring}
			title={caption}
			className="mx-0.5 inline-flex items-center rounded-full border border-dashed border-link/50 bg-link/10 px-1.5 py-0 font-mono text-xs text-link"
		>
			…
		</motion.span>
	);
}

function CrackedFusionToken({
	slot,
	parts,
	hovered,
	reducedMotion,
}: {
	readonly slot: string;
	readonly parts: readonly string[];
	readonly hovered: boolean;
	readonly reducedMotion: boolean;
}) {
	return (
		<motion.span
			data-es-slot={slot}
			layout={reducedMotion ? false : "position"}
			initial={reducedMotion ? false : { scale: 0.94, opacity: 0.7 }}
			animate={{ scale: 1, opacity: 1 }}
			transition={spring}
			className={cn(
				"inline-flex items-baseline gap-1 rounded-md border border-link/50 bg-link/12 px-1.5 py-0 text-base font-medium text-link",
				hovered && "ring-2 ring-link/70",
			)}
		>
			<span>{parts[0]}</span>
			<span className="text-xs text-ink-faint">·</span>
			<span>{parts[1]}</span>
		</motion.span>
	);
}

function ProseWordToken({
	token,
	active,
	hovered,
	telescopeMember,
	reducedMotion,
	onSelectCase,
}: {
	readonly token: Extract<ProseToken, { readonly kind: "word" }>;
	readonly active: boolean;
	readonly hovered: boolean;
	readonly telescopeMember: boolean;
	readonly reducedMotion: boolean;
	readonly onSelectCase: (caseId: string) => void;
}) {
	return (
		<motion.span
			layout={reducedMotion ? false : "position"}
			transition={spring}
			className="inline-block"
		>
			<ReaderSegment
				data-es-slot={token.slot}
				tone={token.caseId ? "known" : "plain"}
				gender={genderOf(token.genderTone)}
				interaction={active ? "selected" : "hover"}
				onClick={() => {
					if (token.caseId) onSelectCase(token.caseId);
				}}
				className={cn(
					hovered &&
						"rounded-sm ring-2 ring-link/70 ring-offset-2 ring-offset-canvas",
					telescopeMember &&
						"rounded bg-link/12 px-1 font-medium text-link",
				)}
			>
				{token.text}
			</ReaderSegment>
		</motion.span>
	);
}

function genderOf(
	tone?: ElasticCase["genderTone"],
): "Fem" | "Masc" | "Neut" | undefined {
	switch (tone) {
		case "feminine":
			return "Fem";
		case "masculine":
			return "Masc";
		case "neuter":
			return "Neut";
		default:
			return undefined;
	}
}
