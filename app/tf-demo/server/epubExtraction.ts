import { type ExtractedText, scrollFromHtml } from "dumgen";
import {
	type ArchiveReader,
	type ArchiveTarget,
	DRM_EPUB_MESSAGE,
	decodePercent,
	elementChildren,
	findAllElements,
	findChildByTag,
	findFirstElement,
	foldText,
	getAttribute,
	hasDropSemantic,
	INVALID_EPUB_MESSAGE,
	isAllowedObfuscatedFont,
	lowerAttribute,
	normalizeArchivePath,
	parseXml,
	readEncryptionManifest,
	resolveHref,
	semanticTokens,
	TOO_LARGE_EPUB_MESSAGE,
	tagName,
	textOf,
	unpackEpubArchive,
	type XmlNode,
} from "./epubArchive";
import {
	type OpfDocument,
	parseOpf,
	readSpine,
	type SpineDoc,
} from "./epubSpine";

/**
 * EPUB extraction (#1182, #1197): reads OPF metadata/manifest/spine, resolves
 * EPUB 3 nav or EPUB 2 NCX structure, protects single-file books from
 * fragmentless guide drops, and slices spine documents through `scrollFromHtml`.
 */

export { DRM_EPUB_MESSAGE, INVALID_EPUB_MESSAGE, TOO_LARGE_EPUB_MESSAGE };
export const FIXED_LAYOUT_EPUB_MESSAGE =
	"Fixed-layout EPUBs aren't supported yet.";
export const IMAGE_ONLY_EPUB_MESSAGE = "Image-only EPUBs aren't supported yet.";
export const EMPTY_EPUB_MESSAGE = "This EPUB contains no readable text.";

export type EpubExtractionResult =
	| {
			readonly kind: "Extracted";
			readonly text: ExtractedText;
			readonly hasNav: boolean;
	  }
	| { readonly kind: "Rejected"; readonly message: string };

type ContentItem = ExtractedText["contents"][number];
type HtmlSlice = Extract<
	Parameters<typeof scrollFromHtml>[0],
	readonly unknown[]
>[number];

type TocNode = {
	readonly title: string;
	readonly target?: ArchiveTarget | undefined;
	readonly children: TocNode[];
};

type SpinePoint = {
	readonly spineIndex: number;
	readonly fragment?: string | undefined;
	readonly order: number;
};

type TocContext = {
	readonly docs: readonly (SpineDoc | null)[];
	readonly spineIndexByPath: ReadonlyMap<string, number>;
	readonly uniquePoints: readonly SpinePoint[];
	readonly usedPoints: Set<string>;
	readonly protectedGuidePaths: ReadonlySet<string>;
};

const MAX_TOC_DEPTH = 32;
const OPF_MIME_TYPE = "application/oebps-package+xml";
const FRONT_MATTER_TITLE =
	/^(?:cover|front cover|book cover|title|title ?page|half ?title|copyright|copyright ?page|imprint|colophon|imprimatur|dedication|epigraph|contents|table of contents|list of illustrations|list of tables|umschlag|titel|titelblatt|impressum|widmung|inhalt|inhaltsverzeichnis|inhoud|inhoudsopgave|שער|כריכה|תוכן|תוכן העניינים)$/u;

const reject = (message: string): EpubExtractionResult => ({
	kind: "Rejected",
	message,
});

const oneLine = (value: string): string =>
	value.normalize("NFC").replace(/\s+/gu, " ").trim();

const asHtmlRoot = (doc: XmlNode): HtmlSlice["root"] =>
	doc as unknown as HtmlSlice["root"];

function findNavItemParts(listItem: XmlNode) {
	let link: XmlNode | undefined;
	let label: XmlNode | undefined;
	let nestedList: XmlNode | undefined;
	const stack = elementChildren(listItem).reverse();
	while (stack.length > 0) {
		const current = stack.pop();
		if (!current) continue;
		const name = tagName(current);
		if (name === "ol") {
			nestedList ??= current;
			continue;
		}
		if (name === "ul") continue;
		if (name === "a") {
			link ??= current;
			continue;
		}
		if (name === "span") label ??= current;
		const children = elementChildren(current);
		for (let index = children.length - 1; index >= 0; index -= 1) {
			const child = children[index];
			if (child) stack.push(child);
		}
	}
	return { link, label: link ?? label, nestedList };
}

