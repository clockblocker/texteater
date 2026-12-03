import { expect, test } from "bun:test";
import { closedVerbForms, germanSplitAdverbParts } from "dumcorpus/inventories";
import { seinParticiples } from "../../../lab/segmentation/de/legacy/code-rules-verbs.js";
import {
	objectPronounSubject,
	quantityBisschen,
	standaloneAfterWasFuer,
} from "../../../lab/segmentation/de/legacy/code-rules-words.js";
import { modalForms } from "../../../lab/segmentation/de/legacy/fixed-member.js";
import { perfectAuxiliaries } from "../../../lab/segmentation/de/legacy/verb-choice.js";
import {
	articleForms,
	expletiveForms,
	isArticle,
	reflexiveForms,
	reflexiveSubject,
	slotsOf,
	splitAdverbForm,
	splitTails,
} from "../../../src/segment/de/candidates.js";
import { authoredInventory } from "../../../src/segment/de/inventory.js";
import { sentenceOf } from "../../../src/segment/de/sentence.js";
import type { Segment } from "../../../src/segment/segmented-sentence.js";

// Each set is derived from dumcorpus/inventories (#976) and pinned to the
// hand-typed set it replaced; only ’s joins the expletive forms.
const sorted = (set: Iterable<string>) => [...set].sort();

test("the article forms are the hand-typed article and short article forms", () => {
	expect(sorted(articleForms)).toEqual(
		sorted([
			"der",
			"die",
			"das",
			"den",
			"dem",
			"des",
			"ein",
			"eine",
			"einen",
			"einem",
			"einer",
			"eines",
			"'ne",
			"'nen",
			"'nem",
			"'ner",
			"ne",
			"nen",
			"n",
			"'n",
			"nem",
			"ner",
		]),
	);
});

test("the reflexive forms and their subjects are the hand-typed ones", () => {
	expect(sorted(reflexiveForms)).toEqual(
		sorted(["sich", "mich", "dich", "uns", "euch", "mir", "dir"]),
	);
	expect(Object.fromEntries(reflexiveSubject)).toEqual({
		mir: "ich",
		mich: "ich",
		uns: "wir",
		dir: "du",
		dich: "du",
		euch: "ihr",
	});
	expect(Object.fromEntries(objectPronounSubject)).toEqual({
		mir: "ich",
		mich: "ich",
		uns: "wir",
		dir: "du",
		dich: "du",
		euch: "ihr",
		ihm: null,
		ihn: null,
		ihnen: null,
	});
});

test("the expletive forms are es, 's and s, and now typographic ’s", () => {
	expect(sorted(expletiveForms)).toEqual(sorted(["es", "'s", "’s", "s"]));
});

test("the code rules' word sets are the hand-typed ones", () => {
	expect(sorted(quantityBisschen)).toEqual(sorted(["bisschen", "bißchen"]));
	expect(sorted(seinParticiples)).toEqual(
		sorted(["worden", "gewesen", "geworden"]),
	);
	expect(sorted(standaloneAfterWasFuer)).toEqual(
		sorted([
			"einer",
			"eine",
			"einen",
			"einem",
			"eines",
			"eins",
			"welcher",
			"welche",
			"welchen",
			"welchem",
			"welches",
		]),
	);
});

test("the modal forms are the forms of the six hand-typed modals", () => {
	expect(sorted(modalForms)).toEqual(
		sorted(
			["dürfen", "können", "mögen", "müssen", "sollen", "wollen"].flatMap(
				(modal) => closedVerbForms[modal] ?? [],
			),
		),
	);
});

test("the perfect auxiliaries are haben's and sein's forms but gehabt and gewesen", () => {
	expect(sorted(perfectAuxiliaries)).toEqual(
		sorted(
			[
				...(closedVerbForms.haben ?? []),
				...(closedVerbForms.sein ?? []),
			].filter((form) => form !== "gehabt" && form !== "gewesen"),
		),
	);
});

const word = (text: string, surface?: string): Segment => ({
	kind: "ResolvableText",
	text,
	...(surface ? { surface } : {}),
});
const space: Segment = { kind: "Whitespace", text: " " };

test("a typographic apostrophe opens the slot its plain one does", () => {
	// Geht0 ’s1 _2 gut3
	const gehts = sentenceOf({
		segments: [word("Geht"), word("’s", "es"), space, word("gut")],
	});
	expect(
		slotsOf(gehts, authoredInventory)
			.filter((slot) => slot.kind === "expletive")
			.map((slot) => slot.piece.text),
	).toEqual(["’s"]);
	// Das0 _1 ist2 _3 ’ne4 _5 Frage6
	const frage = sentenceOf({
		segments: [
			word("Das"),
			space,
			word("ist"),
			space,
			word("’ne", "eine"),
			space,
			word("Frage"),
		],
	});
	const article = frage.pieces[2];
	if (!article) throw Error("Missing ’ne");
	expect(isArticle(article)).toBe(true);
	expect(
		slotsOf(frage, authoredInventory)
			.filter((slot) => slot.kind === "article")
			.map((slot) => slot.piece.text),
	).toEqual(["Das", "’ne"]);
});

// The split-adverb pairs come from dumcorpus's parts (#1033), pinned to the
// hand-typed heads and tails they replaced and the name join they used.
const handHeads = ["da", "wo", "hier"];
const handTails =
	"hin her an auf aus bei durch für gegen hinter in mit nach neben über um unter von vor zu zwischen".split(
		" ",
	);
const handJoin = (head: string, tail: string) =>
	`${head}${head !== "hier" && /^[aeiouäöü]/u.test(tail) ? "r" : ""}${tail}`;

test("the split-adverb pairs are the hand-typed 3 heads × 21 tails, named as before", () => {
	const pairs = germanSplitAdverbParts.map(
		({ head, tail }) => `${head} ${tail}`,
	);
	expect(sorted(pairs)).toEqual(
		sorted(
			handHeads.flatMap((head) =>
				handTails.map((tail) => `${head} ${tail}`),
			),
		),
	);
	for (const head of handHeads)
		for (const tail of handTails)
			expect(splitAdverbForm(head, tail)).toBe(handJoin(head, tail));
	expect(sorted(splitTails)).toEqual(sorted(handTails));
	expect(splitAdverbForm("dort", "hin")).toBeUndefined();
	expect(splitAdverbForm("da", "drüben")).toBeUndefined();
});
