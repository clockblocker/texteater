/**
 * The number a chapter heading counts with (#1190): digits, a Roman
 * numeral, or a language's number word, ordinal, or letter numeral
 * (`פרק י״א`). Headings use it to tell a run of chapters from chance lines
 * and to see the count start again at a new book.
 */
import { parseLanguageNumber } from "./languages/index.js";

const romanValues: Readonly<Record<string, number>> = {
	i: 1,
	v: 5,
	x: 10,
	l: 50,
	c: 100,
	d: 500,
	m: 1000,
};

function romanNumber(token: string): number | undefined {
	if (!/^[ivxlcdm]+$/u.test(token)) return undefined;
	const values = Array.from(token, (char) => romanValues[char] ?? 0);
	let total = 0;
	for (const [index, value] of values.entries()) {
		const next = values[index + 1] ?? 0;
		total += value < next ? -value : value;
	}
	return total > 0 ? total : undefined;
}

/** The number a heading's numbering word stands for, if it is one. */
export function numberOf(word: string): number | undefined {
	const token = word.toLowerCase().replace(/[.:]$/u, "");
	if (/^\d{1,4}$/u.test(token)) return Number(token);
	return romanNumber(token) ?? parseLanguageNumber(token);
}
