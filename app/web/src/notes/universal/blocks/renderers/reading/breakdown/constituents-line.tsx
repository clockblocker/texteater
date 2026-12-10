import { cn, LinkButton } from "lego";
import { Fragment, type ReactNode } from "react";

import { genderToLinkTone } from "@/views/lenses/lens-badges";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { GrammaticalGender } from "../../../../../../../shared/grammatical-gender";
import { sharedLanguageAdapter } from "../../../../../../../shared/languages/registry";
import { isSupportedTargetLanguage } from "../../../../../../../shared/supported-target-language";
import { dirOf } from "../../../../../../../shared/text-direction";
import type { NoteDataFor } from "../../../../note/data";
import { morphemeTargetKey } from "./morpheme-marks";

export type BreakdownData = NonNullable<NoteDataFor<"Reading">["breakdown"]>;
type Constituent = NonNullable<BreakdownData["constituents"]>[number];

type ConstituentTier = "known" | "unmet" | "affix" | "glue";

function classifyTier(piece: Constituent): ConstituentTier {
	const { target } = piece;
	if (!target) return "glue";
	if (
		target.family === "Morpheme" &&
		(target.kind === "Interfix" || target.kind === "Ending")
	) {
		return "glue";
	}
	if (target.family === "Morpheme" || target.state === "Authored") {
		return "affix";
	}
	if (target.state === "Unmet" || target.state === "Ambiguous") {
		return "unmet";
	}
	if (target.state === "Resolved") {
		return "known";
	}
	// Fallback for legacy fixtures without an explicit `state` field.
	return target.link?.kind === "Shadow" ? "unmet" : "known";
}

function nounArticleFor(
	language: string,
	kind: string,
	gender: string | undefined,
): string | null {
	if (kind !== "NOUN" || !gender || !isSupportedTargetLanguage(language)) {
		return null;
	}
	const adapter = sharedLanguageAdapter(language);
	if (!adapter) return null;
	const normalizedGender =
		gender === "Common" ? "Com" : (gender as GrammaticalGender);
	return adapter.nounArticleByGender[normalizedGender] ?? null;
}

function separabilityCue(separability: string | undefined): string | null {
	switch (separability) {
		case "Sep":
			return "sep";
		case "Insep":
			return "insep";
		case "Dual":
			return "dual";
		default:
			return null;
	}
}

const BASE_PILL_CLASSES =
	"inline-flex flex-col items-start rounded-[6px] border px-2 py-0.5 text-start text-[0.9375em] transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100";

const KNOWN_PILL_CLASSES = `${BASE_PILL_CLASSES} border-transparent bg-control-rest font-[480] active:bg-control-press hover-fine:hover:bg-control-hover`;

const UNMET_PILL_CLASSES = `${BASE_PILL_CLASSES} border-dashed border-line bg-transparent font-normal text-ink-soft active:bg-control-press/40 hover-fine:hover:border-line-strong hover-fine:hover:text-ink`;

const AFFIX_PILL_CLASSES = `${BASE_PILL_CLASSES} border-hairline bg-raised/65 font-[460] text-ink active:bg-control-press hover-fine:hover:border-line-strong hover-fine:hover:bg-raised`;

const GLUE_BUTTON_CLASSES =
	"inline-flex cursor-pointer items-baseline rounded-sm border-0 bg-transparent px-1 py-0.5 text-[0.875em] font-normal text-ink-faint underline-offset-4 transition-[color,scale] duration-150 ease-out active:scale-[0.96] hover-fine:hover:text-ink-soft hover-fine:hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link motion-reduce:transition-none";

const SEPARATOR = "mx-0.5 text-[0.875em] text-ink-faint select-none";

function pillClassForTier(tier: Exclude<ConstituentTier, "glue">): string {
	switch (tier) {
		case "known":
			return KNOWN_PILL_CLASSES;
		case "affix":
			return AFFIX_PILL_CLASSES;
		case "unmet":
			return UNMET_PILL_CLASSES;
	}
}

function accessibleLabelForConstituent(
	piece: Constituent,
	target: NonNullable<Constituent["target"]>,
): string | undefined {
	if (target.state === "Unmet") {
		return `${target.canonicalForm}, look up word`;
	}
	if (target.state === "Ambiguous") {
		return `${target.canonicalForm}, choose between ${target.candidateCount ?? 2} matches`;
	}
	return target.canonicalForm === piece.letters
		? undefined
		: `${target.canonicalForm}, shown as ${piece.letters}`;
}

