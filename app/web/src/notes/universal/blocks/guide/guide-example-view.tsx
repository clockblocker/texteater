import { Fragment, type ReactNode } from "react";
import type {
	ExampleSegment,
	ExampleToken,
	GuideExample,
	HighlightRole,
	MorphHint,
} from "../../../../../shared/guide-types";
import { dirOf } from "../../../../../shared/text-direction";

type GuideExampleBase = Omit<GuideExample, "contrast">;

const ROLE_CLASS: Readonly<Record<HighlightRole, string>> = {
	trigger:
		"rounded-[3px] bg-guide-trigger-bg px-0.5 font-medium text-guide-trigger-ink underline decoration-guide-trigger-ink/60 decoration-2 underline-offset-2",
	effect: "rounded-[3px] bg-guide-effect-bg px-0.5 font-medium text-guide-effect-ink underline decoration-guide-effect-ink/60 decoration-2 underline-offset-2",
	contrast:
		"rounded-[3px] bg-guide-contrast-bg px-0.5 font-medium text-guide-contrast-ink underline decoration-guide-contrast-ink/60 decoration-2 underline-offset-2",
	masculine:
		"rounded-[3px] bg-guide-masc-bg px-0.5 font-medium text-guide-masc-ink underline decoration-guide-masc-ink/60 decoration-2 underline-offset-2",
	feminine:
		"rounded-[3px] bg-guide-fem-bg px-0.5 font-medium text-guide-fem-ink underline decoration-guide-fem-ink/60 decoration-2 underline-offset-2",
	neuter: "rounded-[3px] bg-guide-neut-bg px-0.5 font-medium text-guide-neut-ink underline decoration-guide-neut-ink/60 decoration-2 underline-offset-2",
	common: "rounded-[3px] bg-guide-comm-bg px-0.5 font-medium text-guide-comm-ink underline decoration-guide-comm-ink/60 decoration-2 underline-offset-2",
};

const CJK_NO_SPACE_LANGUAGES = new Set(["ja", "zh"]);

function tokenSeparator(language: string): string {
	return CJK_NO_SPACE_LANGUAGES.has(language.toLowerCase()) ? "" : " ";
}

function isRtlScriptLanguage(language: string): boolean {
	return dirOf(language) === "rtl";
}

function renderReadingText(segment: ExampleSegment): ReactNode {
	const reading = segment.reading;
	if (!reading) return null;
	const mark = segment.readingMark;
	if (
		!mark ||
		mark.start < 0 ||
		mark.end <= mark.start ||
		mark.end > reading.length
	) {
		return reading;
	}
	return (
		<>
			{reading.slice(0, mark.start)}
			<mark className={ROLE_CLASS[mark.role]}>
				{reading.slice(mark.start, mark.end)}
			</mark>
			{reading.slice(mark.end)}
		</>
	);
}

function renderTokenBody(token: ExampleToken, language: string): ReactNode {
	// Never split Arabic/Hebrew tokens across inline spans so contextual
	// shaping and niqqud/harakat ligatures stay intact (ADR 0058 + ADR 0060).
	if (
		isRtlScriptLanguage(language) ||
		!token.segments ||
		token.segments.length === 0
	) {
		return token.text;
	}
	return token.segments.map((segment, index) => {
		const key = `${index}:${segment.text}`;
		const baseNode = segment.reading ? (
			<ruby>
				{segment.text}
				<rt className="text-[0.65em] text-ink-soft">
					{renderReadingText(segment)}
				</rt>
			</ruby>
		) : (
			segment.text
		);
		if (!segment.role) {
			return <Fragment key={key}>{baseNode}</Fragment>;
		}
		return (
			<span
				key={key}
				data-guide-role={segment.role}
				className={ROLE_CLASS[segment.role]}
			>
				{baseNode}
			</span>
		);
	});
}

function formatMorphHint(hint: MorphHint): string {
	if (hint.kind === "root") {
		return hint.pattern ? `${hint.root} · ${hint.pattern}` : hint.root;
	}
	return hint.expr;
}

/**
 * Gloss-free, script-safe, BiDi-safe (`<bdi>`) target-language span renderer
 * shared by `GuideExampleView`, `ReferenceTable` cells, and `calloutChips`
 * (ADR 0060). Respects `showPointed === false` by showing unvoweled `plain`.
 */
