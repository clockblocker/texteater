import { type ExtractedText, scrollFromHtml } from "dumgen";
import { unzipSync } from "fflate";
import { DOMParser } from "linkedom";

/** EPUB reader (#1182, #1197): fflate + linkedom slicing into scrollFromHtml. */

export const INVALID_EPUB_MESSAGE = "This file isn't a valid EPUB.";
export const DRM_EPUB_MESSAGE = "DRM-protected EPUBs aren't supported.";
export const FIXED_LAYOUT_EPUB_MESSAGE =
	"Fixed-layout EPUBs aren't supported yet.";
export const IMAGE_ONLY_EPUB_MESSAGE = "Image-only EPUBs aren't supported yet.";

export type EpubExtractionResult =
	| {
			readonly kind: "Extracted";
			readonly text: ExtractedText;
			readonly hasNav: boolean;
	  }
	| { readonly kind: "Rejected"; readonly message: string };

type Item = ExtractedText["contents"][number];
type HtmlSlice = Extract<
	Parameters<typeof scrollFromHtml>[0],
	readonly unknown[]
>[number];
type XmlNode = {
	nodeType: number;
	nodeName: string;
	childNodes: ArrayLike<XmlNode>;
	textContent: string | null;
	attributes?: ArrayLike<{ name: string; value: string }>;
	getAttribute?(k: string): string | null;
	setAttribute?(k: string, v: string): void;
};
type Target = { path: string; frag?: string | undefined };
type ManifestItem = { path: string; mime: string };
type TocNode = {
	title: string;
	target?: Target | undefined;
	children: TocNode[];
};
type SpineDoc = {
	doc: XmlNode;
	ids: Map<string, number>;
	drops: Set<string>;
	img: boolean;
	vis: number;
	ord: number;
};
type Point = { i: number; frag?: string | undefined; ord: number };
type Reader = (p?: string) => string | undefined;

const SKIP_BIN =
	/\.(?:jpe?g|png|gif|webp|avif|bmp|tiff?|ttf|otf|woff2?|eot|mp[34]|m4[av]|ogg|wav|webm|pdf|css)$/iu;
const DROP_TYPE =
	/^(?:doc-)?(?:cover|title-?page|half-?title(?:page)?|copyright-page|imprint|colophon|imprimatur|dedication|epigraph|toc|landmarks|loi|lot)$/u;
const TOC_HEAD =
	/^(?:contents|table of contents|inhalt|inhaltsverzeichnis|inhoud|inhoudsopgave|תוכן העניינים|תוכן)$/u;
const SKIP_PROSE =
	/^(?:head|script|style|nav|figure|figcaption|noscript|template)$/u;
const NOTE_REF =
	/^(?:doc-)?(?:noteref|backlink|biblioref|fnref|fnanchor|footnote-?ref)/iu;
const SCHEME = /^[a-z][a-z0-9+.-]*:/iu;
const HEADING = /^h[1-6]$/u;

const reject = (message: string): EpubExtractionResult => ({
	kind: "Rejected",
	message,
});
const oneLine = (s: string) => s.normalize("NFC").replace(/\s+/gu, " ").trim();
const fold = (s: string) =>
	s
		.normalize("NFKC")
		.toLowerCase()
		.replace(/[\p{P}\p{S}\s]+/gu, " ")
		.trim();
const letters = (s: string) => s.match(/\p{L}/gu)?.length ?? 0;
const txt = (n?: XmlNode) => n?.textContent ?? "";
const lc = (s?: string) => (s ?? "").trim().toLowerCase();
const pct = (s: string) => {
	try {
		return decodeURIComponent(s);
	} catch {
		return s;
	}
};
const norm = (raw: string) => {
	const out: string[] = [];
	for (const p of raw.replace(/\\/gu, "/").split("/")) {
		if (!p || p === ".") continue;
		if (p === "..") out.pop();
		else out.push(p);
	}
	return out.join("/");
};

function resolveHref(base: string, raw: string): Target | undefined {
	const s = raw.trim();
	if (!s || SCHEME.test(s)) return undefined;
	const h = s.indexOf("#");
	const d = pct((h === -1 ? s : s.slice(0, h)).split("?")[0] ?? "");
	const dir = base.slice(0, base.lastIndexOf("/") + 1);
	const path = norm(!d ? base : d.startsWith("/") ? d : `${dir}${d}`);
	const frag = h === -1 ? "" : pct(s.slice(h + 1));
	return { path, frag: frag || undefined };
}

