import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
	Badge,
	GrammarChip,
	Ipa,
	LinkButton,
	NoteAnnotationField,
	NoteAside,
	NoteBone,
	NoteFrame,
	NoteList,
	NoteLoadMore,
	NoteProse,
	NoteSection,
	NoteTags,
	NoteTitle,
	NoteTranslationList,
	NoteTranslationRow,
	Quote,
	ReferenceTable,
} from "../src";
import { NoteSurface } from "../src/molecules/note-surface";

describe("unified Note molecules", () => {
	test("renders cohesive Card and Sheet molecules with semantic markup and zero legacy compact forks", () => {
		for (const form of ["card", "sheet"] as const) {
			const markup = renderToStaticMarkup(
				<NoteFrame form={form} underHeading frameLabel="Reading Note">
					<NoteSection label="In context">
						<Quote onFollow={() => {}}>
							<span>Die Bank ist offen.</span>
						</Quote>
					</NoteSection>
					<NoteSection label="Translations">
						<NoteTranslationList>
							<NoteTranslationRow language="en">
								bank
							</NoteTranslationRow>
							<NoteTranslationRow language="ru">
								банк
							</NoteTranslationRow>
						</NoteTranslationList>
					</NoteSection>
					<NoteSection label="Definition">
						<NoteProse>Ein Geldinstitut.</NoteProse>
					</NoteSection>
					<NoteSection
						label="Margin note"
						labelFor="note-margin-field"
						visibility="sheet"
					>
						<NoteAnnotationField
							id="note-margin-field"
							value=""
							placeholder="Jot a memory hook…"
							readOnly
						/>
					</NoteSection>
					<NoteList gap="tight">
						<li>
							<LinkButton>Bank</LinkButton>
							<NoteAside>Noun · feminine</NoteAside>
						</li>
					</NoteList>
					<NoteLoadMore
						label="Load more passages"
						isLoading={false}
						onLoadMore={null}
					/>
					<Ipa transcription="baŋk" />
					<NoteTags>
						<span>Noun</span>
						<span>feminine (die)</span>
					</NoteTags>
				</NoteFrame>,
			);

			expect(markup).toContain(`data-note-surface="${form}"`);
			expect(markup).not.toContain("--note-morph");
			expect(markup).toContain('data-slot="note-section-label"');
			expect(markup).toContain('data-slot="note-translation-list"');
			if (form === "sheet") {
				expect(markup).toContain('data-slot="note-annotation-field"');
				expect(markup).toContain('data-slot="load-more"');
			} else {
				expect(markup).not.toContain(
					'data-slot="note-annotation-field"',
				);
				expect(markup).not.toContain('data-slot="load-more"');
			}
			expect(markup).toContain("not-italic");
			expect(markup).toContain("<blockquote");
			expect(markup).not.toContain("tracking-[-0.012em]");
			expect(markup).not.toContain("compact:italic");
			expect(markup).not.toContain("compact:border-s-[3px]");
			expect(markup).not.toContain("compact:hidden");
		}
	});

	test("wires NoteSection aria-labelledby automatically and nests <label> inside <h2> when labelFor is passed", () => {
		const markup = renderToStaticMarkup(
			<NoteFrame form="sheet" frameLabel="Section A11y">
				<NoteSection label="Definition">
					<NoteProse>Ein Platz.</NoteProse>
				</NoteSection>
				<NoteSection label="Margin note" labelFor="margin-input">
					<NoteAnnotationField id="margin-input" value="" readOnly />
				</NoteSection>
				<NoteSection aria-label="Explicit" label="Explicit">
					<NoteProse>Preserved explicit aria-label.</NoteProse>
				</NoteSection>
			</NoteFrame>,
		);

		// First section links `<section aria-labelledby="id">` to `<h2 id="id">`, with no duplicate `aria-label`.
		const autoSection = markup.match(
			/<section[^>]*aria-labelledby="([^"]+)"[^>]*>.*?<h2[^>]*data-slot="note-section-label"[^>]*id="([^"]+)"[^>]*>Definition<\/h2>/,
		);
		expect(autoSection).not.toBeNull();
		expect(autoSection?.[1]).toBe(autoSection?.[2]);
		expect(autoSection?.[0]).not.toContain("aria-label=");

		// Form section wraps `<label htmlFor="margin-input">` inside `<h2 data-slot="note-section-label">`.
		expect(markup).toMatch(
			/<h2[^>]*data-slot="note-section-label"[^>]*id="[^"]+"[^>]*><label for="margin-input"[^>]*>Margin note<\/label><\/h2>/,
		);

		// Explicit `aria-label` is preserved without also injecting `aria-labelledby`.
		expect(markup).toMatch(/<section[^>]*aria-label="Explicit"[^>]*>/);
		expect(markup).not.toMatch(
			/<section[^>]*aria-label="Explicit"[^>]*aria-labelledby=/,
		);
	});

	test("renders Quote as semantic <blockquote> in both static and interactive modes", () => {
		const staticMarkup = renderToStaticMarkup(
			<Quote>
				<span>Am Marktplatz.</span>
			</Quote>,
		);
		const interactiveMarkup = renderToStaticMarkup(
			<Quote onFollow={() => {}}>
				<span>Am Marktplatz.</span>
			</Quote>,
		);

		expect(staticMarkup).toMatch(/^<blockquote[^>]*data-slot="quote"/);
		expect(staticMarkup).toContain('data-quote-static=""');
		expect(staticMarkup).toContain("decoration-link/55");
		expect(staticMarkup).toContain("font-[550]");
		expect(staticMarkup).toContain("[text-decoration-skip-ink:auto]");
		expect(staticMarkup).not.toContain("bg-[color-mix");
		expect(staticMarkup).not.toContain("px-[0.26em]");
		expect(staticMarkup).not.toContain("tracking-[-0.012em]");

		expect(interactiveMarkup).toMatch(/^<blockquote[^>]*data-slot="quote"/);
		expect(interactiveMarkup).toContain('data-slot="quote-surface"');
		expect(interactiveMarkup).toContain('data-slot="quote-passage"');
		expect(interactiveMarkup).toContain("decoration-link/55");
		expect(interactiveMarkup).not.toContain("bg-[color-mix");
		expect(interactiveMarkup).not.toContain("tracking-[-0.012em]");
	});

	test("renders Ipa with lang='und-fonipa' and softened boundary slashes", () => {
		const markup = renderToStaticMarkup(
			<Ipa transcription="ˈmaʁktˌplats" />,
		);
		expect(markup).toContain('data-slot="ipa"');
		expect(markup).toContain('lang="und-fonipa"');
		expect(markup).toContain(
			'<span aria-hidden="true" class="me-[0.05em] text-ink-faint">/</span>ˈmaʁktˌplats<span aria-hidden="true" class="ms-[0.05em] text-ink-faint">/</span>',
		);
	});

	test("renders NoteAnnotationField as a quiet borderless hairline marginalia well", () => {
		const emptyMarkup = renderToStaticMarkup(
			<NoteAnnotationField
				value=""
				placeholder="Margin note — memory hook, nuance, or own example…"
				readOnly
			/>,
		);
		const filledMarkup = renderToStaticMarkup(
			<NoteAnnotationField
				value="Remember der Markt + der Platz."
				placeholder="Margin note — memory hook, nuance, or own example…"
				readOnly
			/>,
		);

		expect(emptyMarkup).toContain('data-slot="note-annotation-well"');
		expect(emptyMarkup).toContain('data-empty="true"');
		expect(emptyMarkup).toContain("border-t border-hairline");
		expect(emptyMarkup).not.toContain("border-dashed");
		expect(emptyMarkup).toContain("placeholder:text-ink-placeholder");
		expect(emptyMarkup).toContain("max-w-[36rem]");
		expect(emptyMarkup).toContain("text-base");
		expect(emptyMarkup).toContain("sm:text-[inherit]");
		expect(emptyMarkup).toContain("focus-visible:ring-2");
		expect(emptyMarkup).toContain("outline-2 outline-transparent");

		expect(filledMarkup).toContain('data-empty="false"');
		expect(filledMarkup).toContain("border-transparent bg-transparent");
		expect(filledMarkup).toContain("leading-[1.55]");
	});

	test("renders quiet borderless NoteTags colophon, NoteProse with 1.55 leading, NoteBone with bg-skeleton, and LinkButton with hit expansion", () => {
		const markup = renderToStaticMarkup(
			<NoteFrame form="sheet" frameLabel="Craft Check">
				<NoteProse>Ein offener Platz.</NoteProse>
				<NoteBone className="w-20" />
				<LinkButton>Markt</LinkButton>
				<NoteTranslationList>
					<NoteTranslationRow language="pt-br">
						praça do mercado
					</NoteTranslationRow>
				</NoteTranslationList>
				<NoteTags>
					<span>Noun</span>
					<span>masculine (der)</span>
				</NoteTags>
			</NoteFrame>,
		);

		expect(markup).toContain(
			'data-slot="note-tags" class="flex flex-wrap items-center text-[11.5px] leading-normal font-normal text-ink-faint"',
		);
		expect(markup).not.toContain("ring-border-pill");
		expect(markup).toContain("leading-[1.55]");
		expect(markup).toContain("bg-skeleton");
		expect(markup).not.toContain("bone-sheen");
		expect(markup).toContain("before:-inset-y-[0.25em]");
		expect(markup).toContain("touch-manipulation");
		expect(markup).toContain("[--link:var(--word-known)]");
		expect(markup).toContain("font-mono text-[0.6875rem]");
	});

	test("renders Whisper-Chrome GrammarChip kinds, NoteTitle neutral default vs gender tones, and borderless Badge", () => {
		const linkChip = renderToStaticMarkup(
			<GrammarChip label="Accusative" onClick={() => {}} />,
		);
		expect(linkChip).toContain('data-chip-kind="link"');
		expect(linkChip).toContain("bg-control-rest");
		expect(linkChip).toContain('data-slot="grammar-chip-chevron"');
		expect(linkChip).not.toContain("aria-pressed");

		const toggleChip = renderToStaticMarkup(
			<GrammarChip label="Dat" active onClick={() => {}} />,
		);
		expect(toggleChip).toContain('data-chip-kind="toggle"');
		expect(toggleChip).toContain('aria-pressed="true"');
		expect(toggleChip).toContain("bg-control-active");
		expect(toggleChip).not.toContain('data-slot="grammar-chip-chevron"');

		const staticChip = renderToStaticMarkup(
			<GrammarChip label="Inert label" />,
		);
		expect(staticChip).toContain('data-static="true"');
		expect(staticChip).not.toContain("bg-control-rest");
		expect(staticChip).not.toContain("<button");

		const defaultTitle = renderToStaticMarkup(
			<NoteTitle>unterschiedlichen</NoteTitle>,
		);
		expect(defaultTitle).toContain("text-ink");
		expect(defaultTitle).not.toContain("text-link");

		const femTitle = renderToStaticMarkup(
			<NoteTitle tone="feminine">Frau</NoteTitle>,
		);
		expect(femTitle).toContain("text-gender-feminine");

		const badgeMarkup = renderToStaticMarkup(<Badge>A2</Badge>);
		expect(badgeMarkup).not.toContain("border-");
		expect(badgeMarkup).not.toContain("ring-");
	});

	test("nested NoteFrame inherits discrete surface form from a managed outer NoteSurface", () => {
		const markup = renderToStaticMarkup(
			<NoteSurface managed form="card">
				<NoteFrame frameLabel="Nested Note">
					<NoteSection label="Definition">
						<NoteProse>Prose</NoteProse>
					</NoteSection>
					<NoteSection label="Sheet only" visibility="sheet">
						<NoteProse>Hidden on card</NoteProse>
					</NoteSection>
				</NoteFrame>
			</NoteSurface>,
		);

		expect(markup).toContain('data-note-surface="card"');
		expect(markup).not.toContain('data-note-surface="sheet"');
		expect(markup).not.toContain("Hidden on card");
	});

	test("ReferenceTable renders grammatical gender tones on column headers, row headers, and cell emphases", () => {
		const markup = renderToStaticMarkup(
			<ReferenceTable<string>
				caption="Gender tokens"
				language="de"
				columns={[
					{ label: "M", tone: "masculine" },
					{ label: "F", tone: "feminine" },
					{ label: "N", tone: "neuter" },
					{ label: "C", tone: "common" },
				]}
				rows={[
					{
						label: "der (Masc)",
						tone: "masculine",
						cells: [
							{ emphasis: "masculine", payload: "der" },
							{ emphasis: "feminine", payload: "die" },
							{ emphasis: "neuter", payload: "das" },
							{ emphasis: "common", payload: "de" },
						],
					},
					{
						label: "die (Fem)",
						tone: "feminine",
						targetGuideId: "de/gender",
						cells: [
							{ emphasis: "baseline", payload: "—" },
							{ emphasis: "baseline", payload: "—" },
							{ emphasis: "baseline", payload: "—" },
							{ emphasis: "baseline", payload: "—" },
						],
					},
				]}
				onNavigateGuide={() => {}}
				renderCell={(cell) => cell}
			/>,
		);

		expect(markup).toContain('data-column-tone="masculine"');
		expect(markup).toContain("text-guide-masc-ink");
		expect(markup).toContain('data-column-tone="feminine"');
		expect(markup).toContain("text-guide-fem-ink");
		expect(markup).toContain('data-column-tone="neuter"');
		expect(markup).toContain("text-guide-neut-ink");
		expect(markup).toContain('data-column-tone="common"');
		expect(markup).toContain("text-guide-comm-ink");
		expect(markup).toContain('data-row-tone="masculine"');
		expect(markup).toContain('data-row-tone="feminine"');
		expect(markup).toContain('data-emphasis="masculine"');
		expect(markup).toContain("bg-guide-masc-bg text-guide-masc-ink");
		expect(markup).toContain('data-emphasis="feminine"');
		expect(markup).toContain("bg-guide-fem-bg text-guide-fem-ink");
		expect(markup).toContain('data-emphasis="neuter"');
		expect(markup).toContain("bg-guide-neut-bg text-guide-neut-ink");
		expect(markup).toContain('data-emphasis="common"');
		expect(markup).toContain("bg-guide-comm-bg text-guide-comm-ink");
	});
});