function parseNavList(list: XmlNode, basePath: string, depth = 0): TocNode[] {
	if (depth >= MAX_TOC_DEPTH) return [];
	const entries: TocNode[] = [];
	for (const listItem of elementChildren(list)) {
		if (tagName(listItem) !== "li") continue;
		const { link, label, nestedList } = findNavItemParts(listItem);
		const target = link
			? resolveHref(basePath, getAttribute(link, "href"))
			: undefined;
		const children = nestedList
			? parseNavList(nestedList, basePath, depth + 1)
			: [];
		if (!target && children.length === 0) continue;
		entries.push({
			title:
				oneLine(textOf(label) || getAttribute(label, "title")) ||
				"Section",
			target,
			children,
		});
	}
	return entries;
}

function parseNcxNavPoints(
	parent: XmlNode,
	basePath: string,
	depth = 0,
): TocNode[] {
	if (depth >= MAX_TOC_DEPTH) return [];
	const entries: TocNode[] = [];
	for (const element of elementChildren(parent)) {
		if (tagName(element) !== "navpoint") continue;
		const children = elementChildren(element);
		const content = findChildByTag(children, "content");
		const navLabel = findChildByTag(children, "navlabel");
		const target = resolveHref(basePath, getAttribute(content, "src"));
		const nested = parseNcxNavPoints(element, basePath, depth + 1);
		if (!target && nested.length === 0) continue;
		entries.push({
			title:
				oneLine(textOf(findFirstElement(navLabel, "text"))) ||
				"Section",
			target,
			children: nested,
		});
	}
	return entries;
}

const comparePoints = (left: SpinePoint, right: SpinePoint): number =>
	left.spineIndex - right.spineIndex || left.order - right.order;

const earlierPoint = (
	left?: SpinePoint,
	right?: SpinePoint,
): SpinePoint | undefined =>
	!left
		? right
		: !right
			? left
			: comparePoints(left, right) < 0
				? left
				: right;

function countWords(items: readonly ContentItem[]): number {
	let words = 0;
	const stack = [...items];
	while (stack.length > 0) {
		const item = stack.pop();
		if (!item) continue;
		if (item.kind === "Section") {
			stack.push(...item.contents);
			continue;
		}
		for (const block of item.blocks) {
			if (block.kind !== "Paragraph") continue;
			for (const inline of block.inlines) {
				if (inline.kind === "Run") {
					words += inline.text.match(/\S*\p{L}\S*/gu)?.length ?? 0;
				}
			}
		}
	}
	return words;
}

function resolvePoint(
	context: TocContext,
	target?: ArchiveTarget,
	title?: string,
) {
	const spineIndex = target
		? context.spineIndexByPath.get(target.path)
		: undefined;
	if (!target || spineIndex === undefined) return undefined;
	const spineDoc = context.docs[spineIndex];
	if (!spineDoc || !target.fragment) {
		const isDroppedGuideEntry =
			!target.fragment &&
			title !== undefined &&
			context.protectedGuidePaths.has(target.path) &&
			FRONT_MATTER_TITLE.test(foldText(title));
		return {
			point: { spineIndex, order: -1 } as SpinePoint,
			dropped: !spineDoc || isDroppedGuideEntry,
		};
	}
	const order = spineDoc.ids.get(target.fragment);
	return order !== undefined
		? {
				point: {
					spineIndex,
					fragment: target.fragment,
					order,
				} as SpinePoint,
				dropped: spineDoc.droppedIds.has(target.fragment),
			}
		: undefined;
}

function sliceSpan(
	context: TocContext,
	start: SpinePoint,
	title?: string,
): ContentItem | undefined {
	const end = context.uniquePoints.find(
		(candidate) => comparePoints(candidate, start) > 0,
	);
	const slices: HtmlSlice[] = [];
	const lastIndex = end ? end.spineIndex : context.docs.length - 1;
	for (
		let spineIndex = start.spineIndex;
		spineIndex <= lastIndex;
		spineIndex += 1
	) {
		const spineDoc = context.docs[spineIndex];
		const isStartDoc = spineIndex === start.spineIndex;
		const isEndDoc = spineIndex === end?.spineIndex;
		if (
			!spineDoc ||
			(isEndDoc && !end?.fragment) ||
			(isStartDoc && isEndDoc && start.order >= end.order)
		) {
			continue;
		}
		slices.push({
			root: asHtmlRoot(spineDoc.doc),
			...(isStartDoc && start.fragment ? { from: start.fragment } : {}),
			...(isEndDoc && end?.fragment ? { to: end.fragment } : {}),
		});
	}
	const scroll =
		slices.length > 0
			? scrollFromHtml(slices, title ? { title } : {})
			: undefined;
	return scroll && scroll.blocks.length > 0 ? scroll : undefined;
}

