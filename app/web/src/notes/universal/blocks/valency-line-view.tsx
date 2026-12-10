import { Fragment, type ReactNode } from "react";
import type { PatternComplementView, ValencyLinePart } from "./valency-line";
import { ValencyPreposition, ValencySlot } from "./valency-pieces";

/**
 * A Valency Pattern line's (or Surface line's) parts as rendered: a
 * complement and its preposition in the valency styles, a separable prefix
 * split off by a muted bar.
 */
export function ValencyLineView({
	parts,
}: {
	readonly parts: readonly ValencyLinePart[];
}) {
	return parts.map((part, index) => (
		<Fragment key={`${index}:${part.part}`}>
			{index > 0 ? (part.separator ?? " ") : null}
			{renderPart(part)}
		</Fragment>
	));
}

function renderPart(part: ValencyLinePart): ReactNode {
	switch (part.part) {
		case "Head":
			return part.prefix ? (
				<AttachedPrefix prefix={part.prefix} verb={part.text} />
			) : (
				part.text
			);
		case "Expletive":
			return (
				<span
					data-slot="valency-expletive"
					className="font-normal text-ink-soft"
				>
					{part.text}
				</span>
			);
		case "Reflexive":
			return (
				<>
					{part.text}
					{part.case ? (
						<>
							{" "}
							<span
								data-slot="valency-reflexive-case"
								className="text-[0.8em] text-ink-muted"
							>
								({part.case})
							</span>
						</>
					) : null}
				</>
			);
		case "Fixed":
			return part.text;
		case "Preposition":
			return <ValencyPreposition>{part.text}</ValencyPreposition>;
		case "Complement":
			return renderComplement(part.complement);
	}
}

function renderComplement(complement: PatternComplementView): ReactNode {
	const joiner = complement.joiner ?? " ";
	const before =
		complement.before !== undefined
			? complement.before
			: complement.kind === "Case"
				? complement.preposition
				: complement.marker;
	const after = complement.after ?? null;
	const slot =
		complement.kind === "Case" ? (
			<ValencySlot>{complement.token}</ValencySlot>
		) : (
			<ValencySlot variant="placeholder">{complement.text}</ValencySlot>
		);
	return (
		<>
			{before ? (
				<>
					<ValencyPreposition>{before}</ValencyPreposition>
					{joiner}
				</>
			) : null}
			{slot}
			{after ? (
				<>
					{joiner}
					<ValencyPreposition>{after}</ValencyPreposition>
				</>
			) : null}
		</>
	);
}

/** A separable prefix on its verb, split off by a muted bar: `auf|passen`, `op|bellen`. */
export function AttachedPrefix({
	prefix,
	verb,
}: {
	readonly prefix: string;
	readonly verb: string;
}) {
	return (
		<>
			{prefix}
			<span className="text-ink-muted">|</span>
			{verb.slice(prefix.length)}
		</>
	);
}
