import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { withoutCitedReflexive } from "../server/citedReflexive";
import { formFeatures } from "../shared/click-story";
import {
	SHARED_LANGUAGE_ADAPTERS,
	sharedLanguageAdapter,
} from "../shared/languages/registry";
import { spokenCitationFor, youglishHref } from "../shared/spoken-citation";
import { SUPPORTED_TARGET_LANGUAGE_VALUES } from "../shared/supported-target-language";

const appRoot = join(import.meta.dir, "..");
const SCANNED_DIRS = [
	"shared",
	"server",
	"convex",
	"src/notes/universal",
] as const;

/**
 * Only language-pack directories and static German/Dutch corpus snapshot or
 * fixture builders may branch directly on `"de"` / `"nl"`. Every other module
 * routes through `SharedLanguageAdapter<L>` or typed `Record<SupportedTargetLanguage, ...>`
 * registries (#1386).
 */
const ALLOWED_RAW_LANGUAGE_PATHS = [
	/^shared\/languages\//,
	/^server\/authoredCatalogSnapshot\.ts$/,
	/^convex\/starterShelfData\.ts$/,
	/^convex\/_generated\//,
	/\.test\.tsx?$/,
];

const RAW_TARGET_LANGUAGE_BRANCH =
	/(?:===|!==)\s*["'](?:de|nl)["']|case\s+["'](?:de|nl)["']\s*:/;

function walkTs(directory: string): string[] {
	const results: string[] = [];
	for (const entry of readdirSync(directory)) {
		if (entry === "node_modules" || entry === "_generated") continue;
		const full = join(directory, entry);
		if (statSync(full).isDirectory()) {
			results.push(...walkTs(full));
		} else if (entry.endsWith(".ts") || entry.endsWith(".tsx")) {
			results.push(full);
		}
	}
	return results;
}

describe("app/web language seam (#1386)", () => {
	test("forbids raw de/nl branches outside language adapter and language-pack seams", () => {
		const violations: string[] = [];
		for (const dir of SCANNED_DIRS) {
			for (const file of walkTs(join(appRoot, dir))) {
				const rel = relative(appRoot, file);
				if (
					ALLOWED_RAW_LANGUAGE_PATHS.some((pattern) =>
						pattern.test(rel),
					)
				)
					continue;
				const lines = readFileSync(file, "utf8").split("\n");
				for (const [index, line] of lines.entries()) {
					if (RAW_TARGET_LANGUAGE_BRANCH.test(line)) {
						violations.push(`${rel}:${index + 1}: ${line.trim()}`);
					}
				}
			}
		}
		expect(violations).toEqual([]);
	});

	test("registers a SharedLanguageAdapter for every supported target language", () => {
		const expected = [...SUPPORTED_TARGET_LANGUAGE_VALUES].sort();
		expect(Object.keys(SHARED_LANGUAGE_ADAPTERS).sort()).toEqual(expected);
		for (const language of SUPPORTED_TARGET_LANGUAGE_VALUES) {
			expect(sharedLanguageAdapter(language)?.language).toBe(language);
		}
		expect(sharedLanguageAdapter("en")).toBeUndefined();
	});

	test("SharedLanguageAdapter drives spoken citation, cited reflexive, and click-story behavior", () => {
		expect(
			spokenCitationFor(
				{
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Fem" },
				},
				"Bank",
			),
		).toBe("die Bank");
		expect(
			spokenCitationFor(
				{
					language: "nl",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Neut" },
				},
				"huis",
			),
		).toBe("het huis");
		expect(youglishHref("die Bank", "de")).toBe(
			"https://youglish.com/pronounce/Bank/german",
		);
		expect(youglishHref("het huis", "nl")).toBe(
			"https://youglish.com/pronounce/huis/dutch",
		);
		expect(withoutCitedReflexive("sich erinnern", "de")).toBe("erinnern");
		expect(withoutCitedReflexive("op zich nemen", "nl")).toBe("op nemen");
		expect(
			formFeatures({
				language: "nl",
				grundform: false,
				normalizedSurface: "het regent",
				inflectionalFeatures: {
					tense: "Pres",
					expletive: "Subject",
				},
				lemma: {
					language: "nl",
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "regenen",
					coreFeatures: {},
				},
			}).person,
		).toEqual({ kind: "Expletive" });
	});

	test("Hebrew adapter keeps gender, pointing and bare citations without Germanic policies", () => {
		const adapter = SHARED_LANGUAGE_ADAPTERS.he;
		expect(adapter.neutralizesGenderInPlural).toBe(false);
		expect(adapter.expletivePronoun).toBeNull();
		expect(adapter.reflexivePronoun).toBeNull();
		expect(adapter.foldWord("סֵפֶר")).toBe("סֵפֶר");
		expect(adapter.leadingArticlePattern.test("הספר")).toBe(false);
		expect(withoutCitedReflexive("ספר", "he")).toBe("ספר");
		expect(
			spokenCitationFor(
				{
					language: "he",
					family: "Lexeme",
					kind: "NOUN",
					coreFeatures: { gender: "Masc" },
				},
				"ספר",
			),
		).toBe("ספר");
		expect(youglishHref("ספר", "he")).toBe(
			"https://youglish.com/pronounce/%D7%A1%D7%A4%D7%A8/hebrew",
		);
	});
});