const asRoot = (d: XmlNode) => d as unknown as HtmlSlice["root"];

const tag = (n: XmlNode) => {
	const s = n.nodeName.toLowerCase();
	return s.slice(s.indexOf(":") + 1);
};
const a = (n: XmlNode | undefined, k: string) =>
	(n?.getAttribute?.(k) ?? "").trim();
const lo = (n: XmlNode | undefined, k: string) => a(n, k).toLowerCase();
const hasHidden = (n: XmlNode) => n.getAttribute?.("hidden") != null;
const ch = (n: XmlNode) => Array.from(n.childNodes);
const kids = (n: XmlNode) => ch(n).filter((c) => c.nodeType === 1);
const byTag = (ns: XmlNode[], t: string) => ns.find((e) => tag(e) === t);
const xml = (src: string, html = false) => {
	try {
		return new DOMParser().parseFromString(
			src,
			html ? "text/html" : "text/xml",
		) as unknown as XmlNode;
	} catch {
		return undefined;
	}
};
const toks = (v?: string) => lc(v).split(/\s+/u).filter(Boolean);

function all(root: XmlNode | undefined, name: string) {
	const out: XmlNode[] = [];
	const walk = (n: XmlNode) => {
		for (const c of kids(n)) {
			if (tag(c) === name) out.push(c);
			walk(c);
		}
	};
	if (root) walk(root);
	return out;
}
const first = (r: XmlNode | undefined, name: string) => all(r, name)[0];

function semToks(n: XmlNode) {
	const out: string[] = [];
	for (const x of n.attributes ? Array.from(n.attributes) : []) {
		const k = x.name.toLowerCase();
		if (k === "role" || k.endsWith(":type")) out.push(...toks(x.value));
	}
	return out;
}
const dropSem = (n: XmlNode) => semToks(n).some((t) => DROP_TYPE.test(t));

function parseManifest(pkg: XmlNode, base: string) {
	const byId = new Map<string, ManifestItem>();
	const mimes = new Map<string, string>();
	let nav: string | undefined;
	let ncx2: string | undefined;
	for (const e of all(pkg, "item")) {
		const id = a(e, "id");
		const r = id ? resolveHref(base, a(e, "href")) : undefined;
		if (!id || !r) continue;
		const mime = lo(e, "media-type");
		byId.set(id, { path: r.path, mime });
		if (!mimes.has(r.path)) mimes.set(r.path, mime);
		if (!nav && toks(a(e, "properties")).includes("nav")) nav = r.path;
		if (!ncx2 && mime === "application/x-dtbncx+xml") ncx2 = r.path;
	}
	return { byId, mimes, nav, ncx2 };
}

function parseOpf(src: string, base: string, fileName?: string) {
	const pkg = first(xml(src), "package");
	const spineEl = first(pkg, "spine");
	if (!pkg || !spineEl) return undefined;
	const title =
		all(pkg, "title")
			.map((e) => oneLine(txt(e)))
			.find(Boolean) ||
		oneLine(
			(fileName ?? "")
				.replace(/^.*[/\\]|\.epub$/giu, "")
				.replace(/_+/gu, " "),
		) ||
		"Book";
	const { byId, mimes, nav, ncx2 } = parseManifest(pkg, base);
	const ncx = byId.get(a(spineEl, "toc"))?.path ?? ncx2;
	const spine: ManifestItem[] = [];
	let allPre = true;
	for (const r of kids(spineEl)) {
		if (tag(r) !== "itemref" || lo(r, "linear") === "no") continue;
		const it = byId.get(a(r, "idref"));
		if (!it) continue;
		spine.push(it);
		if (
			!toks(a(r, "properties")).includes("rendition:layout-pre-paginated")
		)
			allPre = false;
	}
	const fixed =
		(spine.length > 0 && allPre) ||
		all(pkg, "meta").some(
			(m) =>
				(lo(m, "property") === "rendition:layout" &&
					lc(txt(m)) === "pre-paginated") ||
				(lo(m, "name") === "fixed-layout" &&
					lo(m, "content") === "true"),
		);
	const drops = new Set<string>();
	for (const r of all(pkg, "reference")) {
		if (!DROP_TYPE.test(lo(r, "type"))) continue;
		const res = resolveHref(base, a(r, "href"));
		if (res && !res.frag) drops.add(res.path);
	}
	return { title, fixed, mimes, spine, nav, ncx, drops };
}
type Opf = NonNullable<ReturnType<typeof parseOpf>>;

