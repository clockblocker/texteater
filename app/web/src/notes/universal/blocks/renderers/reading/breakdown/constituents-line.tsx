import { LinkButton } from "lego";
import { Fragment, type ReactNode } from "react";

import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { dirOf } from "../../../../../../../shared/text-direction";
import type { NoteDataFor } from "../../../../note/data";

export type BreakdownData = NonNullable<NoteDataFor<"Reading">["breakdown"]>;
type Constituent = NonNullable<BreakdownData["constituents"]>[number];
type BreakdownTarget = NonNullable<Constituent["target"]>;

const CHIP_CLASSES =
	"inline-flex items-baseline rounded-[6px] border-0 bg-control-rest px-2 py-0.5 text-[0.9375em] font-[480] transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.96] active:bg-control-press motion-reduce:transition-none hover-fine:hover:bg-control-hover [[data-resting]_&]:bg-transparent [[data-resting]_&]:px-0 [[data-resting]_&]:py-0 [[data-resting]_&]:text-ink-muted [[data-resting]_&]:font-normal";

/**
 * One linked piece. A stored part opens its Note; a pending one opens its
 * Shadow Note in the Shadow tone, as a pending relation target does.
 */
function PieceLink({
	target,
	follow,
	label,
	chip = false,
	children,
}: {
	readonly target: BreakdownTarget;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly label?: string;
	readonly chip?: boolean;
	readonly children: ReactNode;
}) {
	const { link } = target;
	if (!link) return <span>{children}</span>;
	return (
		<LinkButton
			tone={link.kind === "Shadow" ? "shadow" : "link"}
			data-chip={chip ? "" : undefined}
			className={chip ? CHIP_CLASSES : "rounded-sm"}
			aria-label={label}
			onClick={() => follow(link)}
		>
			{children}
		</LinkButton>
	);
}

/** `+` and `·` between parts: quiet separator across both Card and Sheet. */
const SEPARATOR = "text-ink-faint";

function Filler({
	chip = false,
	children,
}: {
	readonly chip?: boolean;
	readonly children: ReactNode;
}) {
	return (
		<span
			className={
				chip
					? "inline-flex items-baseline rounded-[6px] border-0 bg-control-rest/60 px-2 py-0.5 text-[0.9375em] text-ink-muted [[data-resting]_&]:bg-transparent [[data-resting]_&]:px-0 [[data-resting]_&]:py-0"
					: "text-ink-muted"
			}
		>
			{children}
		</span>
	);
}

/**
 * A phraseme's parts as its wording reads (ADR 0050): each word links to its
 * unit, `·` stands between words, and a fused word keeps its letters together
 * with each component linked apart (`i` → `in`, `m Pfeffer` → `Pfeffer`).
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
				<Filler key={key}>
					<bdi>{piece.letters}</bdi>
				</Filler>
			);
		}
		return (
			<PieceLink
				key={key}
				target={piece.target}
				follow={follow}
				label={
					piece.letters === piece.target.canonicalForm
						? undefined
						: `${piece.letters}, ${piece.target.canonicalForm}`
				}
			>
				<bdi>{piece.letters}</bdi>
			</PieceLink>
		);
	});
}

/**
 * A word's parts by their Canonical Forms, en.wiktionary's `ver- + Arzt +
 * en`: the citation ending stays unlinked filler, and a hyphen or space
 * inside the word is left out.
 */
function DictionaryForms({
	pieces,
	follow,
}: {
	readonly pieces: readonly Constituent[];
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	const shown = pieces.filter(
		(piece) => piece.target || /\p{L}/u.test(piece.letters),
	);
	return shown.map((piece, index) => (
		<Fragment key={`${index}:${piece.letters}`}>
			{index > 0 ? (
				<span aria-hidden="true" className={SEPARATOR}>
					+
				</span>
			) : null}
			{piece.target ? (
				<PieceLink
					target={piece.target}
					follow={follow}
					chip
					label={
						piece.target.canonicalForm === piece.letters
							? undefined
							: `${piece.target.canonicalForm}, shown as ${piece.letters}`
					}
				>
					<bdi>{piece.target.canonicalForm}</bdi>
				</PieceLink>
			) : (
				<Filler chip>
					<bdi>{piece.letters}</bdi>
				</Filler>
			)}
		</Fragment>
	));
}

/** The Constituents line: one level down, each part one click away. */
export function ConstituentsLine({
	pieces,
	ownerFamily,
	language,
	follow,
}: {
	readonly pieces: readonly Constituent[];
	readonly ownerFamily: string;
	readonly language: string;
	readonly follow: (target: WorkspaceTarget) => void;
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
				<DictionaryForms pieces={pieces} follow={follow} />
			)}
		</div>
	);
}
