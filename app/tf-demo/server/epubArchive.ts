import { unzipSync } from "fflate";
import { DOMParser } from "linkedom";

/**
 * EPUB OCF archive & XML helpers (#1182, #1197): bounded ZIP unpacking,
 * fail-closed encryption inspection, path normalization, HTML4 named entity
 * decoding, and iterative XML DOM traversal.
 */

export const INVALID_EPUB_MESSAGE = "This file isn't a valid EPUB.";
export const DRM_EPUB_MESSAGE = "DRM-protected EPUBs aren't supported.";
export const TOO_LARGE_EPUB_MESSAGE = "This EPUB is too large to read.";

export const MAX_INFLATED_BYTES = 64 * 1024 * 1024;
export const MAX_ZIP_ENTRIES = 2_000;
const MIN_RATIO_CHECK_BYTES = 1024 * 1024;
const MAX_COMPRESSION_RATIO = 100;

export type XmlNode = {
	nodeType: number;
	nodeName: string;
	childNodes: ArrayLike<XmlNode>;
	textContent: string | null;
	attributes?: ArrayLike<{ name: string; value: string }>;
	getAttribute?(name: string): string | null;
	setAttribute?(name: string, value: string): void;
};

export type ArchiveTarget = {
	readonly path: string;
	readonly fragment?: string | undefined;
};

export type ArchiveReader = (path?: string) => string | undefined;

export type ArchiveRejection = {
	readonly kind: "Rejected";
	readonly message: string;
};

const SKIP_BINARY_PATH =
	/\.(?:jpe?g|png|gif|webp|avif|bmp|tiff?|ttf|otf|woff2?|eot|mp[34]|m4[av]|ogg|wav|webm|pdf|css)$/iu;
const DRM_SENTINEL_PATH =
	/^meta-inf\/(?:rights\.xml|license\.lcpl|sinf\.xml)$/iu;
const FONT_OBFUSCATION_ALGORITHM =
	/^http:\/\/(?:www\.idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC)$/u;
const FONT_MIME_TYPE = /font|opentype|truetype/iu;
const FONT_EXTENSION = /\.(?:ttf|otf|woff2?)$/iu;
export const URI_SCHEME = /^[a-z][a-z0-9+.-]*:/iu;
export const DROP_SEMANTIC_TYPE =
	/^(?:doc-)?(?:cover|title-?page|half-?title(?:page)?|copyright-page|imprint|colophon|imprimatur|dedication|epigraph|toc|landmarks|loi|lot)$/u;

/**
 * Non-XML HTML4 named entities (ISO-8859-1 + German/Dutch/French/typographic)
 * that linkedom's `text/xml` parser leaves literal. Built-in XML entities
 * (`amp`, `lt`, `gt`, `quot`, `apos`) are deliberately excluded.
 */