function parseNav(ol: XmlNode, base: string): TocNode[] {
	const out: TocNode[] = [];
	for (const li of kids(ol)) {
		if (tag(li) !== "li") continue;
		const ks = kids(li);
		const lnk = byTag(ks, "a");
		const ol2 = byTag(ks, "ol");
		const target = resolveHref(base, a(lnk, "href"));
		const children = ol2 ? parseNav(ol2, base) : [];
		if (!target && !children.length) continue;
		const lbl = lnk ?? byTag(ks, "span");
		out.push({
			title: oneLine(txt(lbl) || a(lbl, "title")) || "Section",
			target,
			children,
		});
	}
	return out;
}

function parseNcx(parent: XmlNode, base: string): TocNode[] {
	const out: TocNode[] = [];
	for (const e of kids(parent)) {
		if (tag(e) !== "navpoint") continue;
		const ks = kids(e);
		const target = resolveHref(base, a(byTag(ks, "content"), "src"));
		const children = parseNcx(e, base);
		if (!target && !children.length) continue;
		out.push({
			title:
				oneLine(txt(first(byTag(ks, "navlabel"), "text"))) || "Section",
			target,
			children,
		});
	}
	return out;
}

function isTocLink(n: XmlNode) {
	const h = tag(n) === "a" ? a(n, "href") : "";
	if (!h || SCHEME.test(h)) return false;
	const meta = [...semToks(n), ...toks(`${a(n, "class")} ${a(n, "id")}`)];
	return !meta.some((x) => NOTE_REF.test(x));
}

function isPrintedToc(el: XmlNode, whole: boolean) {
	let links = 0;
	let inL = 0;
	let outL = 0;
	let heads = 0;
	let body = false;
	const walk = (n: XmlNode, inA: boolean) => {
		if (n.nodeType === 3) {
			const c = letters(txt(n));
			if (inA) inL += c;
			else outL += c;
			return;
		}
		if (n.nodeType !== 1 || hasHidden(n)) return;
		const t = tag(n);
		if (SKIP_PROSE.test(t)) return;
		if (!inA && HEADING.test(t) && ++heads === 1 && !body) return;
		const nextA = inA || isTocLink(n);
		if (!inA && nextA) links += 1;
		body ||=
			(!inA && nextA) ||
			(!HEADING.test(t) && t !== "div" && t !== "section");
		for (const c of ch(n)) walk(c, nextA);
	};
	for (const c of ch(el)) walk(c, false);
	return (whole || heads <= 1) && links >= 2 && inL > 0 && outL === 0;
}

function shouldDrop(n: XmlNode, t: string, id: string, s: SpineDoc) {
	return Boolean(
		(id && (/^pg-(?:header|footer)$/iu.test(id) || s.drops.has(id))) ||
			dropSem(n) ||
			(/^(?:table|ul|ol|div|section)$/u.test(t) &&
				isPrintedToc(n, false)),
	);
}

function scanSpine(parent: XmlNode, s: SpineDoc, hid: boolean, drop: boolean) {
	let prev: XmlNode | undefined;
	for (const n of ch(parent)) {
		if (n.nodeType === 3) {
			if (!hid) s.vis += letters(txt(n));
			continue;
		}
		if (n.nodeType !== 1) continue;
		scanEl(n, prev, s, hid, drop);
		prev = n;
	}
}

