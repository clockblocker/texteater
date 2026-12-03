import { describe, expect, test } from "bun:test";
import { zipSync } from "fflate";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { MAX_INFLATED_BYTES, MAX_ZIP_ENTRIES } from "../server/epubArchive";
import {
	DRM_EPUB_MESSAGE,
	EMPTY_EPUB_MESSAGE,
	extractEpub,
	FIXED_LAYOUT_EPUB_MESSAGE,
	IMAGE_ONLY_EPUB_MESSAGE,
	INVALID_EPUB_MESSAGE,
	TOO_LARGE_EPUB_MESSAGE,
} from "../server/epubExtraction";
import { extractBookFile, extractorFor } from "../server/extraction";
import { planTextFile } from "../server/textFileIntake";
import { MAX_SENTENCES_PER_SCROLL } from "../server/textSubmissionLimits";
import {
	EPUB_FILE_TOO_LARGE_MESSAGE,
	EPUB_MIME_TYPE,
	fileSizeLimitViolation,
	MAX_EPUB_FILE_BYTES,
	MAX_TEXT_FILE_BYTES,
	TEXT_FILE_TOO_LARGE_MESSAGE,
} from "../shared/text-file-limits";
import { createTestConvex } from "./support/convex";
import {
	asScroll,
	asSection,
	bodyText,
	EPUB_VISITOR,
	type EpubScroll,
	type EpubSpec,
	effiFrontMatterEpub,
	encXml,
	headingText,
	makeEpub,
	navDoc,
	navLinks,
	ncxDoc,
	prozessEpub,
	readRoot,
	rejectedOf,
	sec,
	spoofStoredZipSizes,
	submitEpub,
	toBytes,
	verwandlungEpub,
	xhtml,
} from "./support/epub";

const limitOf = (name: string, mimeType: string, size: number) =>
	fileSizeLimitViolation({ name, mimeType, size });

