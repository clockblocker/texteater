import { zipSync } from "fflate";
import { api } from "../../convex/_generated/api";
import { extractEpub } from "../../server/epubExtraction";
import { EPUB_MIME_TYPE } from "../../shared/text-file-limits";
import type { TestConvexDb } from "./convex";

export const EPUB_VISITOR = "visitor-1";
const encoder = new TextEncoder();
export const toBytes = (text: string) => encoder.encode(text);

const CONTAINER_XML =
	'<?xml version="1.0" encoding="utf-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>';

export const xhtml = (body: string, htmlAttrs = "", bodyAttrs = "") =>
	`<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"${htmlAttrs ? ` ${htmlAttrs}` : ""}><head><title>Doc</title></head><body${bodyAttrs ? ` ${bodyAttrs}` : ""}>${body}</body></html>`;

export const navDoc = (ol: string) =>
	xhtml(`<nav epub:type="toc"><ol>${ol}</ol></nav>`);

export const navLinks = (items: readonly (readonly [string, string])[]) =>
	navDoc(
		items
			.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`)
			.join(""),
	);

export const sec = (type: string, body: string) =>
	`<section epub:type="${type}">${body}</section>`;

export const encXml = (items: readonly (readonly [string, string])[]) =>
	`<?xml version="1.0"?><encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">${items
		.map(
			([algorithm, uri]) =>
				`<enc:EncryptedData><enc:EncryptionMethod Algorithm="${algorithm}"/><enc:CipherData><enc:CipherReference URI="${uri}"/></enc:CipherData></enc:EncryptedData>`,
		)
		.join("")}</encryption>`;

export const ncxDoc = (items: readonly (readonly [string, string])[]) =>
	`<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><navMap>${items
		.map(
			([src, label], index) =>
				`<navPoint id="p${(index + 1).toString()}" playOrder="${(index + 1).toString()}"><navLabel><text>${label}</text></navLabel><content src="${src}"/></navPoint>`,
		)
		.join("")}</navMap></ncx>`;

export function spoofStoredZipSizes(
	zipBytes: Uint8Array<ArrayBuffer>,
	spoofedCompressed: number,
	spoofedOriginal: number,
): Uint8Array<ArrayBuffer> {
	const copy = new Uint8Array(zipBytes);
	const view = new DataView(copy.buffer);
	for (let offset = 0; offset < copy.length - 30; offset += 1) {
		if (
			copy[offset] === 0x50 &&
			copy[offset + 1] === 0x4b &&
			copy[offset + 2] === 0x01 &&
			copy[offset + 3] === 0x02
		) {
			view.setUint32(offset + 20, spoofedCompressed, true);
			view.setUint32(offset + 24, spoofedOriginal, true);
			break;
		}
	}
	return copy;
}

export type EpubSpec = {
	title?: string;
	meta?: string;
	guide?: string;
	files: Record<string, string | Uint8Array>;
	mimeOverrides?: Record<string, string>;
	itemIds?: Record<string, string>;
	spine?: string[];
	navHtml?: string;
	ncxXml?: string;
	extraZip?: Record<string, string | Uint8Array>;
};

function defaultMimeType(href: string): string {
	if (href.endsWith(".jpg")) return "image/jpeg";
	if (href.endsWith(".ttf")) return "font/ttf";
	if (href.endsWith(".otf")) return "application/vnd.ms-opentype";
	if (href.endsWith(".woff2")) return "font/woff2";
	return "application/xhtml+xml";
}

export function makeEpub(spec: EpubSpec): Uint8Array<ArrayBuffer> {
	const entries: Record<string, Uint8Array> = {
		mimetype: toBytes("application/epub+zip"),
		"META-INF/container.xml": toBytes(CONTAINER_XML),
	};
	const manifest: string[] = [];
	const ids = new Map<string, string>();
	let nextId = 0;
	for (const [href, content] of Object.entries(spec.files)) {
		const id = spec.itemIds?.[href] ?? `i${nextId++}`;
		ids.set(href, id);
		entries[`OEBPS/${decodeURIComponent(href)}`] =
			typeof content === "string" ? toBytes(content) : content;
		const mime = spec.mimeOverrides?.[href] ?? defaultMimeType(href);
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
		Object.keys(spec.files).filter((href) => href.endsWith(".xhtml"));
	const spine = spineItems
		.map((href) => `<itemref idref="${ids.get(href) ?? href}"/>`)
		.join("");
	entries["OEBPS/content.opf"] = toBytes(
		`<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">${spec.title ? `<dc:title>${spec.title}</dc:title>` : ""}${spec.meta ?? ""}</metadata><manifest>${manifest.join("")}</manifest><spine${spec.ncxXml ? ' toc="ncx"' : ""}>${spine}</spine>${spec.guide ? `<guide>${spec.guide}</guide>` : ""}</package>`,
	);
	for (const [path, data] of Object.entries(spec.extraZip ?? {})) {
		entries[path] = typeof data === "string" ? toBytes(data) : data;
	}
	return new Uint8Array(zipSync(entries));
}