function scanEl(
	n: XmlNode,
	prev: XmlNode | undefined,
	s: SpineDoc,
	hid: boolean,
	drop: boolean,
) {
	const t = tag(n);
	if (/^(?:img|svg|image)$/u.test(t)) s.img = true;
	const id = a(n, "id") || (t === "a" ? a(n, "name") : "");
	if (id && !s.ids.has(id)) s.ids.set(id, s.ord);
	s.ord += 1;
	const now = !drop && shouldDrop(n, t, id, s);
	const nextDrop = drop || now;
	if (now) {
		n.setAttribute?.("hidden", "");
		if (prev && HEADING.test(tag(prev)) && TOC_HEAD.test(fold(txt(prev)))) {
			prev.setAttribute?.("hidden", "");
			const pid = a(prev, "id");
			if (pid) s.drops.add(pid);
		}
	}
	if (nextDrop && id) s.drops.add(id);
	scanSpine(
		n,
		s,
		hid || nextDrop || hasHidden(n) || SKIP_PROSE.test(t),
		nextDrop,
	);
}

function prepSpine(src: string | undefined, mime: string, extra?: Set<string>) {
	const doc = src
		? xml(src, mime === "text/html" && !src.trimStart().startsWith("<?xml"))
		: undefined;
	if (!doc) return null;
	const html = byTag(kids(doc), "html") ?? doc;
	const body = first(html, "body") ?? html;
	if (dropSem(html) || dropSem(body)) return null;
	const s: SpineDoc = {
		doc,
		ids: new Map(),
		drops: new Set(extra),
		img: false,
		vis: 0,
		ord: 0,
	};
	scanSpine(body, s, false, false);
	return isPrintedToc(body, true) ? null : s;
}

const cmp = (x: Point, y: Point) => x.i - y.i || x.ord - y.ord;
const minPt = (x?: Point, y?: Point) =>
	!x ? y : !y ? x : cmp(x, y) < 0 ? x : y;

function wordCount(items: readonly Item[]): number {
	let n = 0;
	for (const it of items) {
		if (it.kind === "Section") n += wordCount(it.contents);
		else
			for (const b of it.blocks)
				if (b.kind === "Paragraph")
					for (const r of b.inlines)
						if (r.kind === "Run")
							n += r.text.match(/\S*\p{L}\S*/gu)?.length ?? 0;
	}
	return n;
}

type TocCtx = {
	docs: (SpineDoc | null)[];
	idx: Map<string, number>;
	uniq: Point[];
	used: Set<string>;
};

function resolvePt(ctx: TocCtx, t?: Target) {
	const i = t ? ctx.idx.get(t.path) : undefined;
	if (!t || i === undefined) return undefined;
	const d = ctx.docs[i];
	if (!d || !t.frag) return { pt: { i, ord: -1 }, drop: !d };
	const ord = d.ids.get(t.frag);
	return ord !== undefined
		? { pt: { i, frag: t.frag, ord }, drop: d.drops.has(t.frag) }
		: undefined;
}

function sliceSpan(ctx: TocCtx, start: Point, title?: string) {
	const end = ctx.uniq.find((c) => cmp(c, start) > 0);
	const out: HtmlSlice[] = [];
	const last = end ? end.i : ctx.docs.length - 1;
	for (let i = start.i; i <= last; i += 1) {
		const doc = ctx.docs[i];
		const s0 = i === start.i;
		const e0 = i === end?.i;
		if (!doc || (e0 && !end?.frag) || (s0 && e0 && start.ord >= end.ord))
			continue;
		out.push({
			root: asRoot(doc.doc),
			...(s0 && start.frag ? { from: start.frag } : {}),
			...(e0 && end?.frag ? { to: end.frag } : {}),
		});
	}
	const sc = out.length
		? scrollFromHtml(out, title ? { title } : {})
		: undefined;
	return sc?.blocks.length ? sc : undefined;
}

function buildSection(ctx: TocCtx, n: TocNode) {
	const r = resolvePt(ctx, n.target);
	const sub = walkToc(ctx, n.children);
	const intro =
		r && !r.drop && (!sub.first || cmp(r.pt, sub.first) < 0)
			? sliceSpan(ctx, r.pt)
			: undefined;
	const contents = intro ? [intro, ...sub.items] : sub.items;
	return {
		first: minPt(r?.pt, sub.first),
		item: contents.length
			? ({ kind: "Section", title: n.title, contents } as Item)
			: undefined,
	};
}