const HTML_NAMED_ENTITIES: Readonly<Record<string, string>> = {
	nbsp: "\u00A0",
	iexcl: "\u00A1",
	cent: "\u00A2",
	pound: "\u00A3",
	curren: "\u00A4",
	yen: "\u00A5",
	brvbar: "\u00A6",
	sect: "\u00A7",
	uml: "\u00A8",
	copy: "\u00A9",
	ordf: "\u00AA",
	laquo: "\u00AB",
	not: "\u00AC",
	shy: "\u00AD",
	reg: "\u00AE",
	macr: "\u00AF",
	deg: "\u00B0",
	plusmn: "\u00B1",
	sup2: "\u00B2",
	sup3: "\u00B3",
	acute: "\u00B4",
	micro: "\u00B5",
	para: "\u00B6",
	middot: "\u00B7",
	cedil: "\u00B8",
	sup1: "\u00B9",
	ordm: "\u00BA",
	raquo: "\u00BB",
	frac14: "\u00BC",
	frac12: "\u00BD",
	frac34: "\u00BE",
	iquest: "\u00BF",
	Agrave: "\u00C0",
	Aacute: "\u00C1",
	Acirc: "\u00C2",
	Atilde: "\u00C3",
	Auml: "\u00C4",
	Aring: "\u00C5",
	AElig: "\u00C6",
	Ccedil: "\u00C7",
	Egrave: "\u00C8",
	Eacute: "\u00C9",
	Ecirc: "\u00CA",
	Euml: "\u00CB",
	Igrave: "\u00CC",
	Iacute: "\u00CD",
	Icirc: "\u00CE",
	Iuml: "\u00CF",
	ETH: "\u00D0",
	Ntilde: "\u00D1",
	Ograve: "\u00D2",
	Oacute: "\u00D3",
	Ocirc: "\u00D4",
	Otilde: "\u00D5",
	Ouml: "\u00D6",
	times: "\u00D7",
	Oslash: "\u00D8",
	Ugrave: "\u00D9",
	Uacute: "\u00DA",
	Ucirc: "\u00DB",
	Uuml: "\u00DC",
	Yacute: "\u00DD",
	THORN: "\u00DE",
	szlig: "\u00DF",
	agrave: "\u00E0",
	aacute: "\u00E1",
	acirc: "\u00E2",
	atilde: "\u00E3",
	auml: "\u00E4",
	aring: "\u00E5",
	aelig: "\u00E6",
	ccedil: "\u00E7",
	egrave: "\u00E8",
	eacute: "\u00E9",
	ecirc: "\u00EA",
	euml: "\u00EB",
	igrave: "\u00EC",
	iacute: "\u00ED",
	icirc: "\u00EE",
	iuml: "\u00EF",
	eth: "\u00F0",
	ntilde: "\u00F1",
	ograve: "\u00F2",
	oacute: "\u00F3",
	ocirc: "\u00F4",
	otilde: "\u00F5",
	ouml: "\u00F6",
	divide: "\u00F7",
	oslash: "\u00F8",
	ugrave: "\u00F9",
	uacute: "\u00FA",
	ucirc: "\u00FB",
	uuml: "\u00FC",
	yacute: "\u00FD",
	thorn: "\u00FE",
	yuml: "\u00FF",
	OElig: "\u0152",
	oelig: "\u0153",
	Scaron: "\u0160",
	scaron: "\u0161",
	Yuml: "\u0178",
	fnof: "\u0192",
	circ: "\u02C6",
	tilde: "\u02DC",
	ensp: "\u2002",
	emsp: "\u2003",
	thinsp: "\u2009",
	zwnj: "\u200C",
	zwj: "\u200D",
	lrm: "\u200E",
	rlm: "\u200F",
	ndash: "\u2013",
	mdash: "\u2014",
	lsquo: "\u2018",
	rsquo: "\u2019",
	sbquo: "\u201A",
	ldquo: "\u201C",
	rdquo: "\u201D",
	bdquo: "\u201E",
	dagger: "\u2020",
	Dagger: "\u2021",
	bull: "\u2022",
	hellip: "\u2026",
	permil: "\u2030",
	prime: "\u2032",
	Prime: "\u2033",
	lsaquo: "\u2039",
	rsaquo: "\u203A",
	oline: "\u203E",
	frasl: "\u2044",
	euro: "\u20AC",
	trade: "\u2122",
	larr: "\u2190",
	uarr: "\u2191",
	rarr: "\u2192",
	darr: "\u2193",
	harr: "\u2194",
	minus: "\u2212",
	lowast: "\u2217",
	radic: "\u221A",
	infin: "\u221E",
	ne: "\u2260",
	equiv: "\u2261",
	le: "\u2264",
	ge: "\u2265",
	sdot: "\u22C5",
	loz: "\u25CA",
	spades: "\u2660",
	clubs: "\u2663",
	hearts: "\u2665",
	diams: "\u2666",
};

const rejectArchive = (message: string): ArchiveRejection => ({
	kind: "Rejected",
	message,
});

