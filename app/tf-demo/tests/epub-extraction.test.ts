import { describe, expect, test } from "bun:test";
import { zipSync } from "fflate";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import {
	DRM_EPUB_MESSAGE,
	extractEpub,
	FIXED_LAYOUT_EPUB_MESSAGE,
	IMAGE_ONLY_EPUB_MESSAGE,
	INVALID_EPUB_MESSAGE,
} from "../server/epubExtraction";
import { extractorFor } from "../server/extraction";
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
import { createTestConvex, type TestConvexDb } from "./support/convex";

const VISITOR = "visitor-1";
const enc = new TextEncoder();
const toBytes = (s: string) => enc.encode(s);

const CONTAINER_XML =
	'<?xml version="1.0" encoding="utf-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>';

const xhtml = (body: string, attrs = "") =>
	`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"${attrs ? ` ${attrs}` : ""}><head><title>Doc</title></head><body>${body}</body></html>`;

const navDoc = (ol: string) =>
	xhtml(`<nav epub:type="toc"><ol>${ol}</ol></nav>`);
const navLinks = (items: readonly (readonly [string, string])[]) =>
	navDoc(items.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join(""));
const sec = (type: string, body: string) =>
	`<section epub:type="${type}">${body}</section>`;

const encXml = (items: readonly (readonly [string, string])[]) =>
	`<?xml version="1.0"?><encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">${items
		.map(
			([a, u]) =>
				`<enc:EncryptedData><enc:EncryptionMethod Algorithm="${a}"/><enc:CipherData><enc:CipherReference URI="${u}"/></enc:CipherData></enc:EncryptedData>`,
		)
		.join("")}</encryption>`;

type EpubSpec = {
	title?: string;
	meta?: string;
	files: Record<string, string | Uint8Array>;
	spine?: string[];
	navHtml?: string;
	ncxXml?: string;
	extraZip?: Record<string, string | Uint8Array>;
};

function makeEpub(spec: EpubSpec): Uint8Array<ArrayBuffer> {
	const entries: Record<string, Uint8Array> = {
		mimetype: toBytes("application/epub+zip"),
		"META-INF/container.xml": toBytes(CONTAINER_XML),
	};
	const manifest: string[] = [];
	const ids = new Map<string, string>();
	let n = 0;
	for (const [href, content] of Object.entries(spec.files)) {
		const id = `i${n++}`;
		ids.set(href, id);
		entries[`OEBPS/${decodeURIComponent(href)}`] =
			typeof content === "string" ? toBytes(content) : content;
		const mime = href.endsWith(".jpg")
			? "image/jpeg"
			: href.endsWith(".ttf")
				? "font/ttf"
				: href.endsWith(".otf")
					? "application/vnd.ms-opentype"
					: "application/xhtml+xml";
		manifest.push(`<item id="${id}" href="${href}" media-type="${mime}"/>`);
	}
	if (spec.navHtml) {
		entries["OEBPS/nav.xhtml"] = toBytes(spec.navHtml);
		manifest.push(
			'<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
		);
	}
	if (spec.ncxXml) {
		entries["OEBPS/toc.ncx"] = toBytes(spec.ncxXml);
		manifest.push(
			'<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
		);
	}
	const spineItems =
		spec.spine ??
		Object.keys(spec.files).filter((k) => k.endsWith(".xhtml"));
	const spine = spineItems
		.map((h) => `<itemref idref="${ids.get(h) ?? h}"/>`)
		.join("");
	entries["OEBPS/content.opf"] = toBytes(
		`<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">${spec.title ? `<dc:title>${spec.title}</dc:title>` : ""}${spec.meta ?? ""}</metadata><manifest>${manifest.join("")}</manifest><spine${spec.ncxXml ? ' toc="ncx"' : ""}>${spine}</spine></package>`,
	);
	for (const [p, d] of Object.entries(spec.extraZip ?? {}))
		entries[p] = typeof d === "string" ? toBytes(d) : d;
	return new Uint8Array(zipSync(entries));
}

type Extracted = Extract<ReturnType<typeof extractEpub>, { kind: "Extracted" }>;
type Item = Extracted["text"]["contents"][number];
type Sec = Extract<Item, { kind: "Section" }>;
type Scr = Extract<Item, { kind: "Scroll" }>;

