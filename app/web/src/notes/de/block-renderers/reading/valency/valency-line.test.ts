import { expect, test } from "bun:test";
import {
	type ValencyLemma,
	type ValencyPatternLike,
	valencyLineText,
} from "../../../../universal/blocks/valency-line";
import {
	DEFAULT_VALENCY_LINE_STYLE,
	germanValencyPatternLine,
} from "./valency-line";

const verb = (
	canonicalForm: string,
	family: "Lexeme" | "Locution" = "Lexeme",
	hasSepPrefix: string | null = null,
): ValencyLemma => ({
	family,
	kind: "VERB",
	canonicalForm,
	coreFeatures: family === "Lexeme" ? { hasSepPrefix } : {},
});

const prep = (canonicalForm: string) => ({ canonicalForm });

function line(
	lemma: ValencyLemma,
	pattern: ValencyPatternLike,
	emojiDescription?: string,
) {
	const parts = germanValencyPatternLine(
		lemma,
		pattern,
		DEFAULT_VALENCY_LINE_STYLE,
		emojiDescription,
	);
	return parts ? valencyLineText(parts) : null;
}

test("subjectless German verb patterns prepend expletive es", () => {
	const gebenParts = germanValencyPatternLine(verb("geben"), [
		{ kind: "Case", governedCase: "Acc" },
	]);
	expect(gebenParts).toEqual([
		{ part: "Expletive", text: "es" },
		{
			part: "Complement",
			complement: {
				kind: "Case",
				preposition: null,
				case: "Acc",
				token: "jN",
			},
		},
		{ part: "Head", text: "geben", prefix: null },
	]);
	expect(line(verb("geben"), [{ kind: "Case", governedCase: "Acc" }])).toBe(
		"es jN geben",
	);
	expect(line(verb("grauen"), [{ kind: "Case", governedCase: "Dat" }])).toBe(
		"es jM grauen",
	);
	expect(
		line(
			verb("handeln"),
			[
				{ kind: "Reflexive", governedCase: "Acc" },
				{
					kind: "Preposition",
					preposition: prep("um"),
					governedCase: "Acc",
				},
			],
			"🪞",
		),
	).toBe("es sich um jN handeln");
});

test("personal verb patterns with Nom and fixed-es locutions do not prepend extra es", () => {
	expect(
		line(verb("geben"), [
			{ kind: "Case", governedCase: "Nom" },
			{ kind: "Case", governedCase: "Acc" },
		]),
	).toBe("jN geben");
	expect(
		line(verb("schlafen"), [{ kind: "Case", governedCase: "Nom" }]),
	).toBe(null);
	expect(
		line(
			verb("es gemütlich machen", "Locution"),
			[{ kind: "Reflexive", governedCase: "Dat" }],
			"🪞🛋️",
		),
	).toBe("es sich (Dat) gemütlich machen");
});

test("non-verb patterns never prepend expletive es", () => {
	const adj: ValencyLemma = {
		family: "Lexeme",
		kind: "ADJ",
		canonicalForm: "stolz",
		coreFeatures: {},
	};
	expect(
		line(adj, [
			{
				kind: "Preposition",
				preposition: prep("auf"),
				governedCase: "Acc",
			},
		]),
	).toBe("stolz auf jN");
});

test("correlated clauses place da(r)- before fixed words/verb and extrapose the clause after a comma", () => {
	const subject = { kind: "Case", governedCase: "Nom" } as const;
	expect(
		line(verb("warten"), [
			subject,
			{ kind: "Clause", form: "Dass", preposition: prep("auf") },
		]),
	).toBe("darauf warten, dass …");
	expect(
		line(
			verb("gefasst machen", "Locution"),
			[
				subject,
				{ kind: "Reflexive", governedCase: "Acc" },
				{ kind: "Clause", form: "Dass", preposition: prep("auf") },
			],
			"🪞⚠",
		),
	).toBe("sich darauf gefasst machen, dass …");
	expect(
		line(
			verb("freuen"),
			[
				subject,
				{ kind: "Reflexive", governedCase: "Acc" },
				{
					kind: "Clause",
					form: "ZuInfinitive",
					preposition: prep("auf"),
				},
			],
			"🪞😊",
		),
	).toBe("sich darauf freuen, etw zu tun");
	expect(
		line(verb("achten"), [
			subject,
			{ kind: "Clause", form: "Ob", preposition: prep("auf") },
		]),
	).toBe("darauf achten, ob …");
	expect(
		line(
			{
				family: "Lexeme",
				kind: "ADJ",
				canonicalForm: "stolz",
				coreFeatures: {},
			},
			[{ kind: "Clause", form: "Dass", preposition: prep("auf") }],
		),
	).toBe("stolz darauf, dass …");
	expect(
		line(verb("bedeuten"), [subject, { kind: "Clause", form: "Dass" }]),
	).toBe("dass … bedeuten");
});
