import { afterEach, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { api } from "../convex/_generated/api";
import { MAX_CLIPPED_HTML_BYTES } from "../convex/clippedHtmlIntake";
import { listLibrary } from "../convex/library";
import { replaceModelTransports } from "../convex/model/deploymentDumgen";
import { LINK_REJECTED_MESSAGE } from "../server/linkIntake";
import { createTestConvex } from "./support/convex";
import { fakeJev } from "./support/jev";
import { fakeTypeSafe } from "./support/providers";

/**
 * Direct clipped HTML intake (#1375): rendered DOM HTML handed off from the
 * browser clipper is validated, read through `readPage` (Defuddle + linkedom
 * + `scrollFromHtml`), stored with its HTML Original private to its Visitor,
 * and deduplicated per Visitor, language, and normalized URL.
 */

const savedArticleHtml = readFileSync(
	join(import.meta.dir, "fixtures", "saved-article.html"),
	"utf8",
);

const GERMAN_ARTICLE_URL = "https://stadtbote.example/lokales/faehre";
const DUTCH_ARTICLE_URL = "https://havenblad.example/nieuws/veerboot";

const DUTCH_ARTICLE_HTML = `<html lang="nl"><head><meta charset="utf-8"><title>De veerboot vaart weer | Havenblad</title></head><body><main><article><h1>De veerboot vaart weer</h1><p>Na drie maanden stilstand verbindt de oude veerboot eindelijk weer beide oevers van de rivier. In de vroege ochtend stonden de eerste forensen al met hun fiets op de houten steiger te wachten op de eerste overtocht naar de binnenstad.</p><p>De bemanning heeft tijdens de lange pauze beide motoren grondig vervangen en het hele dek opnieuw geschilderd. De dienstregeling blijft precies zoals reizigers gewend zijn en de boot vertrekt voortaan elk kwartier vanaf de kade bij het station.</p><p>Voor de komende winter bekijkt de gemeente of een extra late afvaart haalbaar is voor bezoekers van het theater en het avondonderwijs.</p></article></main></body></html>`;

const DUTCH_NO_TITLE_HTML = `<html lang="nl"><body><main><article><p>Na drie maanden stilstand verbindt de oude veerboot eindelijk weer beide oevers van de rivier. In de vroege ochtend stonden de eerste forensen al met hun fiets op de houten steiger te wachten op de eerste overtocht naar de binnenstad.</p><p>De bemanning heeft tijdens de lange pauze beide motoren grondig vervangen en het hele dek opnieuw geschilderd. De dienstregeling blijft precies zoals reizigers gewend zijn en de boot vertrekt voortaan elk kwartier vanaf de kade bij het station.</p><p>Voor de komende winter bekijkt de gemeente of een extra late afvaart haalbaar is voor bezoekers van het theater en het avondonderwijs.</p></article></main></body></html>`;

const TEASER_HTML = `<html lang="de"><head><title>Nur für Abonnenten</title></head><body><main><article><h1>Nur für Abonnenten</h1><p>Bitte melden Sie sich an, um diesen Artikel weiterzulesen.</p></article></main></body></html>`;

let restore: (() => void) | undefined;
afterEach(() => {
	restore?.();
	restore = undefined;
});

function withFakeJev(languages?: Readonly<Record<string, string>>) {
	const providers = fakeTypeSafe(fakeJev({ languages }));
	restore = providers.restore;
	return providers;
}

/** Answers Dutch for every sentence `language.detect` asks about. */
function withDutchJev() {
	const dutchJev = fakeJev();
	const ask: typeof dutchJev.ask = async (request, meta) => {
		const answers: Record<
			string,
			{
				type: "choice";
				choice: string;
				confidence: number;
				probabilities: Record<string, number>;
			}
		> = {};
		const sentences = Array.isArray(request.state.sentences)
			? (request.state.sentences as string[])
			: [];
		const languageMap: Record<string, string> = {};
		for (const sentence of sentences) {
			languageMap[sentence] = "Dutch";
		}
		const delegated = fakeJev({ languages: languageMap });
		const response = await delegated.ask(request, meta);
		dutchJev.sent.push(...delegated.sent);
		return { ...response, answers: { ...answers, ...response.answers } };
	};
	const providers = fakeTypeSafe({ ask, sent: dutchJev.sent });
	restore = providers.restore;
	return providers;
}

async function caughtError(promise: Promise<unknown>): Promise<unknown> {
	try {
		await promise;
		return undefined;
	} catch (error) {
		return error;
	}
}

test("submitClippedHtml stores rendered German HTML as a private Scroll with its Original", async () => {
	withFakeJev();
	const t = createTestConvex();

	// Strip doctype to mirror `document.documentElement.outerHTML` from the clipper.
	const outerHtml = savedArticleHtml.replace(/^<!DOCTYPE html>\s*/iu, "");
	const result = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-1",
		html: outerHtml,
		url: GERMAN_ARTICLE_URL,
		title: "Fallback Title",
	});
	if (result.status !== "Accepted") throw new Error(JSON.stringify(result));
	expect(result.title).toBe("Die Fähre fährt wieder");

	const scroll = await t.run((ctx) => ctx.db.get(result.scrollId));
	expect(scroll).toMatchObject({
		title: "Die Fähre fährt wieder",
		language: "de",
		sourceText: GERMAN_ARTICLE_URL,
		owner: "visitor-1",
		link: { url: GERMAN_ARTICLE_URL },
	});

	const storedOriginal = await t.run(async (ctx) => {
		const id = scroll?.link?.originalId;
		const blob = id ? await ctx.storage.get(id) : null;
		return blob ? blob.text() : null;
	});
	expect(storedOriginal).toBe(outerHtml);

	const listed = (visitorId: string) =>
		t.run(async (ctx) =>
			(await listLibrary(ctx, visitorId)).map((entry) => entry.title),
		);
	expect(await listed("visitor-1")).toEqual(["Die Fähre fährt wieder"]);
	expect(await listed("visitor-2")).toEqual([]);

	const view1 = await t.query(api.scrollViews.get, {
		scrollId: result.scrollId,
		visitorId: "visitor-1",
	});
	expect(view1?.originalUrl).toBe(GERMAN_ARTICLE_URL);
	expect(view1?.folios).toBeUndefined();
	expect(
		await t.query(api.scrollViews.get, {
			scrollId: result.scrollId,
			visitorId: "visitor-2",
		}),
	).toBeNull();
});

