import "./support/dom";
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import type { Id } from "../convex/_generated/dataModel";
import type { GuideAccumulatorData } from "../src/views/guide-accumulator-section";
import {
	type GuideDetailData,
	GuideSheetContent,
} from "../src/views/guide-sheet-view";
import {
	HubSpokeLensContent,
	type HubSpokeLensData,
} from "../src/views/lenses/hub-spoke-lens";
import type { WorkspaceTarget } from "../src/workspace/workspace-subject";

afterEach(cleanup);

describe("Ticket #1510: Clickable Morpheme Formal Cues & Live Guide Accumulators", () => {
	test("Morpheme Hub renders clickable single-sense formal cue pill, hides redundant seeGuide chip, and isolates multi-sense cues per sense", () => {
		const opened: WorkspaceTarget[] = [];

		// 1. Single-sense `-chen` with `always das (Neut)` formal cue covering `de/gender`
		const chenHub: HubSpokeLensData = {
			language: "de",
			canonicalForm: "-chen",
			family: "Morpheme",
			kind: "Suffix",
			explanationLanguage: "en",
			morphemeHeader: {
				gloss: "diminutive / affectionate",
				coreFunction:
					"Forms neuter diminutives, usually with stem umlaut.",
				examples: [],
				seeGuideId: "de/gender",
				seeGuideTitle: "Grammatical Gender (der / die / das)",
				showFormations: true,
				formalCues: [
					{
						guideId: "de/gender",
						bandId: "neut",
						certainty: "always",
						label: "always das (Neut)",
						guideTitle: "Grammatical Gender (der / die / das)",
						bandLabel: "das · Neuter",
						tone: "neuter",
						target: {
							kind: "Guide",
							guideId: "de/gender",
							bandId: "neut",
							title: "Grammatical Gender (der / die / das)",
						},
					},
				],
			},
			formations: [],
			asHeadCount: 0,
			asModifierCount: 0,
			totalCount: 0,
			encounteredCount: 0,
		};

		const chenRender = render(
			<HubSpokeLensContent
				lens={chenHub}
				onOpenTarget={(target) => opened.push(target)}
			/>,
		);
		const cueButton = chenRender.container.querySelector<HTMLButtonElement>(
			'[data-slot="morpheme-formal-cue"]',
		);
		expect(cueButton).not.toBeNull();
		expect(cueButton?.textContent).toContain("always das (Neut)");
		expect(cueButton?.getAttribute("data-cue-certainty")).toBe("always");
		expect(cueButton?.getAttribute("data-cue-target")).toBe(
			"de/gender#neut",
		);
		expect(cueButton?.style.backgroundColor).toBe("var(--guide-neut-bg)");
		// Legacy GrammarChip should be hidden because `de/gender` is already covered by a formal cue
		expect(
			chenRender.container.querySelector('[data-chip-kind="link"]'),
		).toBeNull();

		if (cueButton) fireEvent.click(cueButton);
		expect(opened).toEqual([
			{
				kind: "Guide",
				guideId: "de/gender",
				bandId: "neut",
				title: "Grammatical Gender (der / die / das)",
			},
		]);

		// 2. Multi-sense `-er`: formal cue belongs ONLY to Sense 1 (agent noun), never Sense 2 (plural/comparative)
		cleanup();
		opened.length = 0;
		const erHub: HubSpokeLensData = {
			language: "de",
			canonicalForm: "-er",
			family: "Morpheme",
			kind: "Suffix",
			explanationLanguage: "en",
			morphemeHeader: {
				gloss: "agent / doer; comparative",
				coreFunction: "Derives masculine agent nouns or comparatives.",
				examples: [],
				seeGuideId: "de/other-guide",
				seeGuideTitle: "Word Formation Overview",
				showFormations: true,
				senses: [
					{
						label: "Agent / tool noun",
						derivedPos: "NOUN",
						derivedGender: "Masc",
						gloss: "doer, maker, device",
						coreFunction:
							"Derives masculine agent or instrument nouns from verbs.",
						examples: [],
						formalCues: [
							{
								guideId: "de/gender",
								bandId: "masc",
								certainty: "always",
								label: "always der (Masc)",
								condition: "agent / tool",
								guideTitle:
									"Grammatical Gender (der / die / das)",
								bandLabel: "der · Masculine",
								tone: "masculine",
								target: {
									kind: "Guide",
									guideId: "de/gender",
									bandId: "masc",
									title: "Grammatical Gender (der / die / das)",
								},
							},
						],
					},
					{
						label: "Adjective comparative",
						derivedPos: "ADJ",
						gloss: "more …",
						coreFunction: "Marks comparative degree on adjectives.",
						examples: [],
					},
				],
			},
			formations: [],
			asHeadCount: 0,
			asModifierCount: 0,
			totalCount: 0,
			encounteredCount: 0,
		};

		const erRender = render(
			<HubSpokeLensContent
				lens={erHub}
				onOpenTarget={(target) => opened.push(target)}
			/>,
		);
		const senseItems = erRender.container.querySelectorAll(
			'[data-slot="morpheme-senses"] > li',
		);
		expect(senseItems).toHaveLength(2);
		expect(
			senseItems[0]?.querySelectorAll('[data-slot="morpheme-formal-cue"]')
				.length,
		).toBe(1);
		expect(senseItems[0]?.textContent).toContain("always der (Masc)");
		expect(senseItems[0]?.textContent).toContain("· agent / tool");
		expect(
			senseItems[1]?.querySelectorAll('[data-slot="morpheme-formal-cue"]')
				.length,
		).toBe(0);
		// Uncovered `seeGuideId` still renders fallback link
		expect(
			within(erRender.container).getByRole("button", {
				name: "Word Formation Overview",
			}),
		).toBeTruthy();
	});

	test("GuideSheetContent renders live hybrid accumulator bands, spotlight focus, met words, $0 exceptions, quiet unmet skeletons, and whisper footer", () => {
		const followedTargets: WorkspaceTarget[] = [];

		const guide: GuideDetailData = {
			guideId: "de/gender",
			language: "de",
			scope: "Grammar",
			level: "A1",
			locale: "en",
			hasAnchors: false,
			taxonomy: {
				role: "feature",
				parentId: "de/cat-nouns",
				order: 1,
				nativeTerm: "Genus",
			},
			title: "Grammatical Gender (der / die / das)",
			oneLiner:
				"Every German noun carries one of three genders; endings often reveal it.",
			beats: [],
			examples: [],
			relatedGuides: [],
			breadcrumb: [],
			siblings: [],
			children: [],
			encounters: [],
			personalAnnotation: "",
			status: "New",
			seenCount: 0,
		};

		const accumulator: GuideAccumulatorData = {
			guideId: "de/gender",
			language: "de",
			locale: "en",
			bands: [
				{
					bandId: "masc",
					label: "der · Masculine",
					shortLabel: "der",
					visibility: "skeleton",
					tone: "masculine",
					source: "morpheme",
					order: 1,
					metSlotCount: 0,
					skeletonSlotCount: 1,
					totalWordCount: 0,
					hiddenEarnedCount: 0,
					exceptionCount: 0,
					slots: [
						{
							morphemeKey: "de:Suffix:-ling",
							kind: "Suffix",
							canonicalForm: "-ling",
							gloss: "person or thing with trait",
							certainty: "always",
							slotVisibility: "skeleton",
							met: false,
							totalWordCount: 0,
							words: [],
							exceptions: [],
							target: {
								kind: "Lens",
								lensKind: "hub",
								language: "de",
								canonicalForm: "-ling",
								family: "Morpheme",
								formKind: "Suffix",
							},
						},
					],
				},
				{
					bandId: "neut",
					label: "das · Neuter",
					shortLabel: "das",
					visibility: "skeleton",
					tone: "neuter",
					source: "morpheme",
					order: 3,
					note: "Diminutives always override the base noun's gender.",
					metSlotCount: 2,
					skeletonSlotCount: 3,
					totalWordCount: 8,
					hiddenEarnedCount: 2,
					exceptionCount: 1,
					slots: [
						{
							morphemeKey: "de:Suffix:-chen",
							kind: "Suffix",
							canonicalForm: "-chen",
							gloss: "diminutive / affectionate",
							certainty: "always",
							slotVisibility: "skeleton",
							met: true,
							totalWordCount: 4,
							words: [
								{
									readingId: "r-bierchen" as Id<"readings">,
									canonicalForm: "Bierchen",
									emojiDescription: "🍺",
									lemmaKind: "NOUN",
									gender: "Neut",
									encounterCount: 2,
									target: {
										kind: "Reading",
										readingId:
											"r-bierchen" as Id<"readings">,
									},
								},
							],
							exceptions: [],
							target: {
								kind: "Lens",
								lensKind: "hub",
								language: "de",
								canonicalForm: "-chen",
								family: "Morpheme",
								formKind: "Suffix",
							},
						},
						{
							morphemeKey: "de:Suffix:-tum",
							kind: "Suffix",
							canonicalForm: "-tum",
							gloss: "state, domain, collective",
							certainty: "usually",
							slotVisibility: "skeleton",
							met: true,
							totalWordCount: 2,
							words: [
								{
									readingId: "r-eigentum" as Id<"readings">,
									canonicalForm: "Eigentum",
									emojiDescription: "🏠",
									lemmaKind: "NOUN",
									gender: "Neut",
									encounterCount: 1,
									target: {
										kind: "Reading",
										readingId:
											"r-eigentum" as Id<"readings">,
									},
								},
							],
							exceptions: [
								{
									readingId: "r-irrtum" as Id<"readings">,
									canonicalForm: "Irrtum",
									emojiDescription: "⚠️",
									lemmaKind: "NOUN",
									gender: "Masc",
									encounterCount: 1,
									target: {
										kind: "Reading",
										readingId: "r-irrtum" as Id<"readings">,
									},
								},
							],
							target: {
								kind: "Lens",
								lensKind: "hub",
								language: "de",
								canonicalForm: "-tum",
								family: "Morpheme",
								formKind: "Suffix",
							},
						},
						{
							morphemeKey: "de:Suffix:-lein",
							kind: "Suffix",
							canonicalForm: "-lein",
							gloss: "diminutive (literary)",
							certainty: "always",
							slotVisibility: "skeleton",
							met: false,
							totalWordCount: 0,
							words: [],
							exceptions: [],
							target: {
								kind: "Lens",
								lensKind: "hub",
								language: "de",
								canonicalForm: "-lein",
								family: "Morpheme",
								formKind: "Suffix",
							},
						},
					],
				},
			],
		};

		const view = render(
			<GuideSheetContent
				guide={guide}
				accumulator={accumulator}
				focusBandId="neut"
				onFollowGuide={() => {}}
				onFollowTarget={(target) => followedTargets.push(target)}
			/>,
		);

		const mascBand = view.container.querySelector(
			'[data-accumulator-band="masc"]',
		);
		const neutBand = view.container.querySelector(
			'[data-accumulator-band="neut"]',
		);
		expect(mascBand?.getAttribute("data-spotlight")).toBeNull();
		expect(neutBand?.getAttribute("data-spotlight")).toBe("true");
		expect(
			neutBand?.querySelector('[data-slot="accumulator-band-progress"]')
				?.textContent,
		).toBe("2 of 3 patterns met · 8 words");

		// Met `-chen` slot + capped `+3 more` overflow link
		const chenSlot = neutBand?.querySelector(
			'[data-accumulator-slot="-chen"]',
		);
		expect(chenSlot?.getAttribute("data-slot-state")).toBe("met");
		expect(chenSlot?.textContent).toContain("Bierchen");
		expect(chenSlot?.textContent).toContain("+3 more");

		// `$0` auto-surfaced exception strip inside `-tum`
		const tumSlot = neutBand?.querySelector(
			'[data-accumulator-slot="-tum"]',
		);
		const exceptionStrip = tumSlot?.querySelector(
			'[data-slot="accumulator-exceptions"]',
		);
		expect(exceptionStrip?.textContent).toContain("Exceptions you met:");
		expect(exceptionStrip?.textContent).toContain("Irrtum");

		// Quiet unmet skeleton slot `-lein` with zero canned examples
		const leinSlot = neutBand?.querySelector(
			'[data-accumulator-slot="-lein"]',
		);
		expect(leinSlot?.getAttribute("data-slot-state")).toBe("unmet");
		expect(leinSlot?.textContent).toContain("not met yet");
		expect(leinSlot?.textContent).not.toContain("Büchlein");

		// Whisper footer for hidden earned long-tail patterns
		expect(
			neutBand?.querySelector('[data-slot="accumulator-hidden-earned"]')
				?.textContent,
		).toBe("+2 rarer patterns to discover");

		// Interactive click-through: word -> Reading Note, morpheme pill & `+3 more` -> Morpheme Hub
		fireEvent.click(view.getByRole("button", { name: /Bierchen/ }));
		fireEvent.click(view.getByRole("button", { name: /Irrtum/ }));
		fireEvent.click(view.getByRole("button", { name: "-chen" }));
		fireEvent.click(view.getByRole("button", { name: "+3 more" }));

		expect(followedTargets).toEqual([
			{ kind: "Reading", readingId: "r-bierchen" as Id<"readings"> },
			{ kind: "Reading", readingId: "r-irrtum" as Id<"readings"> },
			{
				kind: "Lens",
				lensKind: "hub",
				language: "de",
				canonicalForm: "-chen",
				family: "Morpheme",
				formKind: "Suffix",
			},
			{
				kind: "Lens",
				lensKind: "hub",
				language: "de",
				canonicalForm: "-chen",
				family: "Morpheme",
				formKind: "Suffix",
			},
		]);
	});
});
