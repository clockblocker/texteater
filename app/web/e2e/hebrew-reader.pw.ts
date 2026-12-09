/// <reference lib="dom" />
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const appRoot = fileURLToPath(new URL("..", import.meta.url));
const sourceText = "והממשלה בשנת 2026.";
const submissionKey = "e2e:hebrew-reader-keyboard";

/** Uses only the explicitly selected e2e deployment; no model calls. */
function seedScroll(): void {
	const envFile = process.env.TF_WEB_E2E_CONVEX_ENV_FILE;
	if (!envFile)
		throw new Error(
			"Set TF_WEB_E2E_CONVEX_ENV_FILE to an isolated e2e backend.",
		);
	const segments = [
		{ kind: "ResolvableText", text: "ו" },
		{ kind: "ResolvableText", text: "ה" },
		{ kind: "ResolvableText", text: "ממשלה" },
		{ kind: "Whitespace", text: " " },
		{ kind: "ResolvableText", text: "בשנת" },
		{ kind: "Whitespace", text: " " },
		{ kind: "ResolvableText", text: "2026" },
		{ kind: "Punctuation", text: "." },
	];
	const output = execFileSync(
		"bunx",
		[
			"convex",
			"run",
			"--env-file",
			envFile,
			"persistence:persistSubmittedScroll",
			JSON.stringify({
				submissionKey,
				sourceText,
				language: "he",
				sentences: [
					{
						segmentedSentenceId: `${submissionKey}:0`,
						position: 0,
						paragraph: 0,
						language: "he",
						stitchedText: sourceText,
						segments,
						units: [
							{ segments: [0], route: "Unresolved" },
							{ segments: [1, 2], route: "Unresolved" },
							{ segments: [4], route: "Unresolved" },
							{ segments: [6], route: "Unresolved" },
						],
					},
				],
			}),
		],
		{
			cwd: appRoot,
			encoding: "utf8",
			env: { ...process.env, CONVEX_AGENT_MODE: "anonymous" },
		},
	);
	if (!(JSON.parse(output) as { scrollId?: string }).scrollId)
		throw new Error("Hebrew reader fixture was not stored");
}

test("Add dialog keeps upstream intake UX and offers Hebrew", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Add a text" }).click();
	const dialog = page.getByRole("dialog", { name: "Add a text" });
	await dialog.getByRole("radio", { name: "Hebrew", exact: true }).check();
	const text = dialog.getByRole("textbox", {
		name: "Hebrew text, article link, or YouTube video URL",
	});
	await expect(text).toHaveAttribute("dir", "auto");
	await expect(text).toHaveAttribute("placeholder", "הילד קרא ספר בבית.");
	await expect(
		dialog.getByRole("button", { name: "Choose a file" }),
	).toBeVisible();
	await text.fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
	await expect(
		dialog.getByRole("button", { name: "Import video book" }),
	).toBeVisible();
});

test("stored Hebrew article and Head share preview without merging source hit targets", async ({
	page,
}) => {
	test.setTimeout(60_000);
	seedScroll();
	await page.goto("/");
	await page.getByText("E2E fixtures", { exact: true }).click();
	await page
		.getByRole("button", { name: /^והממשלה בשנת 2026\./ })
		.first()
		.click();
	const reader = page.locator('[data-slot="text-reader"]');
	await expect(reader.locator("[data-sentence]")).toHaveAttribute(
		"lang",
		"he",
	);
	const segment = (text: string) =>
		reader
			.locator('[data-slot="reader-segment"]')
			.filter({ hasText: new RegExp(`^${text}$`) });
	const conjunction = segment("ו");
	const article = segment("ה");
	const noun = segment("ממשלה");
	await article.focus();
	await expect(article).toHaveAttribute("data-state", "unknown-preview");
	await expect(noun).toHaveAttribute("data-state", "unknown-preview");
	await expect(conjunction).not.toHaveAttribute("data-state", /./);
	await page.setViewportSize({ width: 320, height: 700 });
	const tops = await Promise.all(
		[conjunction, article, noun].map((button) =>
			button.evaluate((element) => element.getBoundingClientRect().top),
		),
	);
	expect(new Set(tops).size).toBe(1);
});