test("submitClippedHtml stores rendered Dutch HTML and falls back to clipped title when HTML has none", async () => {
	withDutchJev();
	const t = createTestConvex();

	const titled = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-nl",
		html: DUTCH_ARTICLE_HTML,
		url: DUTCH_ARTICLE_URL,
		language: "nl",
	});
	if (titled.status !== "Accepted") throw new Error(JSON.stringify(titled));
	expect(titled.title).toBe("De veerboot vaart weer");

	const titledScroll = await t.run((ctx) => ctx.db.get(titled.scrollId));
	expect(titledScroll).toMatchObject({
		language: "nl",
		title: "De veerboot vaart weer",
		owner: "visitor-nl",
		link: { url: DUTCH_ARTICLE_URL },
	});

	const fallbackUrl = "https://havenblad.example/nieuws/zonder-kop";
	const untitled = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-nl",
		html: DUTCH_NO_TITLE_HTML,
		url: fallbackUrl,
		title: "  Veerboot in de ochtend  ",
		language: "nl",
	});
	if (untitled.status !== "Accepted")
		throw new Error(JSON.stringify(untitled));
	expect(untitled.title).toBe("Veerboot in de ochtend");

	const untitledScroll = await t.run((ctx) => ctx.db.get(untitled.scrollId));
	expect(untitledScroll).toMatchObject({
		language: "nl",
		title: "Veerboot in de ochtend",
		owner: "visitor-nl",
	});
});

test("submitClippedHtml rejects a teaser with fewer than 50 words before model work and leaks no blob", async () => {
	const providers = withFakeJev();
	const t = createTestConvex();

	const result = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-1",
		html: TEASER_HTML,
		url: "https://stadtbote.example/paywall",
	});
	expect(result).toEqual({
		status: "Rejected",
		message: LINK_REJECTED_MESSAGE,
	});
	expect(providers.requests).toEqual([]);
	expect(
		await t.run(async (ctx) => ({
			scrolls: await ctx.db.query("scrolls").collect(),
			files: await ctx.db.system.query("_storage").collect(),
		})),
	).toEqual({ scrolls: [], files: [] });
});