function walkToc(
	ctx: TocCtx,
	ns: TocNode[],
): { items: Item[]; first?: Point | undefined } {
	const items: Item[] = [];
	let firstPt: Point | undefined;
	for (const n of ns) {
		if (n.children.length) {
			const res = buildSection(ctx, n);
			firstPt = minPt(firstPt, res.first);
			if (res.item) items.push(res.item);
			continue;
		}
		const r = resolvePt(ctx, n.target);
		firstPt = minPt(firstPt, r?.pt);
		const k = r ? `${r.pt.i}:${r.pt.ord}` : "";
		if (!r || r.drop || ctx.used.has(k)) continue;
		ctx.used.add(k);
		const sc = sliceSpan(ctx, r.pt, n.title);
		if (sc) items.push(sc);
	}
	return { items, first: firstPt };
}

function buildToc(
	toc: TocNode[],
	docs: (SpineDoc | null)[],
	idx: Map<string, number>,
) {
	const ctx: TocCtx = { docs, idx, uniq: [], used: new Set() };
	const pts: Point[] = [];
	const collect = (ns: TocNode[]) => {
		for (const n of ns) {
			const r = resolvePt(ctx, n.target);
			if (r) pts.push(r.pt);
			collect(n.children);
		}
	};
	collect(toc);
	ctx.uniq = pts
		.sort(cmp)
		.filter((p, i) => !i || cmp(pts[i - 1] as Point, p) !== 0);
	return walkToc(ctx, toc).items;
}

function unzipArchive(bytes: Uint8Array): Reader | EpubExtractionResult {
	let err = "";
	let inflated = 0;
	let raw: Record<string, Uint8Array>;
	try {
		raw = unzipSync(bytes, {
			filter(info) {
				const p = norm(info.name);
				if (!p) return false;
				if (
					/^meta-inf\/(?:rights\.xml|license\.lcpl|sinf\.xml)$/iu.test(
						p,
					)
				)
					err = DRM_EPUB_MESSAGE;
				if (SKIP_BIN.test(p)) return false;
				inflated += info.originalSize;
				if (inflated <= 64 * 1024 * 1024) return true;
				err ||= "This EPUB is too large to read.";
				return false;
			},
		});
	} catch {
		return reject(INVALID_EPUB_MESSAGE);
	}
	if (err) return reject(err);
	const files = new Map<string, Uint8Array>();
	for (const [k, v] of Object.entries(raw)) {
		const p = norm(k);
		files.set(p, v);
		files.set(p.toLowerCase(), files.get(p.toLowerCase()) ?? v);
	}
	return (p?: string) => {
		const b = p && (files.get(p) ?? files.get(p.toLowerCase()));
		return b
			? new TextDecoder(
					b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : "utf-8",
				).decode(b)
			: undefined;
	};
}

function readEnc(encXml: string | undefined, opfPath: string) {
	if (!encXml) return [] as string[];
	const encDoc = xml(encXml);
	if (!encDoc) return reject(DRM_EPUB_MESSAGE);
	const paths: string[] = [];
	const algoOk =
		/^http:\/\/(?:www\.idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC)$/u;
	for (const e of all(encDoc, "encrypteddata")) {
		const m = first(e, "encryptionmethod") ?? e;
		const r = first(e, "cipherreference") ?? e;
		const algo = a(m, "Algorithm") || a(m, "algorithm");
		const p = norm(pct(a(r, "URI") || a(r, "uri")));
		if (!p || !algoOk.test(algo) || p === opfPath)
			return reject(DRM_EPUB_MESSAGE);
		paths.push(p);
	}
	return paths;
}

function readToc(read: Reader, opf: Opf) {
	const dropP = new Set<string>(opf.drops);
	const dropF = new Map<string, Set<string>>();
	let toc: TocNode[] = [];
	const navXml = read(opf.nav);
	if (navXml && opf.nav) {
		const navs = all(xml(navXml), "nav");
		const lm = navs.find((n) => semToks(n).includes("landmarks"));
		for (const lnk of all(lm, "a")) {
			if (!dropSem(lnk)) continue;
			const r = resolveHref(opf.nav, a(lnk, "href"));
			if (!r) continue;
			if (!r.frag) dropP.add(r.path);
			else
				dropF.set(r.path, (dropF.get(r.path) ?? new Set()).add(r.frag));
		}
		const isToc = (n: XmlNode) =>
			semToks(n).some((t) => /^(?:doc-)?toc$/u.test(t));
		const ol = first(
			navs.find(isToc) ?? navs.find((n) => first(n, "ol")),
			"ol",
		);
		if (ol) toc = parseNav(ol, opf.nav);
	}
	if (!toc.length && opf.ncx) {
		const map = first(xml(read(opf.ncx) ?? ""), "navmap");
		if (map) toc = parseNcx(map, opf.ncx);
	}
	return { toc, dropP, dropF };
}