describe("extractEpub", () => {
	test("slices one-file Die Verwandlung at #fragment anchors with percent-decoded paths", () => {
		const { root } = readRoot(verwandlungEpub(), "verwandlung.epub");
		expect(root.title).toBe("Die Verwandlung");
		expect(root.contents.map((c) => headingText(asScroll(c)))).toEqual([
			"I.",
			"II.",
			"III.",
		]);
		const first = asScroll(root.contents[0]);
		expect(first.blocks.some((b) => b.kind === "SceneBreak")).toBe(true);
		const text = bodyText(first);
		expect(text).toContain("Als Gregor Samsa eines Morgens");
		expect(text).toContain("Gregors Blick richtete sich");
		expect(text).not.toContain("Project Gutenberg");
		expect(text).not.toContain("Eine Fußnote");
		expect(text).not.toContain("Abenddämmerung");
	});

	test("builds nested Sections, keeps intro text before first child, spans cross-file chapters, and folds root", () => {
		const { root } = readRoot(prozessEpub());
		expect(root.title).toBe("Der Prozess");
		expect(root.contents.map((c) => asSection(c).title)).toEqual([
			"Erster Teil",
			"Zweiter Teil",
		]);
		const part1 = asSection(root.contents[0]);
		const part2 = asSection(root.contents[1]);
		expect(part1.contents).toHaveLength(3);
		const [intro, k1, k2] = part1.contents.map(asScroll);
		expect(intro?.heading).toBeUndefined();
		expect(bodyText(intro as EpubScroll)).toContain(
			"Einleitung zum ersten Teil.",
		);
		expect(headingText(k1 as EpubScroll)).toBe("Kapitel 1");
		expect(bodyText(k1 as EpubScroll)).toContain("Josef K.");
		expect(headingText(k2 as EpubScroll)).toBe("Kapitel 2");
		expect(bodyText(k2 as EpubScroll)).toContain("Fortsetzung im nächsten");
		expect(bodyText(k2 as EpubScroll)).not.toContain("Dritter Abschnitt");
		expect(part2.contents).toHaveLength(1);
		const k3 = asScroll(part2.contents[0]);
		expect(headingText(k3)).toBe("Kapitel 3");
		expect(bodyText(k3)).toContain("Dritter Abschnitt beginnt hier.");
	});

	test("falls back to EPUB 2 NCX and then to linear spine files", () => {
		const ncx = readRoot(
			makeEpub({
				title: "NCX Buch",
				files: {
					"c1.xhtml": xhtml("<h1>Anfang</h1><p>Erster Satz.</p>"),
					"c2.xhtml": xhtml("<h1>Ende</h1><p>Zweiter Satz.</p>"),
				},
				ncxXml: ncxDoc([
					["c1.xhtml", "Anfang"],
					["c2.xhtml", "Ende"],
				]),
			}),
		);
		expect(ncx.hasNav).toBe(true);
		expect(ncx.root.contents.map((c) => headingText(asScroll(c)))).toEqual([
			"Anfang",
			"Ende",
		]);

		const spine = readRoot(
			makeEpub({
				title: "Ohne Nav",
				files: {
					"s1.xhtml": xhtml("<h1>Eins</h1><p>Erster Absatz.</p>"),
					"s2.xhtml": xhtml("<p>Zweiter Absatz ohne Titel.</p>"),
				},
			}),
		);
		expect(spine.hasNav).toBe(false);
		expect(headingText(asScroll(spine.root.contents[0]))).toBe("Eins");
		const s2 = asScroll(spine.root.contents[1]);
		expect(s2.heading).toBeUndefined();
		expect(bodyText(s2)).toBe("Zweiter Absatz ohne Titel.");
	});

	test("decodes HTML4 named entities in XHTML while preserving XML built-ins", () => {
		const { root } = readRoot(
			makeEpub({
				title: "M&auml;rchen &amp; Gr&uuml;&szlig;e",
				files: {
					"ch1.xhtml": xhtml(
						"<h1>Tr&auml;ume</h1><p>Gro&szlig;e&nbsp;Tr&auml;ume&mdash;&ldquo;Ver&shy;wand&shy;lung&rdquo; &amp; &lt;Test&gt;.</p>",
					),
				},
				navHtml: navLinks([["ch1.xhtml", "Tr&auml;ume"]]),
			}),
		);
		expect(root.title).toBe("Märchen & Grüße");
		const scroll = asScroll(root.contents[0]);
		expect(headingText(scroll)).toBe("Träume");
		expect(bodyText(scroll)).toBe(
			"Große\u00A0Träume—“Verwandlung” & <Test>.",
		);
	});

	test("resolves <body id> anchors, nested <span><a> nav links, and keeps NCX ahead of landmarks", () => {
		const { root } = readRoot(
			makeEpub({
				title: "Ankerbuch",
				files: {
					"ch1.xhtml": xhtml(
						'<h1>Kapitel 1</h1><p>Erster Abschnitt.</p><h2 id="ch2">Kapitel 2</h2><p>Zweiter Abschnitt.</p>',
						"",
						'id="ch1"',
					),
				},
				navHtml: navDoc(
					'<li><span><a href="ch1.xhtml#ch1">Kapitel 1</a></span></li>' +
						'<li><span><a href="ch1.xhtml#ch2">Kapitel 2</a></span></li>',
				),
			}),
		);
		expect(root.contents.map((c) => headingText(asScroll(c)))).toEqual([
			"Kapitel 1",
			"Kapitel 2",
		]);
		expect(bodyText(asScroll(root.contents[0]))).toBe("Erster Abschnitt.");
		expect(bodyText(asScroll(root.contents[1]))).toBe("Zweiter Abschnitt.");

		const landmarksWithNcx = readRoot(
			makeEpub({
				title: "Landmarks Buch",
				files: {
					"c1.xhtml": xhtml("<h1>Eins</h1><p>Text eins.</p>"),
					"c2.xhtml": xhtml("<h1>Zwei</h1><p>Text zwei.</p>"),
				},
				navHtml: xhtml(
					'<nav epub:type="landmarks"><ol><li><a epub:type="bodymatter" href="c1.xhtml">Start</a></li></ol></nav>',
				),
				ncxXml: ncxDoc([
					["c1.xhtml", "Eins"],
					["c2.xhtml", "Zwei"],
				]),
			}),
		);
		expect(
			landmarksWithNcx.root.contents.map((c) => headingText(asScroll(c))),
		).toEqual(["Eins", "Zwei"]);
	});

	test("reads Hebrew work with niqqud in logical order and drops footnotes", () => {
		const { root } = readRoot(
			makeEpub({
				title: "שירת הים",
				files: {
					"ch1.xhtml": xhtml(
						'<h1>פרק א</h1><p>הִנֵּה בִּשְׁנֵי סִפְרֵי־הַבְּרִית נִכְתַּב הַדָּבָר.<a epub:type="noteref" href="#n1">1</a> וְהַגֶּשֶׁם יָרַד בִּירוּשָׁלַיִם.</p><aside epub:type="footnote" id="n1"><p>הערת שוליים שצריכה להיעלם.</p></aside>',
						'xml:lang="he" dir="rtl"',
					),
				},
				navHtml: navLinks([["ch1.xhtml", "פרק א"]]),
			}),
		);
		const scroll = asScroll(root.contents[0]);
		expect(root.title).toBe("שירת הים");
		expect(headingText(scroll)).toBe("פרק א");
		const text = bodyText(scroll);
		expect(text).toContain("הִנֵּה בִּשְׁנֵי סִפְרֵי־הַבְּרִית".normalize("NFC"));
		expect(text).toContain("וְהַגֶּשֶׁם יָרַד בִּירוּשָׁלַיִם".normalize("NFC"));
		expect(text).not.toContain("הערת שוליים");
	});

	test("drops front matter, labeled printed TOCs, and Gutenberg boilerplate without wiping single-file books", () => {
		const { root } = readRoot(effiFrontMatterEpub());
		expect(root.contents.map((c) => headingText(asScroll(c)))).toEqual([
			"Kapitel 1",
			"Kapitel 2",
			"Kapitel 3",
		]);
		const allText = root.contents
			.map((c) => bodyText(asScroll(c)))
			.join(" ");
		expect(allText).toContain("Verlauf der langen Erzählung");
		for (const dropped of [
			"Verlag",
			"Copyright",
			"Colophon",
			"Imprimatur",
			"Freunde",
			"Motto",
			"Abbildungen",
			"Tabellen",
			"Gutenberg Header",
			"Gutenberg Footer",
		]) {
			expect(allText).not.toContain(dropped);
		}

		const singleFile = readRoot(
			makeEpub({
				title: "Einzeldatei",
				guide: '<reference type="title-page" title="Title" href="book.xhtml"/>',
				files: {
					"book.xhtml": xhtml(
						'<h1>Einzeldatei</h1><h2 id="c1">Kapitel 1</h2><p>Der erste Satz im Buch.</p><h2 id="c2">Kapitel 2</h2><p>Der zweite Satz im Buch.</p>',
					),
				},
				navHtml: navLinks([
					["book.xhtml", "Title Page"],
					["book.xhtml#c1", "Kapitel 1"],
					["book.xhtml#c2", "Kapitel 2"],
				]),
			}),
		);
		expect(
			singleFile.root.contents.map((c) => headingText(asScroll(c))),
		).toEqual(["Kapitel 1", "Kapitel 2"]);
		expect(bodyText(asScroll(singleFile.root.contents[0]))).toBe(
			"Der erste Satz im Buch.",
		);
	});

	test("refuses DRM and malformed encryption.xml while allowing IDPF/Adobe obfuscated fonts including octet-stream .woff2", () => {
		const base: EpubSpec = {
			title: "Schriftbuch",
			files: {
				"ch1.xhtml": xhtml(
					"<h1>Kapitel 1</h1><p>Ein lesbarer Satz.</p>",
				),
				"fonts/serif.otf": new Uint8Array([0, 1, 2, 3]),
				"fonts/sans.ttf": new Uint8Array([4, 5, 6, 7]),
				"fonts/display.woff2": new Uint8Array([8, 9, 10, 11]),
			},
			mimeOverrides: {
				"fonts/display.woff2": "application/octet-stream",
			},
			navHtml: navLinks([["ch1.xhtml", "Kapitel 1"]]),
		};
		for (const drm of [
			"META-INF/rights.xml",
			"META-INF/license.lcpl",
			"META-INF/sinf.xml",
		]) {
			expect(
				rejectedOf({ ...base, extraZip: { [drm]: "<d/>" } }),
			).toEqual({
				kind: "Rejected",
				message: DRM_EPUB_MESSAGE,
			});
		}

		for (const badEnc of [
			"",
			"not xml at all",
			'<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container"></encryption>',
			'<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><enc:EncryptedData>',
		]) {
			expect(
				rejectedOf({
					...base,
					extraZip: { "META-INF/encryption.xml": badEnc },
				}),
			).toEqual({ kind: "Rejected", message: DRM_EPUB_MESSAGE });
		}

		for (const algo of [
			"http://www.w3.org/2001/04/xmlenc#aes128-cbc",
			"http://www.idpf.org/2008/embedding",
		]) {
			expect(
				rejectedOf({
					...base,
					extraZip: {
						"META-INF/encryption.xml": encXml([
							[algo, "OEBPS/ch1.xhtml"],
						]),
					},
				}),
			).toEqual({ kind: "Rejected", message: DRM_EPUB_MESSAGE });
		}

		expect(
			rejectedOf({
				...base,
				extraZip: {
					"META-INF/encryption.xml": encXml([
						[
							"http://www.idpf.org/2008/embedding",
							"OEBPS/fonts/serif.otf",
						],
						[
							"http://ns.adobe.com/pdf/enc#RC",
							"OEBPS/fonts/sans.ttf",
						],
						[
							"http://www.idpf.org/2008/embedding",
							"OEBPS/fonts/display.woff2",
						],
					]),
				},
			}).kind,
		).toBe("Extracted");
	});

	test("distinguishes fixed-layout refines, image-only vs empty EPUBs, deep nesting, and ZIP bombs", () => {
		expect(
			rejectedOf({
				title: "Comic",
				meta: '<meta property="rendition:layout">pre-paginated</meta>',
				files: { "p1.xhtml": xhtml("<p>Text auf fester Seite.</p>") },
			}),
		).toEqual({ kind: "Rejected", message: FIXED_LAYOUT_EPUB_MESSAGE });

		expect(
			readRoot(
				makeEpub({
					title: "Reflowable Mit Cover",
					meta: '<meta refines="#cover" property="rendition:layout">pre-paginated</meta>',
					itemIds: { "cover.xhtml": "cover", "ch1.xhtml": "ch1" },
					files: {
						"cover.xhtml": xhtml(
							sec("cover", '<img src="c.jpg"/>'),
						),
						"ch1.xhtml": xhtml(
							"<h1>Kapitel 1</h1><p>Ein normaler Fließtext im Buch.</p>",
						),
					},
					navHtml: navLinks([["ch1.xhtml", "Kapitel 1"]]),
				}),
			).root.title,
		).toBe("Reflowable Mit Cover");

		expect(
			rejectedOf({
				title: "Bilderbuch",
				files: {
					"p1.xhtml": xhtml(
						'<figure><img src="page1.jpg" alt="S1"/></figure><p>Seite 1</p>',
					),
					"p2.xhtml": xhtml(
						'<svg><image href="page2.jpg"/></svg><p>Seite 2</p>',
					),
					"page1.jpg": new Uint8Array([0xff, 0xd8]),
				},
			}),
		).toEqual({ kind: "Rejected", message: IMAGE_ONLY_EPUB_MESSAGE });

		expect(
			rejectedOf({
				title: "Leer",
				files: { "p1.xhtml": xhtml("<p>   </p>") },
			}),
		).toEqual({ kind: "Rejected", message: EMPTY_EPUB_MESSAGE });

		expect(extractEpub({ bytes: toBytes("not a zip") })).toEqual({
			kind: "Rejected",
			message: INVALID_EPUB_MESSAGE,
		});
		expect(
			extractEpub({
				bytes: new Uint8Array(zipSync({ "a.txt": toBytes("hi") })),
			}),
		).toEqual({ kind: "Rejected", message: INVALID_EPUB_MESSAGE });

		for (const depth of [5_000, 15_000]) {
			const deep = makeEpub({
				title: "Tief",
				files: {
					"deep.xhtml": xhtml(
						`${"<div>".repeat(depth)}<p>Tiefer Text.</p>${"</div>".repeat(depth)}`,
					),
				},
			});
			expect(extractEpub({ bytes: deep })).toEqual({
				kind: "Rejected",
				message: INVALID_EPUB_MESSAGE,
			});
		}

		const storedZip = new Uint8Array(
			zipSync({ "a.xhtml": toBytes("<p>Hi</p>") }, { level: 0 }),
		);
		expect(
			extractEpub({
				bytes: spoofStoredZipSizes(
					storedZip,
					MAX_INFLATED_BYTES + 1,
					10,
				),
			}),
		).toEqual({ kind: "Rejected", message: TOO_LARGE_EPUB_MESSAGE });

		const manyEntries: Record<string, Uint8Array> = {};
		for (let i = 0; i <= MAX_ZIP_ENTRIES + 5; i += 1) {
			manyEntries[`f${i}.txt`] = new Uint8Array([0x61]);
		}
		expect(
			extractEpub({ bytes: new Uint8Array(zipSync(manyEntries)) }),
		).toEqual({ kind: "Rejected", message: TOO_LARGE_EPUB_MESSAGE });

		expect(
			extractEpub({
				bytes: new Uint8Array(
					zipSync({ "bomb.xhtml": new Uint8Array(2 * 1024 * 1024) }),
				),
			}),
		).toEqual({ kind: "Rejected", message: TOO_LARGE_EPUB_MESSAGE });
	});

	test("cuts oversized EPUB chapters via cutBySize preserving Headings, keeps EPUBs out of extractorFor, and enforces limits", () => {
		const half = Math.floor(MAX_SENTENCES_PER_SCROLL / 2) + 60;
		const makeParas = (prefix: string, count: number) =>
			Array.from(
				{ length: count },
				(_, i) => `<p>${prefix} ${(i + 1).toString()} im Kapitel.</p>`,
			).join("");
		const planned = planTextFile({
			name: "langes.epub",
			mimeType: EPUB_MIME_TYPE,
			bytes: makeEpub({
				title: "Langes Buch",
				files: {
					"big.xhtml": xhtml(
						`<h1>Lang</h1><h2>Abschnitt Eins</h2>${makeParas("Erster Satz", half)}<h2>Abschnitt Zwei</h2>${makeParas("Zweiter Satz", half)}`,
					),
				},
				navHtml: navLinks([["big.xhtml", "Lang"]]),
			}),
		});
		expect(planned.kind).toBe("Planned");
		if (planned.kind === "Planned") {
			expect(planned.plan.scrolls.length).toBeGreaterThan(1);
			expect(
				planned.plan.scrolls.every(
					(s) => s.sentences.length <= MAX_SENTENCES_PER_SCROLL,
				),
			).toBe(true);
			const headings = planned.plan.scrolls.flatMap((s) =>
				s.extractedText.blocks
					.filter((b) => b.kind === "Heading")
					.map((b) => b.runs.map((r) => r.text).join("")),
			);
			expect(headings).toEqual(["Abschnitt Eins", "Abschnitt Zwei"]);
		}

		const shortPlanned = planTextFile({
			name: "kurz.epub",
			mimeType: EPUB_MIME_TYPE,
			bytes: makeEpub({
				title: "Kurze Sätze",
				files: {
					"short.xhtml": xhtml(
						Array.from(
							{ length: MAX_SENTENCES_PER_SCROLL + 50 },
							() => "<p>Ja.</p>",
						).join(""),
					),
				},
			}),
		});
		expect(shortPlanned.kind).toBe("Planned");
		if (shortPlanned.kind === "Planned") {
			expect(shortPlanned.plan.scrolls.length).toBeGreaterThan(1);
			expect(
				shortPlanned.plan.scrolls.every(
					(s) => s.sentences.length <= MAX_SENTENCES_PER_SCROLL,
				),
			).toBe(true);
		}

		expect(
			extractorFor({
				mimeType: EPUB_MIME_TYPE,
				name: "book.epub",
				body: new Uint8Array(),
			}),
		).toBeUndefined();
		expect(
			extractBookFile({
				mimeType: EPUB_MIME_TYPE,
				name: "verwandlung.epub",
				body: verwandlungEpub(),
			}).kind,
		).toBe("Extracted");
		expect(
			limitOf("book.epub", EPUB_MIME_TYPE, MAX_TEXT_FILE_BYTES + 1),
		).toBeUndefined();
		expect(
			limitOf("book.epub", EPUB_MIME_TYPE, MAX_EPUB_FILE_BYTES + 1),
		).toBe(EPUB_FILE_TOO_LARGE_MESSAGE);
		expect(limitOf("book.txt", "text/plain", MAX_TEXT_FILE_BYTES + 1)).toBe(
			TEXT_FILE_TOO_LARGE_MESSAGE,
		);
	});
});