export function TargetSpanView({
	tokens,
	language,
	plain,
	showPointed = true,
	className,
}: {
	readonly tokens: readonly ExampleToken[];
	readonly language: string;
	readonly plain?: string;
	readonly showPointed?: boolean;
	readonly className?: string;
}) {
	const dir = dirOf(language);
	const sep = tokenSeparator(language);

	if (!showPointed && plain !== undefined) {
		return (
			<bdi
				dir={dir}
				lang={language}
				data-target-lang={language}
				className={
					className ? `target-script ${className}` : "target-script"
				}
			>
				{plain}
			</bdi>
		);
	}

	return (
		<bdi
			dir={dir}
			lang={language}
			data-target-lang={language}
			className={
				className ? `target-script ${className}` : "target-script"
			}
		>
			{tokens.map((token, index) => {
				const body = renderTokenBody(token, language);
				const wrapped = token.role ? (
					<span
						data-guide-role={token.role}
						className={ROLE_CLASS[token.role]}
					>
						{body}
					</span>
				) : (
					body
				);
				return (
					<Fragment key={`${index}:${token.text}`}>
						{index > 0 ? sep : null}
						{wrapped}
					</Fragment>
				);
			})}
		</bdi>
	);
}

function ExampleLine({
	example,
	language,
	isContrast = false,
	hasContrastPair = false,
}: {
	readonly example: GuideExampleBase;
	readonly language: string;
	readonly isContrast?: boolean;
	readonly hasContrastPair?: boolean;
}) {
	const dir = dirOf(language);
	const morphHints = example.tokens
		.map((t) => t.morphHint)
		.filter((h): h is MorphHint => h !== undefined);

	return (
		<div
			data-slot={
				isContrast ? "guide-example-contrast" : "guide-example-primary"
			}
			data-ungrammatical={example.ungrammatical ? "true" : undefined}
			className={
				isContrast
					? "border-t border-hairline pt-2.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3.5"
					: hasContrastPair
						? "min-w-0"
						: undefined
			}
		>
			<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
				{example.ungrammatical ? (
					<>
						<span
							aria-hidden="true"
							className="select-none font-semibold text-destructive"
						>
							✗
						</span>
						<span className="sr-only">Ungrammatical: </span>
					</>
				) : null}
				<TargetSpanView
					tokens={example.tokens}
					language={language}
					className={
						example.ungrammatical
							? "text-[0.98rem] text-ink-soft line-through decoration-destructive/60"
							: "text-[0.98rem] text-ink"
					}
				/>
				{example.variety ? (
					<span className="rounded border border-hairline px-1 py-0.5 text-[0.7rem] text-ink-faint">
						{example.variety}
					</span>
				) : null}
			</div>

			{example.plainTarget ? (
				<div
					data-target-lang={language}
					className="mt-0.5 text-xs text-ink-faint"
				>
					<span className="mr-1.5">Plain:</span>
					<bdi dir={dir} lang={language} className="target-script">
						{example.plainTarget}
					</bdi>
				</div>
			) : null}

			{example.translit ? (
				<div className="mt-0.5 text-xs italic text-ink-soft">
					{example.translit}
				</div>
			) : null}

			{morphHints.length > 0 ? (
				<div className="mt-1 flex flex-wrap gap-1.5">
					{morphHints.map((hint, index) => (
						<span
							key={`${index}:${formatMorphHint(hint)}`}
							data-slot="guide-morph-hint"
							className="rounded border border-hairline bg-muted/45 px-1.5 py-0.5 font-mono text-[0.72rem] text-ink-soft"
						>
							{formatMorphHint(hint)}
						</span>
					))}
				</div>
			) : null}

			<div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm text-ink-soft">
				<span>{example.gloss}</span>
				{example.literal ? (
					<span className="text-xs text-ink-faint">
						(lit. “{example.literal}”)
					</span>
				) : null}
			</div>
		</div>
	);
}

/**
 * Script-safe, BiDi-safe (`<bdi>`) static example renderer for Authored Guides
 * (ADR 0058 + ADR 0060). Uses OKLCH Lego highlight tokens, script-bucketed
 * target typography, and side-by-side aligned minimal-pair contrast layout.
 */
export function GuideExampleView({
	example,
	language,
}: {
	readonly example: GuideExample;
	readonly language: string;
}) {
	const hasContrast = Boolean(example.contrast);
	return (
		<div
			data-slot="guide-example"
			data-target-lang={language}
			className={
				hasContrast
					? "grid grid-cols-1 gap-2.5 rounded-lg border border-hairline bg-raised/25 px-3.5 py-2.5 sm:grid-cols-2 sm:gap-3.5"
					: "border-l-2 border-l-line py-0.5 pl-3.5"
			}
		>
			<ExampleLine
				example={example}
				language={language}
				hasContrastPair={hasContrast}
			/>
			{example.contrast ? (
				<ExampleLine
					example={example.contrast}
					language={language}
					isContrast
					hasContrastPair
				/>
			) : null}
		</div>
	);
}
