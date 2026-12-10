import { describe, expect, test } from "bun:test";
import { NoteSection, NoteSurfaceOnly } from "lego";
import { renderToStaticMarkup } from "react-dom/server";
import {
	PresentationContent,
	PresentationHostProvider,
	PresentationLayout,
} from "./presentation-content";

const noopControl = {
	label: "Action",
	enabled: true,
	onPress: () => {},
};

describe("discrete PresentationContent and PresentationLayout", () => {
	test("renders Card form with compact surface, clip fade, card title typography, and zero Cover chrome or --note-morph", () => {
		const html = renderToStaticMarkup(
			<PresentationContent
				form="card"
				columnRem={44}
				heading={<span>die Bank</span>}
				body={
					<>
						<NoteSection label="Meaning">
							<span>bench</span>
						</NoteSection>
						<NoteSection label="Details" visibility="sheet">
							<span>sheet-only-section</span>
						</NoteSection>
						<NoteSurfaceOnly surface="sheet">
							<span>sheet-only-fragment</span>
						</NoteSurfaceOnly>
					</>
				}
				chrome={{ back: noopControl, clear: noopControl }}
			/>,
		);

		expect(html).toContain('data-note-surface="card"');
		expect(html).toContain('data-density="compact"');
		expect(html).toContain("die Bank");
		expect(html).toContain("bench");
		expect(html).toContain("data-card-clip-fade");
		expect(html).toContain("--note-title-size:1.125rem");
		expect(html).not.toContain('data-heading-chrome="back"');
		expect(html).not.toContain('data-heading-chrome="clear"');
		expect(html).not.toContain("sheet-only-section");
		expect(html).not.toContain("sheet-only-fragment");
		expect(html).not.toContain("--note-morph");
		expect(html).not.toContain("data-morphing");
		expect(html).not.toContain("data-section-chrome");
	});

	test("renders tail-below with Heading row at foot (order:2), calmer tail typography, and no clip fade", () => {
		const html = renderToStaticMarkup(
			<PresentationContent
				form="tail-below"
				columnRem={44}
				heading={<span>gehen</span>}
				body={<div>body</div>}
			/>,
		);

		expect(html).toContain('data-note-surface="card"');
		expect(html).toContain("order:2");
		expect(html).toContain("--note-title-size:0.9375rem");
		expect(html).toContain("--note-title-weight:520");
		expect(html).not.toContain("data-card-clip-fade");
	});

	test("renders Cover form with comfortable sheet surface, Cover chrome, fold transition, and Sheet-only content", () => {
		const html = renderToStaticMarkup(
			<PresentationContent
				form="cover"
				columnRem={50}
				heading={<span>die Bank</span>}
				body={
					<>
						<NoteSection label="Details" visibility="sheet">
							<span>sheet-only-section</span>
						</NoteSection>
						<NoteSurfaceOnly surface="sheet">
							<span>sheet-only-fragment</span>
						</NoteSurfaceOnly>
					</>
				}
				chrome={{
					back: noopControl,
					clear: noopControl,
					dock: noopControl,
				}}
			/>,
		);

		expect(html).toContain('data-note-surface="sheet"');
		expect(html).toContain('data-density="comfortable"');
		expect(html).toContain('data-title-fold-transition="true"');
		expect(html).toContain('data-heading-chrome="back"');
		expect(html).toContain('data-heading-chrome="dock"');
		expect(html).toContain('data-heading-chrome="clear"');
		expect(html).toContain("sheet-only-section");
		expect(html).toContain("sheet-only-fragment");
		expect(html).not.toContain("data-card-clip-fade");
		expect(html).not.toContain("--note-morph");
		expect(html).not.toContain("data-morphing");
	});

	test("renders Ground with collapsed heading row and Right Inspector Sheet with inlineHeading inside scroller", () => {
		const groundHtml = renderToStaticMarkup(
			<PresentationContent
				form="ground"
				columnRem={50}
				heading={<span>Ignored Ground Heading</span>}
				body={<main>Scroll prose</main>}
			/>,
		);
		expect(groundHtml).toContain('data-note-surface="sheet"');
		expect(groundHtml).toContain("height:0rem");
		expect(groundHtml).not.toContain("Ignored Ground Heading");

		const inspectorHtml = renderToStaticMarkup(
			<PresentationHostProvider
				value={{ form: "sheet", columnRem: 50, inlineHeading: true }}
			>
				<PresentationLayout heading={<h1>Inspector Title</h1>}>
					<p>Inspector Body</p>
				</PresentationLayout>
			</PresentationHostProvider>,
		);
		expect(inspectorHtml).toContain('data-note-surface="sheet"');
		expect(inspectorHtml).toContain("Inspector Title");
		expect(inspectorHtml).toContain("Inspector Body");
		expect(inspectorHtml).not.toContain('data-heading-chrome="clear"');
	});

	test("PresentationLayout renders heading and children directly outside any host", () => {
		const html = renderToStaticMarkup(
			<PresentationLayout heading={<h1>Standalone</h1>}>
				<p>Content</p>
			</PresentationLayout>,
		);
		expect(html).toBe("<h1>Standalone</h1><p>Content</p>");
	});
});
