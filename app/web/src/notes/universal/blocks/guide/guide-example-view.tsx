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
		"rounded-[3px] bg-amber-500/15 px-0.5 font-medium underline decoration-amber-500/70 decoration-2 underline-offset-2",
	effect: "rounded-[3px] bg-sky-500/15 px-0.5 font-medium underline decoration-sky-500/70 decoration-2 underline-offset-2",
	contrast:
		"rounded-[3px] bg-rose-500/15 px-0.5 font-medium underline decoration-rose-500/70 decoration-2 underline-offset-2",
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
	// shaping and niqqud/harakat ligatures stay intact (ADR 0058).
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

function ExampleLine({
	example,
	language,
	isContrast = false,
}: {
	readonly example: GuideExampleBase;
	readonly language: string;
	readonly isContrast?: boolean;
}) {
	const dir = dirOf(language);
	const sep = tokenSeparator(language);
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
				isContrast ? "mt-2 border-t border-border/60 pt-2" : undefined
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
				<bdi
					dir={dir}
					lang={language}
					className={
						example.ungrammatical
							? "text-[0.95rem] leading-snug text-ink-soft line-through decoration-destructive/60"
							: "text-[0.95rem] leading-snug text-ink"
					}
				>
					{example.tokens.map((token, index) => {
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
				{example.variety ? (
					<span className="rounded border border-border/70 px-1 py-0.5 text-[0.7rem] text-ink-faint">
						{example.variety}
					</span>
				) : null}
			</div>

			{example.plainTarget ? (
				<div className="mt-0.5 text-xs text-ink-faint">
					<span className="mr-1.5">Plain:</span>
					<bdi dir={dir} lang={language}>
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
							className="rounded bg-muted/70 px-1.5 py-0.5 font-mono text-[0.72rem] text-ink-soft"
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
 * (ADR 0058). Supports German/Dutch sub-word highlights, Japanese `<ruby>`,
 * Arabic/Hebrew unbroken RTL spans + `plainTarget`, and optional contrast pairs.
 */
export function GuideExampleView({
	example,
	language,
}: {
	readonly example: GuideExample;
	readonly language: string;
}) {
	return (
		<div
			data-slot="guide-example"
			className="rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5"
		>
			<ExampleLine example={example} language={language} />
			{example.contrast ? (
				<ExampleLine
					example={example.contrast}
					language={language}
					isContrast
				/>
			) : null}
		</div>
	);
}
