export type GenderLinkTone =
	| "link"
	| "feminine"
	| "masculine"
	| "neuter"
	| "common";

type PragmaticPillsProps = {
	readonly register?: string;
	readonly attitude?: string;
	readonly variety?: readonly string[];
	readonly className?: string;
};

const GENDER_TO_TONE: Readonly<Record<string, GenderLinkTone>> = {
	Masc: "masculine",
	Fem: "feminine",
	Neut: "neuter",
	Com: "common",
	Common: "common",
};

/** Maps a grammatical gender token (`Masc`/`Fem`/`Neut`/`Common`) to a `LinkButton` tone. */
export function genderToLinkTone(gender?: string): GenderLinkTone {
	if (!gender) return "link";
	return GENDER_TO_TONE[gender] ?? "link";
}

const REGISTER_LABELS: Readonly<Record<string, string>> = {
	Vulgar: "vulgar",
	Slang: "slang",
	Colloquial: "colloquial",
	Formal: "formal",
	Literary: "literary",
	Archaic: "archaic",
};

const ATTITUDE_LABELS: Readonly<Record<string, string>> = {
	Pejorative: "pejorative",
	Jocular: "jocular",
	Euphemistic: "euphemistic",
	Affectionate: "affectionate",
};

const FACET_VALUE_LABELS: Readonly<Record<string, string>> = {
	PositionZero: "Position 0",
	V2Inversion: "V2 inversion",
	VerbFinal: "Verb-final",
	AccOrDat: "Acc / Dat",
	Acc: "Accusative",
	Dat: "Dative",
	Gen: "Genitive",
	Nom: "Nominative",
	Additive: "Additive",
	Adversative: "Adversative",
	Alternative: "Alternative",
	Causal: "Causal",
	Comparative: "Comparative",
	Concessive: "Concessive",
	Conditional: "Conditional",
	Consecutive: "Consecutive",
	Contrastive: "Contrastive",
	Final: "Purpose",
	Instrument: "Instrumental",
	Modal: "Modal",
	Restrictive: "Restrictive",
	Temporal: "Temporal",
	Declarative: "Declarative",
	Imperative: "Imperative",
	Interrogative: "Question",
	Exclamative: "Exclamative",
	Wish: "Wish",
	SharedKnowledge: "Shared knowledge",
	Surprise: "Surprise",
	Softening: "Softening",
	Resignation: "Resignation",
	Impatience: "Impatience",
	Reassurance: "Reassurance",
	Emphasis: "Emphasis",
	Warning: "Warning",
	Doubt: "Doubt",
	PrepositionCase: "Prep + Case",
	Preposition: "Preposition",
	Case: "Case",
	Reflexive: "Reflexive",
	Clause: "Clause / Infinitive",
};

/** Formats a typed enum facet value into clean editorial label copy. */
export function formatFacetValue(value: string): string {
	const mapped = FACET_VALUE_LABELS[value];
	if (mapped) return mapped;
	return value
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/[_-]+/g, " ")
		.trim();
}

/**
 * Calm pragmatic pill group for non-neutral `register`, orthogonal `attitude`,
 * and `variety` tags (ADR 0059). Omits `"Neutral"` register automatically.
 */
export function PragmaticPills({
	register,
	attitude,
	variety,
	className = "",
}: PragmaticPillsProps) {
	const registerLabel =
		register && register !== "Neutral"
			? (REGISTER_LABELS[register] ?? register.toLowerCase())
			: null;
	const attitudeLabel = attitude
		? (ATTITUDE_LABELS[attitude] ?? attitude.toLowerCase())
		: null;
	const varietyLabel =
		variety && variety.length > 0 ? variety.join(" · ") : null;

	if (!registerLabel && !attitudeLabel && !varietyLabel) return null;

	return (
		<span
			data-slot="pragmatic-pills"
			className={`inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 ${className}`.trim()}
		>
			{registerLabel ? (
				<span className="text-[0.6875rem] leading-none font-medium text-ink-muted">
					{registerLabel}
				</span>
			) : null}
			{attitudeLabel ? (
				<span className="text-[0.6875rem] leading-none font-medium text-accent-amber">
					{attitudeLabel}
				</span>
			) : null}
			{varietyLabel ? (
				<span className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.02em] text-ink-faint">
					{varietyLabel}
				</span>
			) : null}
		</span>
	);
}

/** Visitor encounter state readout: calm numeric count when seen, faint `New` when unmet (zero inert box chrome). */
export function EncounterPill({
	encounterCount,
	isEncountered,
}: {
	readonly encounterCount?: number;
	readonly isEncountered?: boolean;
}) {
	const count = encounterCount ?? 0;
	const seen = isEncountered ?? count > 0;
	if (seen) {
		return (
			<span
				data-slot="encounter-pill"
				data-encountered="true"
				title={
					count > 0
						? `Encountered ${count} ${count === 1 ? "time" : "times"} in your reading`
						: "Encountered in your reading"
				}
				className="inline-flex shrink-0 items-center font-mono text-[0.6875rem] leading-none font-medium tabular-nums text-accent-emerald"
			>
				{count > 0 ? `${count}×` : "Seen"}
			</span>
		);
	}
	return (
		<span
			data-slot="encounter-pill"
			data-encountered="false"
			className="inline-flex shrink-0 items-center text-[0.6875rem] leading-none font-medium text-ink-faint"
		>
			New
		</span>
	);
}

/** Shared Whisper-Chrome toggle chip for showing or hiding dimmed unmet items inside Lenses and Relations. */
export function UnmetGapsToggle({
	checked,
	onToggle,
	unmetCount,
	label = "Show unmet gaps",
}: {
	readonly checked: boolean;
	readonly onToggle: () => void;
	readonly unmetCount?: number;
	readonly label?: string;
}) {
	return (
		<button
			type="button"
			data-slot="unmet-gaps-toggle"
			aria-pressed={checked}
			onClick={onToggle}
			className={`inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border-0 px-2.5 py-1 text-xs font-medium transition-[color,background-color,scale] duration-150 active:scale-[0.96] active:bg-control-press motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
				checked
					? "bg-control-active text-ink"
					: "bg-control-rest text-ink-soft hover-fine:hover:bg-control-hover hover-fine:hover:text-ink"
			}`}
		>
			<span
				aria-hidden="true"
				className={`size-1.5 rounded-full ${
					checked ? "bg-link" : "bg-ink-faint/60"
				}`}
			/>
			<span>{label}</span>
			{unmetCount !== undefined && unmetCount > 0 ? (
				<span className="font-mono text-[0.6875rem] tabular-nums text-ink-faint">
					{unmetCount}
				</span>
			) : null}
		</button>
	);
}