describe("submitTextFile with EPUB", () => {
	test("writes Sections, Scrolls, Sentences, and Folios to Convex and cleans up rejected uploads including deep nesting", async () => {
		const t = createTestConvex();
		const { storageId, result } = await submitEpub(t, verwandlungEpub());
		if (result.status !== "Accepted") throw new Error(result.message);
		expect(result.title).toBe("Die Verwandlung");

		expect(
			await t.query(api.library.list, { visitorId: EPUB_VISITOR }),
		).toEqual([
			expect.objectContaining({
				kind: "Section",
				sectionId: result.sectionId,
				title: "Die Verwandlung",
			}),
		]);
		const codex = await t.query(api.library.codex, {
			sectionId: result.sectionId,
			visitorId: EPUB_VISITOR,
		});
		expect(codex?.entries.map(({ kind, title }) => [kind, title])).toEqual([
			["Scroll", "I."],
			["Scroll", "II."],
			["Scroll", "III."],
		]);

		const first = codex?.entries[0];
		if (first?.kind !== "Scroll") throw new Error("Expected Scroll");
		const view = await t.query(api.scrollViews.get, {
			scrollId: first.scrollId,
			visitorId: EPUB_VISITOR,
		});
		expect(view?.pages).toEqual([{ start: 0, end: 3 }]);
		expect(view?.sceneBreaks).toEqual([2]);
		const page = await t.query(api.scrollViews.page, {
			scrollId: first.scrollId,
			visitorId: EPUB_VISITOR,
			start: 0,
			end: 3,
		});
		expect(page?.map(({ stitchedText }) => stitchedText)).toEqual([
			"I.",
			"Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte, fand er sich verwandelt.",
			"Gregors Blick richtete sich dann zum Fenster.",
		]);
		expect(page?.every((s) => s.plain)).toBe(true);
		expect(
			await t.run((ctx) => ctx.db.get(result.sectionId)),
		).toMatchObject({
			originalId: storageId,
			scrollCount: 3,
		});

		for (const [badBytes, fileName, expectedMessage] of [
			[
				makeEpub({
					title: "Locked",
					files: { "c1.xhtml": xhtml("<p>Geheim.</p>") },
					extraZip: { "META-INF/rights.xml": "<rights/>" },
				}),
				"locked.epub",
				DRM_EPUB_MESSAGE,
			],
			[
				makeEpub({
					title: "Deep",
					files: {
						"deep.xhtml": xhtml(
							`${"<div>".repeat(5_000)}<p>Text.</p>${"</div>".repeat(5_000)}`,
						),
					},
				}),
				"deep.epub",
				INVALID_EPUB_MESSAGE,
			],
		] as const) {
			const rejected = await submitEpub(t, badBytes, fileName);
			expect(rejected.result).toEqual({
				status: "Rejected",
				message: expectedMessage,
			});
			expect(
				await t.run((ctx) =>
					ctx.db.system.get(rejected.storageId as Id<"_storage">),
				),
			).toBeNull();
		}
	});
});
