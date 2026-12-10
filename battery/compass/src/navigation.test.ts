import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "./model";
import {
	type NavigationRung,
	type NavigationSheet,
	type NavigationTarget,
	planNavigation,
} from "./navigation";

type Subject = { readonly name: string };
type State = WorkspaceState<Subject>;
type Command = WorkspaceCommand<Subject>;

function reduce(state: State, ...commands: readonly Command[]): State {
	return commands.reduce(workspaceReducer<Subject>, state);
}

/** Menu › Library › each of `rungs`. */
function at(...rungs: readonly string[]): State {
	const library = reduce(createWorkspace<Subject>(), {
		type: "StepUp",
		to: { kind: "MenuItem", item: "library" },
	});
	return rungs.length
		? reduce(library, {
				type: "WalkLine",
				keep: 0,
				to: rungs.map((name) => ({ name })),
			})
		: library;
}

function follow(state: State, ...names: readonly string[]): State {
	return reduce(
		state,
		...names.map(
			(name): Command => ({
				type: "FollowLink",
				subject: { name },
			}),
		),
	);
}

const bySubject = (
	presentation: { readonly subject: Subject },
	sheet: NavigationSheet<Subject>,
) => presentation.subject.name === sheet.subject.name;

const byId = (
	presentation: { readonly id: string },
	sheet: NavigationSheet<Subject>,
) => presentation.id === sheet.presentationId;

function target(
	rungs: readonly string[],
	covers: readonly string[] = [],
): NavigationTarget<Subject> {
	return {
		line: [
			{ kind: "Menu" },
			{ kind: "MenuItem", item: "library" },
			...rungs.map(
				(name): NavigationRung<Subject> => ({
					kind: "Sheet",
					sheet: { subject: { name } },
				}),
			),
		],
		covers: covers.map((name) => ({ subject: { name } })),
	};
}

function spelled(state: State): string {
	return [
		...state.line.map((rung) =>
			rung.kind === "Menu"
				? "Menu"
				: rung.kind === "MenuItem"
					? rung.item
					: rung.presentation.subject.name,
		),
		...state.covers.map((cover) => `+${cover.presentation.subject.name}`),
	].join(" › ");
}

function navigate(
	state: State,
	to: NavigationTarget<Subject>,
	same = bySubject,
): State {
	return reduce(state, ...planNavigation(state, to, same));
}

function dealt(state: State, ...names: readonly string[]): State {
	const top = state.covers.at(-1)?.id ?? state.line.at(-1)?.id;
	if (!top) throw new Error("no top Sheet");
	return reduce(state, {
		type: "Deal",
		sheetId: top,
		selection: "click",
		cards: names.map((name) => ({ subject: { name } })),
	});
}

describe("planNavigation", () => {
	test("a Pane already at its target gets no commands", () => {
		const state = follow(at("Section", "Scroll"), "Lemma");
		expect(
			planNavigation(
				state,
				target(["Section", "Scroll"], ["Lemma"]),
				bySubject,
			),
		).toEqual([]);
	});

	test("one Cover too many leaves as going back would, collapsing to its live Deck", () => {
		const withDeck = dealt(at("Scroll"), "Reading", "Lemma");
		const groundSheet = withDeck.line.at(-1);
		const card = groundSheet?.deck?.cards[0];
		if (!groundSheet || !card) throw new Error("no Card");
		const opened = reduce(withDeck, {
			type: "ExpandCard",
			sheetId: groundSheet.id,
			presentationId: card.id,
		});
		const commands = planNavigation(opened, target(["Scroll"]), bySubject);
		expect(commands).toEqual([
			{ type: "GoBack", sheetId: opened.covers[0]?.id ?? "" },
		]);
		const back = reduce(opened, ...commands);
		expect(back.covers).toEqual([]);
		expect(back.line.at(-1)?.deck?.frontId).toBe(card.id);
	});

	test("a Cover the Pane lacks is followed as a fresh Link, with no Deck", () => {
		const forward = navigate(
			at("Scroll"),
			target(["Scroll"], ["Lemma", "Source"]),
		);
		expect(spelled(forward)).toBe(
			"Menu › library › Scroll › +Lemma › +Source",
		);
		expect(forward.covers.every((cover) => cover.deck === null)).toBe(true);
	});

	test("a Ground below its target walks up the line in one step", () => {
		const commands = planNavigation(
			at("Series"),
			target(["Series", "Season", "Scroll"]),
			bySubject,
		);
		expect(commands).toEqual([
			{
				type: "WalkLine",
				keep: 1,
				to: [{ name: "Season" }, { name: "Scroll" }],
			},
		]);
	});

	test("a Ground on another branch steps down to what it shares, then walks", () => {
		const state = follow(at("Series", "Season 1", "Scroll 1"), "Lemma");
		const next = navigate(
			state,
			target(["Series", "Season 2", "Scroll 2"]),
		);
		expect(spelled(next)).toBe(
			"Menu › library › Series › Season 2 › Scroll 2",
		);
		expect(next.line[2]?.id).toBe(state.line[2]?.id);
	});

	test("the Menu and its Items are rungs like any other", () => {
		const menu = navigate(at("Scroll"), {
			line: [{ kind: "Menu" }],
			covers: [],
		});
		expect(spelled(menu)).toBe("Menu");
		const settings = navigate(menu, {
			line: [{ kind: "Menu" }, { kind: "MenuItem", item: "settings" }],
			covers: [],
		});
		expect(spelled(settings)).toBe("Menu › settings");
		const library = navigate(settings, target(["Scroll"], ["Lemma"]));
		expect(spelled(library)).toBe("Menu › library › Scroll › +Lemma");
	});

	test("the Sheets shared with the target keep their Decks", () => {
		const state = dealt(
			follow(dealt(at("Scroll"), "Reading"), "Lemma"),
			"Surface",
		);
		const next = navigate(state, target(["Scroll"], ["Lemma", "Source"]));
		expect(spelled(next)).toBe(
			"Menu › library › Scroll › +Lemma › +Source",
		);
		expect(next.line.at(-1)?.deck).toEqual(state.line.at(-1)?.deck);
		expect(next.covers[0]?.deck).toEqual(state.covers[0]?.deck);
	});

	test("matching by id reopens a Sheet whose Presentation is gone, even with its Subject on top", () => {
		const state = follow(at("Scroll"), "Lemma");
		const lemma = state.covers[0]?.presentation.id;
		const sheet = {
			subject: { name: "Lemma" },
			presentationId: "presentation-0",
		};
		const commands = planNavigation(
			state,
			{ line: target(["Scroll"]).line, covers: [sheet] },
			byId,
		);
		const next = reduce(state, ...commands);
		expect(spelled(next)).toBe("Menu › library › Scroll › +Lemma");
		expect(next.covers[0]?.presentation.id).not.toBe(lemma);
	});

	test("a target that is no valid Ground line gets no commands", () => {
		const state = at("Scroll");
		expect(
			planNavigation(state, { line: [], covers: [] }, bySubject),
		).toEqual([]);
		expect(
			planNavigation(
				state,
				{ line: [{ kind: "Menu" }, { kind: "Menu" }], covers: [] },
				bySubject,
			),
		).toEqual([]);
		expect(
			planNavigation(
				state,
				{
					line: [
						{ kind: "Menu" },
						{
							kind: "Sheet",
							sheet: { subject: { name: "Scroll" } },
						},
					],
					covers: [],
				},
				bySubject,
			),
		).toEqual([]);
	});
});