test("submitClippedHtml deletes the stored Original blob when intake rejects or throws", async () => {
	const t = createTestConvex();

	// 1. Over-long single sentence passes readPage (>= 50 words) and stores
	// the Original blob, then analyzeScroll returns Rejected and must delete it.
	const providers = withFakeJev();
	const runOnSentence =
		"Die alte Fähre verbindet beide Ufer des Flusses und fährt ohne Pause durch den Morgen ".repeat(
			35,
		);
	const overLongHtml = `<html lang="de"><body><main><article><h1>Langer Satz</h1><p>${runOnSentence}</p></article></main></body></html>`;
	const rejected = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-1",
		html: overLongHtml,
		url: "https://stadtbote.example/langer-satz",
	});
	expect(rejected.status).toBe("Rejected");
	expect(providers.requests).toEqual([]);
	expect(
		await t.run(async (ctx) => ({
			scrolls: await ctx.db.query("scrolls").collect(),
			files: await ctx.db.system.query("_storage").collect(),
		})),
	).toEqual({ scrolls: [], files: [] });

	// 2. Missing TypeSafe transport throws out of analyzeScroll; catch deletes Original.
	restore?.();
	restore = replaceModelTransports({});
	const failure = await caughtError(
		t.action(api.clippedHtmlIntake.submitClippedHtml, {
			visitorId: "visitor-1",
			html: savedArticleHtml,
			url: GERMAN_ARTICLE_URL,
		}),
	);
	expect(failure).toBeDefined();

	expect(
		await t.run(async (ctx) => ({
			scrolls: await ctx.db.query("scrolls").collect(),
			files: await ctx.db.system.query("_storage").collect(),
		})),
	).toEqual({ scrolls: [], files: [] });
});

test("submitClippedHtml rejects HTML over 5 MB UTF-8 bytes and non-http(s) URLs with no side effects", async () => {
	const providers = withFakeJev();
	const t = createTestConvex();

	// Exceeds 5 MB in UTF-8 bytes using multi-byte characters (~2.5M × 2 bytes = >5 MB).
	const oversizedUtf8 = `<html lang="de"><body><article><p>${"ä".repeat(
		Math.floor(MAX_CLIPPED_HTML_BYTES / 2) + 100,
	)}</p></article></body></html>`;
	const oversized = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-1",
		html: oversizedUtf8,
		url: GERMAN_ARTICLE_URL,
	});
	expect(oversized.status).toBe("Rejected");

	for (const badUrl of [
		"file:///etc/passwd",
		"chrome://extensions",
		"ftp://example.org/article.html",
		"javascript:alert(1)",
		"not a url",
		"",
	]) {
		const rejected = await t.action(
			api.clippedHtmlIntake.submitClippedHtml,
			{
				visitorId: "visitor-1",
				html: savedArticleHtml,
				url: badUrl,
			},
		);
		expect({ badUrl, status: rejected.status }).toEqual({
			badUrl,
			status: "Rejected",
		});
	}

	const unsupportedLang = await t.action(
		api.clippedHtmlIntake.submitClippedHtml,
		{
			visitorId: "visitor-1",
			html: savedArticleHtml,
			url: GERMAN_ARTICLE_URL,
			language: "en",
		},
	);
	expect(unsupportedLang.status).toBe("Rejected");

	const blankVisitorError = await caughtError(
		t.action(api.clippedHtmlIntake.submitClippedHtml, {
			visitorId: "   ",
			html: savedArticleHtml,
			url: GERMAN_ARTICLE_URL,
		}),
	);
	expect(blankVisitorError).toBeDefined();

	expect(providers.requests).toEqual([]);
	expect(
		await t.run(async (ctx) => ({
			scrolls: await ctx.db.query("scrolls").collect(),
			files: await ctx.db.system.query("_storage").collect(),
		})),
	).toEqual({ scrolls: [], files: [] });
});

test("submitClippedHtml deduplicates per Visitor, language, and normalized URL", async () => {
	const providers = withFakeJev();
	const t = createTestConvex();

	const first = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-1",
		html: savedArticleHtml,
		url: GERMAN_ARTICLE_URL,
	});
	if (first.status !== "Accepted") throw new Error(JSON.stringify(first));

	const requestsAfterFirst = providers.requests.length;
	const filesAfterFirst = await t.run((ctx) =>
		ctx.db.system.query("_storage").collect(),
	);
	expect(filesAfterFirst).toHaveLength(1);

	// Same Visitor + same URL (with fragment and surrounding whitespace) reuses
	// the existing Scroll with zero extra model calls and zero extra blobs.
	const duplicate = await t.action(api.clippedHtmlIntake.submitClippedHtml, {
		visitorId: "visitor-1",
		html: savedArticleHtml,
		url: `  ${GERMAN_ARTICLE_URL}#comments  `,
	});
	expect(duplicate).toEqual(first);
	expect(providers.requests.length).toBe(requestsAfterFirst);
	expect(
		await t.run((ctx) => ctx.db.system.query("_storage").collect()),
	).toHaveLength(1);

	// Another Visitor clipping the same URL gets their own private Scroll.
	const otherVisitor = await t.action(
		api.clippedHtmlIntake.submitClippedHtml,
		{
			visitorId: "visitor-2",
			html: savedArticleHtml,
			url: GERMAN_ARTICLE_URL,
		},
	);
	expect(otherVisitor.status).toBe("Accepted");
	if (otherVisitor.status === "Accepted") {
		expect(otherVisitor.scrollId).not.toBe(first.scrollId);
	}
});
