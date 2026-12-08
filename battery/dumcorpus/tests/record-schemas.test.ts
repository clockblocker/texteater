import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { unitRoutes } from "../src/generated/routes.js";

const languages = Object.keys(unitRoutes).toSorted();

describe("per-language record JSON Schemas", () => {
	for (const language of languages) {
		const others = languages.filter((other) => other !== language);
		const foreignPattern = new RegExp(
			`"const":\\s*"(?:${others.join("|")})"`,
			"g",
		);
		for (const prefix of ["spec-record", "breakdown-record"] as const) {
			test(`${prefix}.${language}.json contains zero defs for other languages`, () => {
				const raw = readFileSync(
					new URL(
						`../schema/${prefix}.${language}.json`,
						import.meta.url,
					),
					"utf8",
				);
				expect(raw.match(foreignPattern)).toBeNull();
				expect(raw).toContain(`"const": "${language}"`);
			});
		}
	}
});