export function decodePercent(value: string): string {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

export function normalizeArchivePath(rawPath: string): string {
	const segments: string[] = [];
	for (const segment of rawPath.replace(/\\/gu, "/").split("/")) {
		if (!segment || segment === ".") continue;
		if (segment === "..") segments.pop();
		else segments.push(segment);
	}
	return segments.join("/");
}

export function resolveHref(
	basePath: string,
	rawHref: string,
): ArchiveTarget | undefined {
	const trimmed = rawHref.trim();
	if (!trimmed || URI_SCHEME.test(trimmed)) return undefined;
	const hashIndex = trimmed.indexOf("#");
	const pathPart = decodePercent(
		(hashIndex === -1 ? trimmed : trimmed.slice(0, hashIndex)).split(
			"?",
		)[0] ?? "",
	);
	const baseDir = basePath.slice(0, basePath.lastIndexOf("/") + 1);
	const resolvedPath = normalizeArchivePath(
		!pathPart
			? basePath
			: pathPart.startsWith("/")
				? pathPart
				: `${baseDir}${pathPart}`,
	);
	const fragment =
		hashIndex === -1 ? "" : decodePercent(trimmed.slice(hashIndex + 1));
	return { path: resolvedPath, fragment: fragment || undefined };
}

function decodeHtmlNamedEntities(source: string): string {
	if (!source.includes("&")) return source;
	return source.replace(
		/<!\[CDATA\[[\s\S]*?\]\]>|&([A-Za-z][A-Za-z0-9]*);/gu,
		(match, name?: string) =>
			name ? (HTML_NAMED_ENTITIES[name] ?? match) : match,
	);
}

export function parseXml(source: string, asHtml = false): XmlNode | undefined {
	try {
		const prepared = asHtml ? source : decodeHtmlNamedEntities(source);
		return new DOMParser().parseFromString(
			prepared,
			asHtml ? "text/html" : "text/xml",
		) as unknown as XmlNode;
	} catch {
		return undefined;
	}
}

export function tagName(node: XmlNode): string {
	const lower = node.nodeName.toLowerCase();
	return lower.slice(lower.indexOf(":") + 1);
}

export const getAttribute = (node: XmlNode | undefined, name: string): string =>
	(node?.getAttribute?.(name) ?? "").trim();

export const lowerAttribute = (
	node: XmlNode | undefined,
	name: string,
): string => getAttribute(node, name).toLowerCase();

export const hasHiddenAttribute = (node: XmlNode): boolean =>
	node.getAttribute?.("hidden") != null;

export const childNodesOf = (node: XmlNode): XmlNode[] =>
	Array.from(node.childNodes);

export const elementChildren = (node: XmlNode): XmlNode[] =>
	childNodesOf(node).filter((child) => child.nodeType === 1);

export const findChildByTag = (
	nodes: readonly XmlNode[],
	name: string,
): XmlNode | undefined => nodes.find((node) => tagName(node) === name);

export const tokensOf = (value?: string): string[] =>
	(value ?? "").trim().toLowerCase().split(/\s+/u).filter(Boolean);

export const textOf = (node?: XmlNode): string => node?.textContent ?? "";

export const foldText = (value: string): string =>
	value
		.normalize("NFKC")
		.toLowerCase()
		.replace(/[\p{P}\p{S}\s]+/gu, " ")
		.trim();

export function findAllElements(
	root: XmlNode | undefined,
	name: string,
): XmlNode[] {
	const matches: XmlNode[] = [];
	if (!root) return matches;
	const stack = elementChildren(root).reverse();
	while (stack.length > 0) {
		const current = stack.pop();
		if (!current) continue;
		if (tagName(current) === name) matches.push(current);
		const children = elementChildren(current);
		for (let index = children.length - 1; index >= 0; index -= 1) {
			const child = children[index];
			if (child) stack.push(child);
		}
	}
	return matches;
}

export function findFirstElement(
	root: XmlNode | undefined,
	name: string,
): XmlNode | undefined {
	if (!root) return undefined;
	const stack = elementChildren(root).reverse();
	while (stack.length > 0) {
		const current = stack.pop();
		if (!current) continue;
		if (tagName(current) === name) return current;
		const children = elementChildren(current);
		for (let index = children.length - 1; index >= 0; index -= 1) {
			const child = children[index];
			if (child) stack.push(child);
		}
	}
	return undefined;
}

export function semanticTokens(node: XmlNode): string[] {
	const tokens: string[] = [];
	if (!node.attributes) return tokens;
	for (const attribute of Array.from(node.attributes)) {
		const name = attribute.name.toLowerCase();
		if (name === "role" || name.endsWith(":type")) {
			tokens.push(...tokensOf(attribute.value));
		}
	}
	return tokens;
}

export const hasDropSemantic = (node: XmlNode): boolean =>
	semanticTokens(node).some((token) => DROP_SEMANTIC_TYPE.test(token));

function exceedsEntryCap(
	inflatedBytes: number,
	compressedBytes: number,
	maxInflatedBytes: number,
): boolean {
	if (inflatedBytes > maxInflatedBytes) return true;
	return (
		inflatedBytes >= MIN_RATIO_CHECK_BYTES &&
		inflatedBytes > Math.max(1, compressedBytes) * MAX_COMPRESSION_RATIO
	);
}

function decodeTextBytes(bytes: Uint8Array): string {
	const encoding =
		bytes[0] === 0xff && bytes[1] === 0xfe
			? "utf-16le"
			: bytes[0] === 0xfe && bytes[1] === 0xff
				? "utf-16be"
				: "utf-8";
	return new TextDecoder(encoding).decode(bytes);
}

export function unpackEpubArchive(
	bytes: Uint8Array,
): ArchiveReader | ArchiveRejection {
	let rejection = "";
	let entryCount = 0;
	let declaredInflatedBytes = 0;
	const compressedSizes = new Map<string, number>();
	let rawEntries: Record<string, Uint8Array>;
	try {
		rawEntries = unzipSync(bytes, {
			filter(info) {
				if (rejection) return false;
				entryCount += 1;
				if (entryCount > MAX_ZIP_ENTRIES) {
					rejection = TOO_LARGE_EPUB_MESSAGE;
					return false;
				}
				const normalizedPath = normalizeArchivePath(info.name);
				if (!normalizedPath) return false;
				if (DRM_SENTINEL_PATH.test(normalizedPath)) {
					rejection = DRM_EPUB_MESSAGE;
					return false;
				}
				if (SKIP_BINARY_PATH.test(normalizedPath)) return false;
				if (info.size < 0 || info.originalSize < 0) {
					rejection = INVALID_EPUB_MESSAGE;
					return false;
				}
				const entryBound = Math.max(info.size, info.originalSize);
				if (
					exceedsEntryCap(entryBound, info.size, MAX_INFLATED_BYTES)
				) {
					rejection = TOO_LARGE_EPUB_MESSAGE;
					return false;
				}
				declaredInflatedBytes += entryBound;
				if (declaredInflatedBytes > MAX_INFLATED_BYTES) {
					rejection = TOO_LARGE_EPUB_MESSAGE;
					return false;
				}
				compressedSizes.set(normalizedPath, info.size);
				return true;
			},
		});
	} catch {
		return rejectArchive(INVALID_EPUB_MESSAGE);
	}
	if (rejection) return rejectArchive(rejection);

	let actualInflatedBytes = 0;
	const files = new Map<string, Uint8Array>();
	for (const [entryName, content] of Object.entries(rawEntries)) {
		const normalizedPath = normalizeArchivePath(entryName);
		if (!normalizedPath) continue;
		const compressedSize = compressedSizes.get(normalizedPath) ?? 0;
		if (
			exceedsEntryCap(
				content.byteLength,
				compressedSize,
				MAX_INFLATED_BYTES,
			)
		) {
			return rejectArchive(TOO_LARGE_EPUB_MESSAGE);
		}
		actualInflatedBytes += content.byteLength;
		if (actualInflatedBytes > MAX_INFLATED_BYTES) {
			return rejectArchive(TOO_LARGE_EPUB_MESSAGE);
		}
		files.set(normalizedPath, content);
		const lowerPath = normalizedPath.toLowerCase();
		if (!files.has(lowerPath)) files.set(lowerPath, content);
	}

	return (path?: string) => {
		const content =
			path !== undefined
				? (files.get(path) ?? files.get(path.toLowerCase()))
				: undefined;
		return content ? decodeTextBytes(content) : undefined;
	};
}

export function readEncryptionManifest(
	encryptionXml: string | undefined,
	opfPath: string,
):
	| { readonly kind: "Ok"; readonly paths: readonly string[] }
	| ArchiveRejection {
	if (encryptionXml === undefined) return { kind: "Ok", paths: [] };
	const withoutComments = encryptionXml
		.replace(/<!--[\s\S]*?-->/gu, "")
		.trim();
	if (
		!withoutComments ||
		!/<\/(?:[\w.-]+:)?encryption\s*>$/iu.test(withoutComments)
	) {
		return rejectArchive(DRM_EPUB_MESSAGE);
	}
	const encryptionDoc = parseXml(encryptionXml);
	if (!encryptionDoc) return rejectArchive(DRM_EPUB_MESSAGE);
	const roots = elementChildren(encryptionDoc);
	const root = roots[0];
	if (roots.length !== 1 || !root || tagName(root) !== "encryption") {
		return rejectArchive(DRM_EPUB_MESSAGE);
	}
	const entries = elementChildren(root);
	if (
		entries.length === 0 ||
		entries.some((entry) => tagName(entry) !== "encrypteddata")
	) {
		return rejectArchive(DRM_EPUB_MESSAGE);
	}
	const encryptedPaths: string[] = [];
	for (const entry of entries) {
		const method = findFirstElement(entry, "encryptionmethod");
		const reference = findFirstElement(entry, "cipherreference");
		const algorithm =
			getAttribute(method, "Algorithm") ||
			getAttribute(method, "algorithm");
		const uri = normalizeArchivePath(
			decodePercent(
				getAttribute(reference, "URI") ||
					getAttribute(reference, "uri"),
			),
		);
		if (
			!uri ||
			!FONT_OBFUSCATION_ALGORITHM.test(algorithm) ||
			uri === opfPath
		) {
			return rejectArchive(DRM_EPUB_MESSAGE);
		}
		encryptedPaths.push(uri);
	}
	return { kind: "Ok", paths: encryptedPaths };
}

export function isAllowedObfuscatedFont(
	path: string,
	manifestMimeTypes: ReadonlyMap<string, string>,
): boolean {
	const mimeType =
		manifestMimeTypes.get(path) ??
		manifestMimeTypes.get(path.toLowerCase());
	if (!mimeType) return FONT_EXTENSION.test(path);
	if (FONT_MIME_TYPE.test(mimeType)) return true;
	return mimeType === "application/octet-stream" && FONT_EXTENSION.test(path);
}
