import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { Id } from "../../../../convex/_generated/dataModel";
import {
	DEFAULT_READING_LANGUAGE_LAYOUTS,
	READING_BLOCK_KIND_VALUES,
} from "../../../../shared/reading-block-layout";
import type { RegisteredBlockMap } from "../../renderer-registry";
import { bareCitation } from "../blocks/citation";
import { orderNoteLayoutBlockKinds } from "./block-ordering/order-blocks";
import type { NoteDataFor } from "./data";
import { renderUniversalNoteBody, renderUniversalNoteHeading } from "./render";
import { resolveRenderPlan } from "./render-plan";

const coordinates = {
	language: "de",
	noteKind: "Reading",
	family: "Lexeme",
	kind: "NOUN",
} as const;

test("omits unavailable and duplicate Blocks while applying visibility", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Relations: () => <p>relations</p>,
		Definition: () => <p>definition</p>,
	};
	const { layout, plan } = resolveRenderPlan(() => registry, coordinates, {
		order: ["Relations", "Missing", "Definition", "Relations"] as never,
		hidden: new Set(["Definition", "Missing"] as never),
	});

	expect(layout.order).toEqual(["Relations", "Definition"]);
	expect([...layout.hidden]).toEqual(["Definition"]);
	expect(plan.body.map(({ blockKind }) => blockKind)).toEqual(["Relations"]);
});

test("inserts newly available Blocks in their default relative order", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Relations: () => <p>relations</p>,
		Translations: () => <p>translations</p>,
		Definition: () => <p>definition</p>,
	};
	const { layout, plan } = resolveRenderPlan(() => registry, coordinates, {
		order: ["Definition"],
		hidden: new Set(),
	});

	expect(layout.order).toEqual(["Definition", "Translations", "Relations"]);
	expect(plan.body.map(({ blockKind }) => blockKind)).toEqual([
		"Definition",
		"Translations",
		"Relations",
	]);
});

test("retains a hidden Block's position while excluding it from the plan", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Relations: () => <p>relations</p>,
		Definition: () => <p>definition</p>,
	};
	const { layout, plan } = resolveRenderPlan(() => registry, coordinates, {
		order: ["Relations", "Definition"],
		hidden: new Set(["Relations"]),
	});

	expect(layout.order).toEqual(["Relations", "Definition"]);
	expect([...layout.hidden]).toEqual(["Relations"]);
	expect(plan.body.map(({ blockKind }) => blockKind)).toEqual(["Definition"]);
});

test("plans the Heading Block apart from the Body's layout", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Relations: () => <p>relations</p>,
	};
	const { layout, plan } = resolveRenderPlan(() => registry, coordinates, {
		order: ["Relations"],
		hidden: new Set(["Relations"]),
	});

	expect(layout.order).toEqual(["Relations"]);
	expect(plan.heading?.blockKind).toBe("Heading");
	expect(plan.body).toEqual([]);
});

test("drops Anchor Blocks that a stale layout still names", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		SourceContexts: () => <p>source contexts</p>,
		Relations: () => <p>relations</p>,
	};
	const { layout, plan } = resolveRenderPlan(() => registry, coordinates, {
		order: ["Relations", "SourceContexts", "Heading"] as never,
		hidden: new Set(["Heading", "SourceContexts"] as never),
	});

	expect(layout.order).toEqual(["Relations"]);
	expect([...layout.hidden]).toEqual([]);
	expect(plan.heading?.blockKind).toBe("Heading");
	expect(plan.body.map(({ blockKind }) => blockKind)).toEqual([
		"SourceContexts",
		"Relations",
	]);
});

test("pins Reading Source Contexts first and orders the remaining Blocks in default order", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Translations: () => <p>translations</p>,
		Definition: () => <p>definition</p>,
		Breakdown: () => <p>breakdown</p>,
		Valency: () => <p>valency</p>,
		Relations: () => <p>relations</p>,
		SourceContexts: () => <p>source contexts</p>,
		PersonalAnnotation: () => <p>personal annotation</p>,
	};
	const { plan } = resolveRenderPlan(() => registry, coordinates, {
		order: [],
		hidden: new Set(),
	});

	expect(plan.body.map(({ blockKind }) => blockKind)).toEqual([
		"SourceContexts",
		"Definition",
		"Breakdown",
		"Translations",
		"Relations",
		"Valency",
		"PersonalAnnotation",
	]);
});

test("keeps German and Dutch layouts aligned with the shared non-paradigm Block weights", () => {
	const expectedOrder = orderNoteLayoutBlockKinds(
		new Set(
			READING_BLOCK_KIND_VALUES.filter((kind) => kind !== "Paradigm"),
		),
	);
	expect(expectedOrder).toEqual(DEFAULT_READING_LANGUAGE_LAYOUTS.de.order);
	expect(expectedOrder).toEqual(DEFAULT_READING_LANGUAGE_LAYOUTS.nl.order);
});

test("places the Hebrew Reading Paradigm immediately after Valency", () => {
	expect(DEFAULT_READING_LANGUAGE_LAYOUTS.he.order.slice(0, 2)).toEqual([
		"Valency",
		"Paradigm",
	]);
});