function buildSection(context: TocContext, node: TocNode) {
	const resolved = resolvePoint(context, node.target, node.title);
	const nested = walkToc(context, node.children);
	const intro =
		resolved &&
		!resolved.dropped &&
		(!nested.firstPoint ||
			comparePoints(resolved.point, nested.firstPoint) < 0)
			? sliceSpan(context, resolved.point)
			: undefined;
	const contents = intro ? [intro, ...nested.items] : nested.items;
	return {
		firstPoint: earlierPoint(resolved?.point, nested.firstPoint),
		item:
			contents.length > 0
				? ({
						kind: "Section",
						title: node.title,
						contents,
					} as ContentItem)
				: undefined,
	};
}

function walkToc(
	context: TocContext,
	nodes: readonly TocNode[],
): { readonly items: ContentItem[]; readonly firstPoint?: SpinePoint } {
	const items: ContentItem[] = [];
	let firstPoint: SpinePoint | undefined;
	for (const node of nodes) {
		if (node.children.length > 0) {
			const section = buildSection(context, node);
			firstPoint = earlierPoint(firstPoint, section.firstPoint);
			if (section.item) items.push(section.item);
			continue;
		}
		const resolved = resolvePoint(context, node.target, node.title);
		firstPoint = earlierPoint(firstPoint, resolved?.point);
		const pointKey = resolved
			? `${resolved.point.spineIndex}:${resolved.point.order}`
			: "";
		if (!resolved || resolved.dropped || context.usedPoints.has(pointKey)) {
			continue;
		}
		context.usedPoints.add(pointKey);
		const scroll = sliceSpan(context, resolved.point, node.title);
		if (scroll) items.push(scroll);
	}
	return { items, firstPoint };
}

function buildTocContents(
	toc: readonly TocNode[],
	docs: readonly (SpineDoc | null)[],
	spineIndexByPath: ReadonlyMap<string, number>,
	protectedGuidePaths: ReadonlySet<string>,
): ContentItem[] {
	const points: SpinePoint[] = [];
	const context: TocContext = {
		docs,
		spineIndexByPath,
		uniquePoints: [],
		usedPoints: new Set(),
		protectedGuidePaths,
	};
	const stack = [...toc];
	while (stack.length > 0) {
		const node = stack.pop();
		if (!node) continue;
		const resolved = resolvePoint(context, node.target, node.title);
		if (resolved) points.push(resolved.point);
		stack.push(...node.children);
	}
	points.sort(comparePoints);
	const uniquePoints = points.filter(
		(point, index) =>
			index === 0 ||
			comparePoints(points[index - 1] as SpinePoint, point) !== 0,
	);
	return walkToc({ ...context, uniquePoints }, toc).items;
}

function collectNonFrontMatterPaths(toc: readonly TocNode[]): Set<string> {
	const paths = new Set<string>();
	const stack = [...toc];
	while (stack.length > 0) {
		const node = stack.pop();
		if (!node) continue;
		if (node.target && !FRONT_MATTER_TITLE.test(foldText(node.title))) {
			paths.add(node.target.path);
		}
		stack.push(...node.children);
	}
	return paths;
}

function collectLandmarksDrops(
	navElements: readonly XmlNode[],
	navPath: string,
	guideDropPaths: Set<string>,
	dropFragments: Map<string, Set<string>>,
): void {
	const landmarksNav = navElements.find((nav) =>
		semanticTokens(nav).includes("landmarks"),
	);
	for (const link of findAllElements(landmarksNav, "a")) {
		if (!hasDropSemantic(link)) continue;
		const resolved = resolveHref(navPath, getAttribute(link, "href"));
		if (!resolved) continue;
		if (!resolved.fragment) {
			guideDropPaths.add(resolved.path);
			continue;
		}
		const existing = dropFragments.get(resolved.path) ?? new Set<string>();
		existing.add(resolved.fragment);
		dropFragments.set(resolved.path, existing);
	}
}

function readToc(read: ArchiveReader, opf: OpfDocument) {
	const guideDropPaths = new Set<string>(opf.guideDropPaths);
	const dropFragments = new Map<string, Set<string>>();
	let toc: TocNode[] = [];
	let navElements: XmlNode[] = [];

	const navXml = read(opf.navPath);
	if (navXml && opf.navPath) {
		navElements = findAllElements(parseXml(navXml), "nav");
		collectLandmarksDrops(
			navElements,
			opf.navPath,
			guideDropPaths,
			dropFragments,
		);
		const tocNav = navElements.find((nav) =>
			semanticTokens(nav).some((token) => /^(?:doc-)?toc$/u.test(token)),
		);
		const tocList = findFirstElement(tocNav, "ol");
		if (tocList) toc = parseNavList(tocList, opf.navPath);
	}

	if (toc.length === 0 && opf.ncxPath) {
		const navMap = findFirstElement(
			parseXml(read(opf.ncxPath) ?? ""),
			"navmap",
		);
		if (navMap) toc = parseNcxNavPoints(navMap, opf.ncxPath);
	}

	if (toc.length === 0 && opf.navPath) {
		const untypedNav = navElements.find(
			(nav) =>
				semanticTokens(nav).length === 0 &&
				findFirstElement(nav, "ol") !== undefined,
		);
		const fallbackList = findFirstElement(untypedNav, "ol");
		if (fallbackList) toc = parseNavList(fallbackList, opf.navPath);
	}

	const nonFrontMatterPaths = collectNonFrontMatterPaths(toc);
	const dropPaths = new Set<string>();
	const protectedGuidePaths = new Set<string>();
	for (const path of guideDropPaths) {
		if (nonFrontMatterPaths.has(path)) protectedGuidePaths.add(path);
		else dropPaths.add(path);
	}

	return { toc, dropPaths, dropFragments, protectedGuidePaths };
}