function GlueConstituent({
	piece,
	targetKey,
	highlighted,
	follow,
	onHoverTargetKey,
}: {
	readonly piece: Constituent;
	readonly targetKey: string | null;
	readonly highlighted: boolean;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly onHoverTargetKey?: (key: string | null) => void;
}) {
	const { target } = piece;
	const text = target?.canonicalForm ?? piece.letters;
	const link = target?.link;
	if (!link) {
		return (
			<span
				data-constituent-tier="glue"
				className="inline-flex items-baseline px-0.5 py-0.5 text-[0.875em] text-ink-faint"
			>
				<bdi>{text}</bdi>
			</span>
		);
	}
	return (
		<button
			type="button"
			data-constituent-tier="glue"
			aria-label={
				target.gloss
					? `${text}, ${target.gloss}`
					: `${text}, linking element`
			}
			className={cn(
				GLUE_BUTTON_CLASSES,
				highlighted && "text-ink underline",
			)}
			onPointerEnter={() => onHoverTargetKey?.(targetKey)}
			onPointerLeave={() => onHoverTargetKey?.(null)}
			onClick={() => follow(link)}
		>
			<bdi>{text}</bdi>
		</button>
	);
}

function ConstituentPillContent({
	target,
	tier,
	language,
}: {
	readonly target: NonNullable<Constituent["target"]>;
	readonly tier: Exclude<ConstituentTier, "glue">;
	readonly language: string;
}) {
	const article =
		tier === "known"
			? nounArticleFor(language, target.kind, target.gender)
			: null;
	const sep =
		tier === "affix"
			? separabilityCue(target.morphemeMeta?.separability)
			: null;
	const showAmbiguousBadge =
		target.state === "Ambiguous" && (target.candidateCount ?? 0) > 0;
	const showGloss = Boolean(
		target.gloss && (tier === "known" || tier === "affix"),
	);

	return (
		<>
			<span className="inline-flex items-baseline gap-1">
				{article ? (
					<span
						data-slot="constituent-article"
						className="font-normal text-[0.85em] opacity-75 [[data-note-surface=card]_&]:hidden"
					>
						{article}
					</span>
				) : null}
				<bdi>{target.canonicalForm}</bdi>
				{sep ? (
					<span
						data-slot="constituent-sep"
						className="text-[0.68em] font-normal text-ink-faint [[data-note-surface=card]_&]:hidden"
					>
						{sep}
					</span>
				) : null}
				{showAmbiguousBadge ? (
					<span
						data-slot="constituent-ambiguous-count"
						title={`${target.candidateCount} possible matches`}
						className="font-mono text-[0.68em] tabular-nums text-ink-faint"
					>
						{target.candidateCount}
					</span>
				) : null}
			</span>
			{showGloss ? (
				<span
					data-slot="constituent-gloss"
					className="line-clamp-2 max-w-[14rem] text-[0.72em] font-normal leading-snug text-ink-muted [[data-note-surface=card]_&]:hidden"
				>
					{target.gloss}
				</span>
			) : null}
		</>
	);
}

function ConstituentPill({
	piece,
	tier,
	language,
	follow,
	highlighted,
	onHoverTargetKey,
}: {
	readonly piece: Constituent;
	readonly tier: ConstituentTier;
	readonly language: string;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly highlighted: boolean;
	readonly onHoverTargetKey?: (key: string | null) => void;
}) {
	const { target } = piece;
	const targetKey = morphemeTargetKey(target);

	if (tier === "glue") {
		return (
			<GlueConstituent
				piece={piece}
				targetKey={targetKey}
				highlighted={highlighted}
				follow={follow}
				onHoverTargetKey={onHoverTargetKey}
			/>
		);
	}
	if (!target) return null;

	const pillClass = pillClassForTier(tier);
	const tone = tier === "known" ? genderToLinkTone(target.gender) : "quiet";
	const inner = (
		<ConstituentPillContent
			target={target}
			tier={tier}
			language={language}
		/>
	);
	const link = target.link;

	if (!link) {
		return (
			<span
				data-constituent-chip=""
				data-constituent-tier={tier}
				className={cn(pillClass, highlighted && "ring-1 ring-link/45")}
			>
				{inner}
			</span>
		);
	}

	return (
		<LinkButton
			tone={tone}
			data-chip=""
			data-constituent-chip=""
			data-constituent-tier={tier}
			data-constituent-state={target.state}
			className={cn(
				pillClass,
				tier === "affix" && "text-ink!",
				tier === "unmet" && "text-ink-soft!",
				highlighted && "ring-1 ring-link/45 bg-control-hover",
			)}
			aria-label={accessibleLabelForConstituent(piece, target)}
			onPointerEnter={() => onHoverTargetKey?.(targetKey)}
			onPointerLeave={() => onHoverTargetKey?.(null)}
			onClick={() => follow(link)}
		>
			{inner}
		</LinkButton>
	);
}

/**
 * Phraseme constituent words rendered inline with quiet `·` separators.
 */
