import { expect, test } from "bun:test";
import { registeredBlockMap } from "../src/notes/renderer-registry";

test("Hebrew registers content through the upstream universal route dispatch", () => {
	expect(
		registeredBlockMap({ language: "he", noteKind: "Surface" })?.Heading,
	).toBeFunction();
	expect(
		registeredBlockMap({
			language: "he",
			noteKind: "Reading",
			family: "Lexeme",
			kind: "NOUN",
		})?.Heading,
	).toBeFunction();
	expect(
		registeredBlockMap({ language: "missing", noteKind: "Surface" }),
	).toBeNull();
	expect(
		registeredBlockMap({
			language: "he",
			noteKind: "Reading",
			family: "Missing",
			kind: "VERB",
		}),
	).toBeNull();
	expect(
		registeredBlockMap({ language: "he", noteKind: "Reading" }),
	).toBeNull();
});

test("German keeps its language-owned noun and verb overrides", () => {
	const noun = registeredBlockMap({
		language: "de",
		noteKind: "Reading",
		family: "Lexeme",
		kind: "NOUN",
	});
	const verb = registeredBlockMap({
		language: "de",
		noteKind: "Reading",
		family: "Lexeme",
		kind: "VERB",
	});
	expect(noun?.Heading).toBeFunction();
	expect(verb?.Heading).toBeFunction();
	expect(noun?.Heading).not.toBe(verb?.Heading);
});