function spineFallback(docs: readonly (SpineDoc | null)[]): ContentItem[] {
	const items: ContentItem[] = [];
	for (const spineDoc of docs) {
		const scroll = spineDoc
			? scrollFromHtml(asHtmlRoot(spineDoc.doc))
			: undefined;
		if (!scroll || scroll.blocks.length === 0) continue;
		const [firstBlock, ...remainingBlocks] = scroll.blocks;
		items.push(
			firstBlock?.kind === "Heading" && remainingBlocks.length > 0
				? {
						kind: "Scroll",
						heading: { runs: firstBlock.runs },
						blocks: remainingBlocks,
					}
				: scroll,
		);
	}
	return items;
}

/** Reads an `.epub` archive into one top Section of nested Sections and Scrolls. */
export function extractEpub(file: {
	readonly name?: string;
	readonly bytes: Uint8Array;
}): EpubExtractionResult {
	const archive = unpackEpubArchive(file.bytes);
	if (typeof archive !== "function") return archive;

	const rootFiles = findAllElements(
		parseXml(archive("META-INF/container.xml") ?? ""),
		"rootfile",
	);
	const opfElement =
		rootFiles.find(
			(element) =>
				lowerAttribute(element, "media-type") === OPF_MIME_TYPE,
		) ?? rootFiles[0];
	const opfPath = normalizeArchivePath(
		decodePercent(getAttribute(opfElement, "full-path")),
	);
	if (!opfPath) return reject(INVALID_EPUB_MESSAGE);

	const encryption = readEncryptionManifest(
		archive("META-INF/encryption.xml"),
		opfPath,
	);
	if (encryption.kind === "Rejected") return encryption;

	const opf = parseOpf(archive(opfPath) ?? "", opfPath, file.name);
	if (!opf) return reject(INVALID_EPUB_MESSAGE);
	if (opf.isFixedLayout) return reject(FIXED_LAYOUT_EPUB_MESSAGE);
	if (
		encryption.paths.some(
			(path) => !isAllowedObfuscatedFont(path, opf.mimeTypes),
		)
	) {
		return reject(DRM_EPUB_MESSAGE);
	}
	if (opf.spine.length === 0) return reject(INVALID_EPUB_MESSAGE);

	const { toc, dropPaths, dropFragments, protectedGuidePaths } = readToc(
		archive,
		opf,
	);
	const spineResult = readSpine(archive, opf.spine, dropPaths, dropFragments);
	if (spineResult.kind === "TooDeep") return reject(INVALID_EPUB_MESSAGE);

	let topContents =
		toc.length > 0
			? buildTocContents(
					toc,
					spineResult.docs,
					spineResult.spineIndexByPath,
					protectedGuidePaths,
				)
			: [];
	const hasNav = topContents.length > 0;
	if (!hasNav) topContents = spineFallback(spineResult.docs);

	const firstItem = topContents[0];
	if (
		topContents.length === 1 &&
		firstItem?.kind === "Section" &&
		foldText(firstItem.title) === foldText(opf.title)
	) {
		topContents = [...firstItem.contents];
	}

	const words = countWords(topContents);
	const isImageOnly =
		spineResult.imageSpineCount > 0 &&
		(words === 0 ||
			(spineResult.imageOnlySpineCount > spineResult.proseSpineCount &&
				words < 20) ||
			(spineResult.activeSpineCount >= 2 &&
				spineResult.imageSpineCount * 2 >=
					spineResult.activeSpineCount &&
				words < spineResult.activeSpineCount * 5));
	if (isImageOnly) return reject(IMAGE_ONLY_EPUB_MESSAGE);
	if (words === 0) return reject(EMPTY_EPUB_MESSAGE);

	return {
		kind: "Extracted",
		hasNav,
		text: {
			contents: [
				{ kind: "Section", title: opf.title, contents: topContents },
			],
		},
	};
}