test("keeps Reading Source Contexts visible when layout Blocks are hidden, and leads Attestation Bodies with it", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Relations: () => <p>relations</p>,
		Definition: () => <p>definition</p>,
		SourceContexts: () => <p>source contexts</p>,
	};
	const { layout, plan } = resolveRenderPlan(() => registry, coordinates, {
		order: ["Definition", "Relations"],
		hidden: new Set(["Definition", "Relations"]),
	});

	expect(layout.order).toEqual(["Definition", "Relations"]);
	expect(plan.body.map(({ blockKind }) => blockKind)).toEqual([
		"SourceContexts",
	]);

	const attestationPlan = resolveRenderPlan(
		() => ({
			Heading: () => <p>heading</p>,
			SourceContexts: () => <p>source</p>,
			Routes: () => <p>routes</p>,
		}),
		{ ...coordinates, noteKind: "Attestation" },
		{ order: ["Routes"], hidden: new Set() },
	).plan;
	expect(attestationPlan.body.map(({ blockKind }) => blockKind)).toEqual([
		"SourceContexts",
		"Routes",
	]);
});

test("plans no Source Contexts for a route without that Block", () => {
	const { plan } = resolveRenderPlan(
		() => ({ Relations: () => <p>relations</p> }),
		coordinates,
		{ order: ["Relations"], hidden: new Set() },
	);

	expect(plan.body.map(({ blockKind }) => blockKind)).toEqual(["Relations"]);
});

test("plans no Heading for a route without a Heading Block", () => {
	const { plan } = resolveRenderPlan(
		() => ({ Relations: () => <p>relations</p> }),
		coordinates,
		{ order: ["Relations"], hidden: new Set() },
	);

	expect(plan.heading).toBeNull();
});

test("splits the Heading from a Body that keeps the Note's tags", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Relations: () => <p>relations</p>,
	};
	const input = {
		noteData: readingFixture(),
		capabilities: readingCapabilities(),
		registryFor: () => registry,
		citationFor: () => bareCitation,
	};
	const heading = renderUniversalNoteHeading(input);
	const body = renderToStaticMarkup(
		renderUniversalNoteBody({
			...input,
			layout: { order: ["Relations"], hidden: new Set() },
		}),
	);

	expect(heading && renderToStaticMarkup(heading)).toBe("<p>heading</p>");
	expect(body).not.toContain("<p>heading</p>");
	expect(body).toContain('data-under-heading="true"');
	expect(body).toContain('<div data-slot="note-frame"');
	expect(body).not.toContain("<article");
	expect(body).toContain("relations");
	expect(body).toContain('data-slot="note-tags"');
});

test("composes the Heading first inside the Body", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => <p>heading</p>,
		Relations: () => <p>relations</p>,
		SourceContexts: () => <p>source contexts</p>,
	};
	const input = {
		noteData: readingFixture(),
		capabilities: readingCapabilities(),
		registryFor: () => registry,
		citationFor: () => bareCitation,
	};
	const markup = renderToStaticMarkup(
		renderUniversalNoteBody({
			...input,
			layout: { order: ["Relations"], hidden: new Set() },
			heading: renderUniversalNoteHeading(input),
		}),
	);

	expect(markup).toMatch(
		/<article[^>]*><p>heading<\/p><p>source contexts<\/p><p>relations<\/p>/,
	);
});

test("leaves the Heading out of a Note that cannot render", () => {
	const input = {
		noteData: { kind: "Mystery" } as never,
		registryFor: () => null,
		citationFor: () => bareCitation,
	};

	expect(renderUniversalNoteHeading(input)).toBeNull();
	expect(
		renderToStaticMarkup(
			renderUniversalNoteBody({
				...input,
				layout: { order: [], hidden: new Set() },
			}),
		),
	).toContain("Unknown Note kind: Mystery.");
});

test("isolates a failing block while preserving subsequent registered blocks", () => {
	const registry: RegisteredBlockMap = {
		Heading: () => {
			throw new Error("heading failed");
		},
		Relations: () => <p>relations survive</p>,
	};
	const input = {
		noteData: readingFixture(),
		capabilities: readingCapabilities(),
		registryFor: () => registry,
		citationFor: () => bareCitation,
	};
	const markup = renderToStaticMarkup(
		renderUniversalNoteBody({
			...input,
			layout: { order: ["Relations"], hidden: new Set() },
			heading: renderUniversalNoteHeading(input),
		}),
	);

	expect(markup).toContain("Heading unavailable");
	expect(markup).toContain("relations survive");
});

function readingFixture(): NoteDataFor<"Reading"> {
	return {
		kind: "Reading",
		target: { kind: "Reading", readingId: "reading-1" as Id<"readings"> },
		reading: {
			unitKind: "Reading",
			ownerKind: "Reading",
			ownerKey: "reading-1",
			readingId: "reading-1" as Id<"readings">,
			emojiDescription: "🏃",
			lemma: {
				unitKind: "Lemma",
				ownerKind: "Lemma",
				ownerKey: "lemma-1",
				lemmaId: "lemma-1" as Id<"lemmas">,
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "laufen",
				coreFeatures: { gender: "Neut" },
			},
		},
		knowledgeState: { status: "Full", activity: "Idle" },
		personalAnnotation: "",
		knowledge: {},
		knowledgeUpdatedAt: null,
		definitionText: { state: "Absent" },
		relations: [],
		relationsTruncated: false,
		grammaticalAlternatives: [],
		pendingRelations: [],
		structuralReferences: [],
		sourceLinks: [],
		sourceContexts: { page: [], continueCursor: "", isDone: true },
	};
}

function readingCapabilities() {
	return {
		knowledgeSettings: {
			transcription: false,
			definition: false,
			translations: { en: false, ru: false },
			semanticRelations: {},
		} as never,
		sourceContexts: {
			items: [],
			hasMore: false,
			isLoading: false,
			error: null,
			loadMore: null,
		},
		personalAnnotation: { isSaving: false, error: null, save: null },
		follow: () => {},
	};
}
