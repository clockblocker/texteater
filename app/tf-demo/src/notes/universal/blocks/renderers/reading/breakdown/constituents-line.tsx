import { LinkButton } from "lego";
import { Fragment, type ReactNode } from "react";

import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { dirOf } from "../../../../../../../shared/text-direction";
import type { NoteDataFor } from "../../../../note/data";

export type BreakdownData = NonNullable<NoteDataFor<"Reading">["breakdown"]>;
type Constituent = NonNullable<BreakdownData["constituents"]>[number];
type BreakdownTarget = NonNullable<Constituent["target"]>;

/**
 * One linked piece. A stored part opens its Note; a pending one opens its
 * Shadow Note in the Shadow tone, as a pending relation target does.
 */
function PieceLink({
	target,
	follow,
	label,
	children,
}: {
	readonly target: BreakdownTarget;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly label?: string;
	readonly children: ReactNode;
}) {
	const { link } = target;
	if (!link) return <span>{children}</span>;
	return (
		<LinkButton
			tone={link.kind === "Shadow" ? "shadow" : "link"}
			className="rounded-sm"
			aria-label={label}
			onClick={() => follow(link)}
		>
			{children}
		</LinkButton>
	);
}

/** `+` and `·` between parts: quiet separator across both Card and Sheet. */
const SEPARATOR = "text-ink-faint";

function Filler({ children }: { readonly children: ReactNode }) {
	return <span className="text-ink-muted">{children}</span>;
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
			{index > 0 ? <span className={SEPARATOR}>{"\u00A0+ "}</span> : null}
			{piece.target ? (
				<PieceLink
					target={piece.target}
					follow={follow}
					label={
						piece.target.canonicalForm === piece.letters
							? undefined
							: `${piece.target.canonicalForm}, shown as ${piece.letters}`
					}
				>
					<bdi>{piece.target.canonicalForm}</bdi>
				</PieceLink>
			) : (
				<Filler>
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
			className="text-pretty"
		>
			{phraseme ? (
				<PhrasemeConstituents pieces={pieces} follow={follow} />
			) : (
				<DictionaryForms pieces={pieces} follow={follow} />
			)}
		</div>
	);
}