function readRoot(bytes: Uint8Array, name?: string) {
	const res = extractEpub(name ? { name, bytes } : { bytes });
	if (res.kind !== "Extracted") throw new Error(res.message);
	const [root] = res.text.contents;
	if (root?.kind !== "Section") throw new Error("Expected root Section");
	return { root, hasNav: res.hasNav };
}

const asScroll = (item?: Item): Scr => {
	if (item?.kind !== "Scroll") throw new Error("Expected Scroll");
	return item;
};
const asSection = (item?: Item): Sec => {
	if (item?.kind !== "Section") throw new Error("Expected Section");
	return item;
};
const rejectedOf = (spec: EpubSpec) => extractEpub({ bytes: makeEpub(spec) });
const limitOf = (name: string, mimeType: string, size: number) =>
	fileSizeLimitViolation({ name, mimeType, size });
const headingText = (s: Scr) => s.heading?.runs.map((r) => r.text).join("");
const bodyText = (s: Scr) =>
	s.blocks
		.filter((b) => b.kind === "Paragraph")
		.map((b) =>
			b.inlines.map((i) => (i.kind === "Run" ? i.text : "\n")).join(""),
		)
		.join("\n\n");

const verwandlungEpub = () =>
	makeEpub({
		title: "Die Verwandlung",
		files: {
			"Text/die%20verwandlung.xhtml": xhtml(
				'<section id="pg-header"><p>Project Gutenberg Header.</p></section>' +
					"<h1>DIE VERWANDLUNG</h1><p>VON<br/>FRANZ KAFKA</p>" +
					'<div class="chapter"><h2><a id="chap01"/>I.</h2>' +
					'<p>Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte, fand er sich verwandelt.<a epub:type="noteref" href="#fn1">1</a></p>' +
					'<hr class="tb"/><p>Gregors Blick richtete sich dann zum Fenster.</p></div>' +
					'<aside epub:type="footnote" id="fn1"><p>Eine Fußnote.</p></aside>' +
					'<div class="chapter"><h2><a id="chap02"/>II.</h2><p>Erst in der Abenddämmerung erwachte Gregor aus seinem schweren Schlaf.</p></div>' +
					'<div class="chapter"><h2><a id="chap03"/>III.</h2><p>Die schwere Verwundung Gregors schien selbst den Vater daran erinnert zu haben.</p></div>' +
					'<section id="pg-footer"><p>End of Project Gutenberg.</p></section>',
			),
		},
		navHtml: navLinks([
			["Text/die%20verwandlung.xhtml#chap01", "I."],
			["Text/die%20verwandlung.xhtml#chap02", "II."],
			["Text/die%20verwandlung.xhtml#chap03", "III."],
		]),
	});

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
		const { root } = readRoot(
			makeEpub({
				title: "Der Prozess",
				files: {
					"p1.xhtml": xhtml(
						'<h1>Erster Teil</h1><p>Einleitung zum ersten Teil.</p><h2 id="k1">Kapitel 1</h2><p>Jemand musste Josef K. verleumdet haben.</p>',
					),
					"k2a.xhtml": xhtml(
						"<h2>Kapitel 2</h2><p>Erster Absatz von Kapitel zwei.</p>",
					),
					"k2b.xhtml": xhtml(
						'<p>Fortsetzung im nächsten Spine-Dokument.</p><h2 id="k3">Kapitel 3</h2><p>Dritter Abschnitt beginnt hier.</p>',
					),
				},
				navHtml: navDoc(
					'<li><a href="p1.xhtml">Der Prozess</a><ol>' +
						'<li><a href="p1.xhtml">Erster Teil</a><ol>' +
						'<li><a href="p1.xhtml#k1">Kapitel 1</a></li>' +
						'<li><a href="k2a.xhtml">Kapitel 2</a></li></ol></li>' +
						'<li><a href="k2b.xhtml#k3">Zweiter Teil</a><ol>' +
						'<li><a href="k2b.xhtml#k3">Kapitel 3</a></li></ol></li></ol></li>',
				),
			}),
		);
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
		expect(bodyText(intro as Scr)).toContain("Einleitung zum ersten Teil.");
		expect(headingText(k1 as Scr)).toBe("Kapitel 1");
		expect(bodyText(k1 as Scr)).toContain("Josef K.");
		expect(headingText(k2 as Scr)).toBe("Kapitel 2");
		expect(bodyText(k2 as Scr)).toContain("Fortsetzung im nächsten");
		expect(bodyText(k2 as Scr)).not.toContain("Dritter Abschnitt");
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
				ncxXml:
					'<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><navMap>' +
					'<navPoint id="p1" playOrder="1"><navLabel><text>Anfang</text></navLabel><content src="c1.xhtml"/></navPoint>' +
					'<navPoint id="p2" playOrder="2"><navLabel><text>Ende</text></navLabel><content src="c2.xhtml"/></navPoint>' +
					"</navMap></ncx>",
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

	test("drops front matter, publisher pages, printed contents, and Gutenberg boilerplate", () => {
		const { root } = readRoot(
			makeEpub({
				title: "Effi Briest",
				files: {
					"cover.xhtml": xhtml(sec("cover", '<img src="c.jpg"/>')),
					"title.xhtml": xhtml(
						sec("titlepage", "<h1>Effi</h1><p>Verlag</p>"),
					),
					"front.xhtml": xhtml(
						sec("halftitlepage", "<p>Halftitle</p>") +
							sec("copyright-page", "<p>Copyright 1895</p>") +
							sec("colophon", "<p>Colophon</p>") +
							sec("imprimatur", "<p>Imprimatur</p>") +
							sec("dedication", "<p>Für meine Freunde</p>") +
							sec("epigraph", "<p>Ein Motto</p>") +
							sec("loi", "<p>Abbildungen</p>") +
							sec("lot", "<p>Tabellen</p>"),
					),
					"toc-page.xhtml": xhtml(
						'<h2>Contents</h2><ul><li><a href="ch1.xhtml">Kapitel 1</a></li><li><a href="ch2.xhtml">Kapitel 2</a></li></ul>',
					),
					"ch1.xhtml": xhtml(
						'<div id="pg-header"><p>Gutenberg Header</p></div><h2>Kapitel 1</h2><p>In Front des Herrenhauses von Briest.</p><div id="pg-footer"><p>Gutenberg Footer</p></div>',
					),
					"ch2.xhtml": xhtml(
						"<h2>Kapitel 2</h2><p>Am nächsten Morgen.</p>",
					),
				},
				navHtml: navLinks([
					["cover.xhtml", "Cover"],
					["title.xhtml", "Title"],
					["front.xhtml", "Front"],
					["toc-page.xhtml", "Contents"],
					["ch1.xhtml", "Kapitel 1"],
					["ch2.xhtml", "Kapitel 2"],
				]),
			}),
		);
		expect(root.contents.map((c) => headingText(asScroll(c)))).toEqual([
			"Kapitel 1",
			"Kapitel 2",
		]);
		const allText = root.contents
			.map((c) => bodyText(asScroll(c)))
			.join(" ");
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
		])
			expect(allText).not.toContain(dropped);
	});

	test("refuses DRM EPUBs while allowing IDPF and Adobe font obfuscation", () => {
		const base: EpubSpec = {
			title: "Schriftbuch",
			files: {
				"ch1.xhtml": xhtml(
					"<h1>Kapitel 1</h1><p>Ein lesbarer Satz.</p>",
				),
				"fonts/serif.otf": new Uint8Array([0, 1, 2, 3]),
				"fonts/sans.ttf": new Uint8Array([4, 5, 6, 7]),
			},
			navHtml: navLinks([["ch1.xhtml", "Kapitel 1"]]),
		};
		for (const drm of [
			"META-INF/rights.xml",
			"META-INF/license.lcpl",
			"META-INF/sinf.xml",
		])
			expect(
				rejectedOf({ ...base, extraZip: { [drm]: "<d/>" } }),
			).toEqual({
				kind: "Rejected",
				message: DRM_EPUB_MESSAGE,
			});

		for (const algo of [
			"http://www.w3.org/2001/04/xmlenc#aes128-cbc",
			"http://www.idpf.org/2008/embedding",
		])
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
					]),
				},
			}).kind,
		).toBe("Extracted");
	});

	test("refuses fixed-layout, image-only, and corrupt/invalid EPUBs", () => {
		expect(
			rejectedOf({
				title: "Comic",
				meta: '<meta property="rendition:layout">pre-paginated</meta>',
				files: { "p1.xhtml": xhtml("<p>Text auf fester Seite.</p>") },
			}),
		).toEqual({ kind: "Rejected", message: FIXED_LAYOUT_EPUB_MESSAGE });

		expect(
			rejectedOf({
				title: "Bilderbuch",
				files: {
					"p1.xhtml": xhtml(
						'<figure><img src="page1.jpg" alt="S1"/></figure>',
					),
					"p2.xhtml": xhtml('<svg><image href="page2.jpg"/></svg>'),
					"page1.jpg": new Uint8Array([0xff, 0xd8]),
				},
			}),
		).toEqual({ kind: "Rejected", message: IMAGE_ONLY_EPUB_MESSAGE });

		expect(extractEpub({ bytes: toBytes("not a zip") })).toEqual({
			kind: "Rejected",
			message: INVALID_EPUB_MESSAGE,
		});
		expect(
			extractEpub({
				bytes: new Uint8Array(zipSync({ "a.txt": toBytes("hi") })),
			}),
		).toEqual({ kind: "Rejected", message: INVALID_EPUB_MESSAGE });
	});

	test("routes oversized EPUB chapters through planner cutting and enforces 50 MB / 16 MB limits", () => {
		const paragraphs = Array.from(
			{ length: MAX_SENTENCES_PER_SCROLL + 100 },
			(_, i) => `<p>Satz ${(i + 1).toString()} im Kapitel.</p>`,
		).join("");
		const planned = planTextFile({
			name: "langes.epub",
			mimeType: EPUB_MIME_TYPE,
			bytes: makeEpub({
				title: "Langes Buch",
				files: { "big.xhtml": xhtml(`<h1>Lang</h1>${paragraphs}`) },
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
		}
		expect(
			extractorFor({
				mimeType: EPUB_MIME_TYPE,
				name: "book.epub",
				body: new Uint8Array(),
			})?.id,
		).toBe("epub");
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

async function submitEpub(
	t: TestConvexDb,
	bytes: Uint8Array<ArrayBuffer>,
	fileName = "verwandlung.epub",
) {
	const storageId = await t.run((ctx) =>
		ctx.storage.store(new Blob([bytes], { type: EPUB_MIME_TYPE })),
	);
	const result = await t.action(api.textFileIntake.submitTextFile, {
		visitorId: VISITOR,
		storageId,
		fileName,
	});
	return { storageId, result };
}

describe("submitTextFile with EPUB", () => {
	test("writes Sections, Scrolls, Sentences, and Folios to Convex and cleans up rejected uploads", async () => {
		const t = createTestConvex();
		const { storageId, result } = await submitEpub(t, verwandlungEpub());
		if (result.status !== "Accepted") throw new Error(result.message);
		expect(result.title).toBe("Die Verwandlung");

		expect(await t.query(api.library.list, { visitorId: VISITOR })).toEqual(
			[
				expect.objectContaining({
					kind: "Section",
					sectionId: result.sectionId,
					title: "Die Verwandlung",
				}),
			],
		);
		const codex = await t.query(api.library.codex, {
			sectionId: result.sectionId,
			visitorId: VISITOR,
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
			visitorId: VISITOR,
		});
		expect(view?.pages).toEqual([{ start: 0, end: 3 }]);
		expect(view?.sceneBreaks).toEqual([2]);
		const page = await t.query(api.scrollViews.page, {
			scrollId: first.scrollId,
			visitorId: VISITOR,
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

		const rejected = await submitEpub(
			t,
			makeEpub({
				title: "Locked",
				files: { "c1.xhtml": xhtml("<p>Geheim.</p>") },
				extraZip: { "META-INF/rights.xml": "<rights/>" },
			}),
			"locked.epub",
		);
		expect(rejected.result).toEqual({
			status: "Rejected",
			message: DRM_EPUB_MESSAGE,
		});
		expect(
			await t.run((ctx) =>
				ctx.db.system.get(rejected.storageId as Id<"_storage">),
			),
		).toBeNull();
	});
});