function readSpine(
	read: Reader,
	spine: ManifestItem[],
	dropP: Set<string>,
	dropF: Map<string, Set<string>>,
) {
	const idx = new Map<string, number>();
	const docs: (SpineDoc | null)[] = [];
	let img = 0;
	let prose = 0;
	for (const [i, it] of spine.entries()) {
		if (!idx.has(it.path)) idx.set(it.path, i);
		const drop = dropP.has(it.path);
		if (drop || it.mime.startsWith("image/")) {
			if (!drop) img += 1;
			docs.push(null);
			continue;
		}
		const d = prepSpine(read(it.path), it.mime, dropF.get(it.path));
		if (!d) dropP.add(it.path);
		else if (d.vis > 0) prose += 1;
		else if (d.img) img += 1;
		docs.push(d);
	}
	return { idx, docs, img, prose };
}

function spineFallback(docs: (SpineDoc | null)[]) {
	const out: Item[] = [];
	for (const d of docs) {
		const sc = d ? scrollFromHtml(asRoot(d.doc)) : undefined;
		if (!sc?.blocks.length) continue;
		const [h, ...rest] = sc.blocks;
		out.push(
			h?.kind === "Heading" && rest.length
				? { kind: "Scroll", heading: { runs: h.runs }, blocks: rest }
				: sc,
		);
	}
	return out;
}

/** Reads an `.epub` archive into one top Section of nested Sections and Scrolls. */
export function extractEpub(file: {
	readonly name?: string;
	readonly bytes: Uint8Array;
}): EpubExtractionResult {
	const read = unzipArchive(file.bytes);
	if (typeof read !== "function") return read;

	const rs = all(xml(read("META-INF/container.xml") ?? ""), "rootfile");
	const opfMime = "application/oebps-package+xml";
	const opfEl = rs.find((e) => lo(e, "media-type") === opfMime) ?? rs[0];
	const opfPath = norm(pct(a(opfEl, "full-path")));
	if (!opfPath) return reject(INVALID_EPUB_MESSAGE);

	const encPaths = readEnc(read("META-INF/encryption.xml"), opfPath);
	if (!Array.isArray(encPaths)) return encPaths;

	const opf = parseOpf(read(opfPath) ?? "", opfPath, file.name);
	if (!opf) return reject(INVALID_EPUB_MESSAGE);
	if (opf.fixed) return reject(FIXED_LAYOUT_EPUB_MESSAGE);
	const isFont = (p: string) => {
		const m = opf.mimes.get(p);
		return m
			? /font|opentype|truetype/iu.test(m)
			: /\.(?:ttf|otf|woff2?|eot)$/iu.test(p);
	};
	if (encPaths.some((p) => !isFont(p))) return reject(DRM_EPUB_MESSAGE);
	if (!opf.spine.length) return reject(INVALID_EPUB_MESSAGE);

	const { toc, dropP, dropF } = readToc(read, opf);
	const sp = readSpine(read, opf.spine, dropP, dropF);

	let top = toc.length ? buildToc(toc, sp.docs, sp.idx) : [];
	const hasNav = top.length > 0;
	if (!hasNav) top = spineFallback(sp.docs);
	const t0 = top[0];
	if (
		top.length === 1 &&
		t0?.kind === "Section" &&
		fold(t0.title) === fold(opf.title)
	)
		top = [...t0.contents];

	const words = wordCount(top);
	if (!words || (sp.img > 0 && sp.img > sp.prose && words < 20))
		return reject(IMAGE_ONLY_EPUB_MESSAGE);

	return {
		kind: "Extracted",
		hasNav,
		text: {
			contents: [{ kind: "Section", title: opf.title, contents: top }],
		},
	};
}