function PhrasemeConstituents({
	pieces,
	follow,
}: {
	readonly pieces: readonly Constituent[];
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	return pieces.map((piece, index) => {
		const key = `${index}:${piece.letters}`;
		if (!piece.target) {
			return /^\s+$/u.test(piece.letters) ? (
				<span key={key} className={SEPARATOR}>
					{" · "}
				</span>
			) : (
				<span key={key} className="text-ink-muted">
					<bdi>{piece.letters}</bdi>
				</span>
			);
		}
		const { target } = piece;
		const tier = classifyTier(piece);
		const tone =
			tier === "known" ? genderToLinkTone(target.gender) : "quiet";
		if (!target.link) {
			return (
				<span key={key} className="text-ink-soft">
					<bdi>{piece.letters}</bdi>
				</span>
			);
		}
		return (
			<LinkButton
				key={key}
				tone={tone}
				className={cn(
					"rounded-sm",
					tier === "unmet" &&
						"text-ink-soft underline decoration-dashed decoration-line underline-offset-[0.22em]",
				)}
				aria-label={
					piece.letters === target.canonicalForm
						? undefined
						: `${piece.letters}, ${target.canonicalForm}`
				}
				onClick={() => {
					if (target.link) follow(target.link);
				}}
			>
				<bdi>{piece.letters}</bdi>
			</LinkButton>
		);
	});
}

function shouldShowPlusBetween(
	prev: Constituent,
	prevTier: ConstituentTier,
	currentTier: ConstituentTier,
): boolean {
	// Never place `+` before or after an Interfix (`[ Meteorit ]  -en-  [ Hagel ]`),
	// nor before a trailing citation ending or unlinked glue filler (`[ ver- ] + [ der Arzt ]  -en`).
	if (currentTier === "glue") return false;
	if (prevTier === "glue") {
		const isPrevInterfix =
			prev.target?.family === "Morpheme" &&
			prev.target.kind === "Interfix";
		if (isPrevInterfix) return false;
	}
	return true;
}

/**
 * 4-tier editorial Constituents formula (ADR 0050, Multilingual Council 6–0):
 * - Tier 1 Known Lexeme: soft tonal pill + gender tone/article + Sheet gloss
 * - Tier 2 Unmet / Ambiguous Lexeme: dashed ghost pill (zero blue, zero LockIcon)
 * - Tier 3 Productive Affix / Root: solid editorial well + Sheet catalog gloss
 * - Tier 4 Structural Glue (Interfix / citation Ending): plain whisper text with smart `+` suppression
 */
function DictionaryForms({
	pieces,
	language,
	follow,
	highlightedTargetKey,
	onHoverTargetKey,
}: {
	readonly pieces: readonly Constituent[];
	readonly language: string;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly highlightedTargetKey?: string | null;
	readonly onHoverTargetKey?: (key: string | null) => void;
}): ReactNode {
	const shown = pieces.filter(
		(piece) => piece.target || /\p{L}/u.test(piece.letters),
	);
	const tiers = shown.map(classifyTier);

	return shown.map((piece, index) => {
		const tier = tiers[index] ?? "glue";
		const prev = index > 0 ? shown[index - 1] : undefined;
		const prevTier = index > 0 ? (tiers[index - 1] ?? "glue") : undefined;
		const showPlus =
			prev !== undefined &&
			prevTier !== undefined &&
			shouldShowPlusBetween(prev, prevTier, tier);
		const key = morphemeTargetKey(piece.target);
		const highlighted = Boolean(
			highlightedTargetKey && key && key === highlightedTargetKey,
		);
		return (
			<Fragment key={`${index}:${piece.letters}`}>
				{showPlus ? (
					<span
						aria-hidden="true"
						data-constituent-plus=""
						className={SEPARATOR}
					>
						+
					</span>
				) : null}
				<ConstituentPill
					piece={piece}
					tier={tier}
					language={language}
					follow={follow}
					highlighted={highlighted}
					onHoverTargetKey={onHoverTargetKey}
				/>
			</Fragment>
		);
	});
}

/** The Constituents line: one level down, each part visually differentiated by tier. */
export function ConstituentsLine({
	pieces,
	ownerFamily,
	language,
	follow,
	highlightedTargetKey,
	onHoverTargetKey,
}: {
	readonly pieces: readonly Constituent[];
	readonly ownerFamily: string;
	readonly language: string;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly highlightedTargetKey?: string | null;
	readonly onHoverTargetKey?: (key: string | null) => void;
}) {
	const phraseme = ownerFamily === "Locution" || ownerFamily === "Saying";
	return (
		<div
			data-breakdown-line="constituents"
			lang={language}
			dir={dirOf(language)}
			className={
				phraseme
					? "text-pretty"
					: "flex flex-wrap items-center gap-1.5 text-pretty"
			}
		>
			{phraseme ? (
				<PhrasemeConstituents pieces={pieces} follow={follow} />
			) : (
				<DictionaryForms
					pieces={pieces}
					language={language}
					follow={follow}
					highlightedTargetKey={highlightedTargetKey}
					onHoverTargetKey={onHoverTargetKey}
				/>
			)}
		</div>
	);
}