type Extracted = Extract<ReturnType<typeof extractEpub>, { kind: "Extracted" }>;
export type EpubItem = Extracted["text"]["contents"][number];
export type EpubSection = Extract<EpubItem, { kind: "Section" }>;
export type EpubScroll = Extract<EpubItem, { kind: "Scroll" }>;

export function readRoot(bytes: Uint8Array, name?: string) {
	const result = extractEpub(name ? { name, bytes } : { bytes });
	if (result.kind !== "Extracted") throw new Error(result.message);
	const [root] = result.text.contents;
	if (root?.kind !== "Section") throw new Error("Expected root Section");
	return { root, hasNav: result.hasNav };
}

export const asScroll = (item?: EpubItem): EpubScroll => {
	if (item?.kind !== "Scroll") throw new Error("Expected Scroll");
	return item;
};

export const asSection = (item?: EpubItem): EpubSection => {
	if (item?.kind !== "Section") throw new Error("Expected Section");
	return item;
};

export const rejectedOf = (spec: EpubSpec) =>
	extractEpub({ bytes: makeEpub(spec) });

export const headingText = (scroll: EpubScroll) =>
	scroll.heading?.runs.map((run) => run.text).join("");

export const bodyText = (scroll: EpubScroll) =>
	scroll.blocks
		.filter((block) => block.kind === "Paragraph")
		.map((block) =>
			block.inlines
				.map((inline) => (inline.kind === "Run" ? inline.text : "\n"))
				.join(""),
		)
		.join("\n\n");

export const verwandlungEpub = () =>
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

export const prozessEpub = () =>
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
	});

export const effiFrontMatterEpub = () =>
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
				'<h2>Contents</h2><ul><li>I. <a href="ch1.xhtml">Erstes Kapitel im Herrenhaus</a></li><li>II. <a href="ch2.xhtml">Zweites Kapitel am Morgen</a></li><li>III. <a href="ch3.xhtml">Drittes Kapitel im Garten</a></li></ul>',
			),
			"ch1.xhtml": xhtml(
				'<div id="pg-header"><p>Gutenberg Header</p></div><h2>Kapitel 1</h2><p>In Front des Herrenhauses von Briest. Siehe <a href="ch1.xhtml">eins</a>, <a href="ch2.xhtml">zwei</a> und <a href="ch3.xhtml">drei</a> im Verlauf der langen Erzählung.</p><div id="pg-footer"><p>Gutenberg Footer</p></div>',
			),
			"ch2.xhtml": xhtml("<h2>Kapitel 2</h2><p>Am nächsten Morgen.</p>"),
			"ch3.xhtml": xhtml(
				"<h2>Kapitel 3</h2><p>Im Garten war es still.</p>",
			),
		},
		navHtml: navLinks([
			["cover.xhtml", "Cover"],
			["title.xhtml", "Title"],
			["front.xhtml", "Front"],
			["toc-page.xhtml", "Contents"],
			["ch1.xhtml", "Kapitel 1"],
			["ch2.xhtml", "Kapitel 2"],
			["ch3.xhtml", "Kapitel 3"],
		]),
	});

export async function submitEpub(
	t: TestConvexDb,
	bytes: Uint8Array<ArrayBuffer>,
	fileName = "verwandlung.epub",
) {
	const storageId = await t.run((ctx) =>
		ctx.storage.store(new Blob([bytes], { type: EPUB_MIME_TYPE })),
	);
	const result = await t.action(api.textFileIntake.submitTextFile, {
		visitorId: EPUB_VISITOR,
		storageId,
		fileName,
	});
	return { storageId, result };
}
