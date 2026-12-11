import { describe, expect, test } from "bun:test";
import {
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import { initialWorkspace } from "./application-menu";
import {
	addressOf,
	openAddress,
	sheetIdsOf,
	targetOf,
} from "./workspace-address";
import {
	type WorkspaceSubject,
	workspaceSubjectKey,
} from "./workspace-subject";

type State = WorkspaceState<WorkspaceSubject>;

const shadow: WorkspaceSubject = {
	kind: "Note",
	target: { kind: "Shadow", shadowId: "x" },
};

/** The fresh workspace taken to `pathname`, as a load in a fresh context does. */
function opened(pathname: string): State {
	if (!targetOf(pathname)) throw new Error(`${pathname} is no Address`);
	return openAddress(initialWorkspace(), pathname);
}

describe("the Address", () => {
	test.each([
		"/menu",
		"/library",
		"/settings",
		"/scroll/s1",
		"/section/a/section/b/scroll/s1",
		"/section/a",
		"/section/a/reading/r1",
		"/scroll/s1/guide/de%2Fes-gibt",
		"/scroll/s1/lemma/l1/surface/de/geh%C3%B6rt/attestation/a1",
		"/scroll/s1/shadow/sh1/source/s2/a2/step/req-1/reading",
		"/menu/lemma/l1",
		"/library/step/req-1/attestation",
		"/section/a/codex/b/source/s3",
	])(
		"%s opens a fresh workspace at the Sheet Stack it spells",
		(pathname) => {
			expect(addressOf(opened(pathname))).toBe(pathname);
		},
	);

	test("a load keeps the Decks of the Sheets the stored workspace shares with the Address", () => {
		const atScroll = opened("/scroll/s1");
		const stored = [
			{
				type: "Deal",
				sheetId: atScroll.line.at(-1)?.id ?? "",
				selection: "click",
				cards: [{ subject: shadow }],
			},
			{ type: "FollowLink", subject: shadow },
		].reduce(
			(state, command) =>
				workspaceReducer(
					state,
					command as WorkspaceCommand<WorkspaceSubject>,
				),
			atScroll,
		);
		const deck = stored.line.at(-1)?.deck;
		expect(deck).not.toBeNull();

		const loaded = openAddress(stored, "/scroll/s1/reading/r1");
		expect(addressOf(loaded)).toBe("/scroll/s1/reading/r1");
		expect(loaded.line.at(-1)?.deck).toEqual(deck);
		expect(loaded.covers[0]?.deck).toBeNull();
		expect(openAddress(stored, "/")).toBe(stored);
	});

	test("the Menu and the Library are implied below the Library's selections", () => {
		const state = opened("/section/a/scroll/s1");
		expect(
			state.line.map((rung) =>
				rung.kind === "Sheet"
					? workspaceSubjectKey(rung.presentation.subject)
					: rung.kind,
			),
		).toEqual(["Menu", "MenuItem", "Section:a", "Scroll:s1"]);
	});

	test("a Surface's form is one segment, whatever it holds", () => {
		const state = opened("/menu/surface/de/a%2Fb%20c");
		expect(state.covers[0]?.presentation.subject.target).toEqual({
			kind: "Surface",
			language: "de",
			normalizedSurface: "a/b c",
		});
	});

	test("unencoded /guide/<lang>/<slug> URLs parse cleanly both at root and stacked on a Scroll (ADR 0060)", () => {
		const rootGuide = opened("/guide/de/case-acc");
		expect(rootGuide.covers).toHaveLength(1);
		expect(rootGuide.covers[0]?.presentation.subject.target).toEqual({
			kind: "Guide",
			guideId: "de/case-acc",
		});

		const rootGuideWithBand = opened("/guide/de/gender/neut");
		expect(
			rootGuideWithBand.covers[0]?.presentation.subject.target,
		).toEqual({
			kind: "Guide",
			guideId: "de/gender",
			bandId: "neut",
		});
		expect(addressOf(rootGuideWithBand)).toBe(
			"/library/guide/de%2Fgender/neut",
		);
		const encodedGuideWithBand = opened(
			"/scroll/s1/guide/de%2Fgender/neut",
		);
		expect(
			encodedGuideWithBand.covers[0]?.presentation.subject.target,
		).toEqual({
			kind: "Guide",
			guideId: "de/gender",
			bandId: "neut",
		});

		const stacked = opened(
			"/scroll/s1/guide/de/case-acc/guide/de/cat-case",
		);
		expect(
			stacked.covers.map((c) => c.presentation.subject.target),
		).toEqual([
			{ kind: "Guide", guideId: "de/case-acc" },
			{ kind: "Guide", guideId: "de/cat-case" },
		]);
	});

	test("Go to source keeps its occurrence; titles and presentation context are never spelled", () => {
		const start = opened("/scroll/s1");
		const state = [
			{
				kind: "Scroll",
				target: {
					kind: "Scroll",
					scrollId: "s2",
					focusAttestationId: "a2",
					title: "Die Banken",
				},
			},
			{
				kind: "Note",
				target: { kind: "Lemma", lemmaId: "l1" },
				presentationContext: { activeReadingId: "r1" },
			},
		]
			.map(
				(subject) =>
					({
						type: "FollowLink",
						subject: subject as WorkspaceSubject,
					}) as const,
			)
			.reduce(workspaceReducer<WorkspaceSubject>, start);
		expect(addressOf(state)).toBe("/scroll/s1/source/s2/a2/lemma/l1");
		const read = targetOf("/scroll/s1/source/s2/a2/lemma/l1");
		expect(read?.covers.map((cover) => cover.subject) as unknown).toEqual([
			{
				kind: "Scroll",
				target: {
					kind: "Scroll",
					scrollId: "s2",
					focusAttestationId: "a2",
				},
			},
			{ kind: "Note", target: { kind: "Lemma", lemmaId: "l1" } },
		]);
	});

	test("a depth spells only the bottom Sheets, for the history beneath the top", () => {
		const state = opened("/section/a/scroll/s1/lemma/l1");
		expect([1, 2, 3, 4, 5].map((depth) => addressOf(state, depth))).toEqual(
			[
				"/menu",
				"/library",
				"/section/a",
				"/section/a/scroll/s1",
				"/section/a/scroll/s1/lemma/l1",
			],
		);
	});

	test("a Sheet is its Presentation in the history, and the Menu's rungs are themselves", () => {
		const state = opened("/scroll/s1/lemma/l1");
		const ids = sheetIdsOf(state);
		expect(ids.slice(0, 2)).toEqual(["menu", "library"]);
		expect(ids[2]).toBe(
			state.line[2]?.kind === "Sheet"
				? state.line[2].presentation.id
				: "",
		);
		expect(ids[3]).toBe(state.covers[0]?.presentation.id);
	});

	test.each([
		"/",
		"",
		"/playground",
		"/menu/section/a",
		"/settings/scroll/s1",
		"/scroll/s1/scroll/s2",
		"/scroll",
		"/scroll/s1/lemma",
		"/scroll/s1/surface/en/word",
		"/scroll/s1/step/req-1/lemma",
		"/scroll/s1/%E0%A4%A",
	])("%s is no Address", (pathname) => {
		expect(targetOf(pathname)).toBeNull();
	});
});
