import {
	type ArchiveReader,
	childNodesOf,
	DROP_SEMANTIC_TYPE,
	elementChildren,
	findAllElements,
	findChildByTag,
	findFirstElement,
	foldText,
	getAttribute,
	hasDropSemantic,
	hasHiddenAttribute,
	lowerAttribute,
	parseXml,
	resolveHref,
	semanticTokens,
	tagName,
	textOf,
	tokensOf,
	URI_SCHEME,
	type XmlNode,
} from "./epubArchive";

/**
 * OPF manifest/spine parsing and spine XHTML preparation (#1182, #1197):
 * fixed-layout inspection, iterative DOM scanning with bounded nesting depth,
 * `<body id>` and fragment anchor indexing, Gutenberg/front-matter stripping,
 * linear printed-TOC detection, and image/prose classification.
 */

type ManifestItem = {
	readonly path: string;
	readonly mimeType: string;
};

export type OpfDocument = {
	readonly title: string;
	readonly isFixedLayout: boolean;
	readonly mimeTypes: Map<string, string>;
	readonly spine: ManifestItem[];
	readonly navPath?: string | undefined;
	readonly ncxPath?: string | undefined;
	readonly guideDropPaths: Set<string>;
};

export type SpineDoc = {
	readonly doc: XmlNode;
	readonly ids: Map<string, number>;
	readonly droppedIds: Set<string>;
	hasImage: boolean;
	visibleLetters: number;
	nextOrder: number;
};

const MAX_DOM_DEPTH = 512;
const MAX_TOC_OUTSIDE_RUN_LETTERS = 40;

const TOC_HEADING =
	/^(?:contents|table of contents|inhalt|inhaltsverzeichnis|inhoud|inhoudsopgave|תוכן העניינים|תוכן)$/u;
const SKIP_PROSE_TAG =
	/^(?:head|script|style|nav|figure|figcaption|noscript|template)$/u;
const NOTE_REFERENCE_TOKEN =
	/^(?:doc-)?(?:noteref|backlink|biblioref|fnref|fnanchor|footnote-?ref)/iu;
const TOC_CONTAINER_TAG = /^(?:table|ul|ol|div|section)$/u;
const IMAGE_TAG = /^(?:img|svg|image)$/u;
const HEADING_TAG = /^h[1-6]$/u;

const oneLine = (value: string): string =>
	value.normalize("NFC").replace(/\s+/gu, " ").trim();

const lowerText = (node?: XmlNode): string => textOf(node).trim().toLowerCase();

const countLetters = (value: string): number =>
	value.match(/\p{L}/gu)?.length ?? 0;

function parseManifest(pkg: XmlNode, basePath: string) {
	const itemsById = new Map<string, ManifestItem>();
	const mimeTypes = new Map<string, string>();
	let navPath: string | undefined;
	let ncxFallbackPath: string | undefined;
	for (const item of findAllElements(pkg, "item")) {
		const id = getAttribute(item, "id");
		const resolved = id
			? resolveHref(basePath, getAttribute(item, "href"))
			: undefined;
		if (!id || !resolved) continue;
		const mimeType = lowerAttribute(item, "media-type");
		itemsById.set(id, { path: resolved.path, mimeType });
		if (!mimeTypes.has(resolved.path))
			mimeTypes.set(resolved.path, mimeType);
		const lowerPath = resolved.path.toLowerCase();
		if (!mimeTypes.has(lowerPath)) mimeTypes.set(lowerPath, mimeType);
		if (
			!navPath &&
			tokensOf(getAttribute(item, "properties")).includes("nav")
		) {
			navPath = resolved.path;
		}
		if (!ncxFallbackPath && mimeType === "application/x-dtbncx+xml") {
			ncxFallbackPath = resolved.path;
		}
	}
	return { itemsById, mimeTypes, navPath, ncxFallbackPath };
}

function parseFixedLayoutMeta(pkg: XmlNode) {
	const prePaginatedRefIds = new Set<string>();
	let hasBookLevelFixedLayout = false;
	for (const meta of findAllElements(pkg, "meta")) {
		const property = lowerAttribute(meta, "property");
		const refines = getAttribute(meta, "refines");
		if (
			property === "rendition:layout" &&
			lowerText(meta) === "pre-paginated"
		) {
			if (!refines) hasBookLevelFixedLayout = true;
			else prePaginatedRefIds.add(refines.replace(/^#/u, ""));
		}
		if (
			lowerAttribute(meta, "name") === "fixed-layout" &&
			lowerAttribute(meta, "content") === "true"
		) {
			hasBookLevelFixedLayout = true;
		}
	}
	return { hasBookLevelFixedLayout, prePaginatedRefIds };
}

function parseSpineItems(
	spineElement: XmlNode,
	itemsById: ReadonlyMap<string, ManifestItem>,
	prePaginatedRefIds: ReadonlySet<string>,
) {
	const spine: ManifestItem[] = [];
	let allSpinePrePaginated = true;
	for (const itemRef of elementChildren(spineElement)) {
		if (
			tagName(itemRef) !== "itemref" ||
			lowerAttribute(itemRef, "linear") === "no"
		) {
			continue;
		}
		const idref = getAttribute(itemRef, "idref");
		const item = itemsById.get(idref);
		if (!item) continue;
		spine.push(item);
		const itemRefId = getAttribute(itemRef, "id");
		const isPrePaginated =
			tokensOf(getAttribute(itemRef, "properties")).includes(
				"rendition:layout-pre-paginated",
			) ||
			prePaginatedRefIds.has(idref) ||
			(itemRefId !== "" && prePaginatedRefIds.has(itemRefId));
		if (!isPrePaginated) allSpinePrePaginated = false;
	}
	return { spine, allSpinePrePaginated };
}

export function parseOpf(
	source: string,
	basePath: string,
	fileName?: string,
): OpfDocument | undefined {
	const pkg = findFirstElement(parseXml(source), "package");
	const spineElement = findFirstElement(pkg, "spine");
	if (!pkg || !spineElement) return undefined;

	const title =
		findAllElements(pkg, "title")
			.map((element) => oneLine(textOf(element)))
			.find(Boolean) ||
		oneLine(
			(fileName ?? "")
				.replace(/^.*[/\\]|\.epub$/giu, "")
				.replace(/_+/gu, " "),
		) ||
		"Book";

	const { itemsById, mimeTypes, navPath, ncxFallbackPath } = parseManifest(
		pkg,
		basePath,
	);
	const ncxPath =
		itemsById.get(getAttribute(spineElement, "toc"))?.path ??
		ncxFallbackPath;

	const { hasBookLevelFixedLayout, prePaginatedRefIds } =
		parseFixedLayoutMeta(pkg);
	const { spine, allSpinePrePaginated } = parseSpineItems(
		spineElement,
		itemsById,
		prePaginatedRefIds,
	);
	const isFixedLayout =
		hasBookLevelFixedLayout || (spine.length > 0 && allSpinePrePaginated);

	const guideDropPaths = new Set<string>();
	for (const reference of findAllElements(pkg, "reference")) {
		if (!DROP_SEMANTIC_TYPE.test(lowerAttribute(reference, "type")))
			continue;
		const resolved = resolveHref(basePath, getAttribute(reference, "href"));
		if (resolved && !resolved.fragment) guideDropPaths.add(resolved.path);
	}

	return {
		title,
		isFixedLayout,
		mimeTypes,
		spine,
		navPath,
		ncxPath,
		guideDropPaths,
	};
}

function isTocLink(node: XmlNode): boolean {
	const href = tagName(node) === "a" ? getAttribute(node, "href") : "";
	if (!href || URI_SCHEME.test(href)) return false;
	const tokens = [
		...semanticTokens(node),
		...tokensOf(
			`${getAttribute(node, "class")} ${getAttribute(node, "id")}`,
		),
	];
	return !tokens.some((token) => NOTE_REFERENCE_TOKEN.test(token));
}

type TocInspection = {
	readonly matched: boolean;
	readonly completed: boolean;
	readonly links: number;
};

type TocScanState = {
	links: number;
	linkLetters: number;
	outsideLetters: number;
	outsideRunLetters: number;
	headingCount: number;
	seenBody: boolean;
};

type TocFrame = { readonly node: XmlNode; readonly inLink: boolean };

function pushTocChildren(
	stack: TocFrame[],
	node: XmlNode,
	inLink: boolean,
): void {
	const children = childNodesOf(node);
	for (let index = children.length - 1; index >= 0; index -= 1) {
		const child = children[index];
		if (child) stack.push({ node: child, inLink });
	}
}

function recordTocText(
	state: TocScanState,
	text: string,
	inLink: boolean,
): boolean {
	const count = countLetters(text);
	if (count === 0) return true;
	if (inLink) {
		state.linkLetters += count;
		state.outsideRunLetters = 0;
		return true;
	}
	state.seenBody = true;
	state.outsideLetters += count;
	state.outsideRunLetters += count;
	return (
		state.outsideRunLetters <= MAX_TOC_OUTSIDE_RUN_LETTERS &&
		state.outsideLetters <= state.linkLetters + MAX_TOC_OUTSIDE_RUN_LETTERS
	);
}

function stepTocElement(
	state: TocScanState,
	stack: TocFrame[],
	node: XmlNode,
	inLink: boolean,
	wholeDocument: boolean,
): boolean {
	if (hasHiddenAttribute(node)) return true;
	const tag = tagName(node);
	if (SKIP_PROSE_TAG.test(tag)) return true;
	if (!inLink && HEADING_TAG.test(tag)) {
		state.headingCount += 1;
		if (!wholeDocument && state.headingCount > 1) return false;
		if (state.headingCount === 1 && !state.seenBody) return true;
	}
	const nextInLink = inLink || isTocLink(node);
	if (!inLink && nextInLink) {
		state.links += 1;
		state.outsideRunLetters = 0;
	}
	state.seenBody ||=
		(!inLink && nextInLink) ||
		(!HEADING_TAG.test(tag) && tag !== "div" && tag !== "section");
	pushTocChildren(stack, node, nextInLink);
	return true;
}

function inspectPrintedToc(
	container: XmlNode,
	wholeDocument: boolean,
): TocInspection {
	const state: TocScanState = {
		links: 0,
		linkLetters: 0,
		outsideLetters: 0,
		outsideRunLetters: 0,
		headingCount: 0,
		seenBody: false,
	};
	const stack: TocFrame[] = [];
	pushTocChildren(stack, container, false);

	while (stack.length > 0) {
		const frame = stack.pop();
		if (!frame) continue;
		const { node, inLink } = frame;
		if (node.nodeType === 3) {
			if (!recordTocText(state, textOf(node), inLink)) {
				return { matched: false, completed: false, links: state.links };
			}
			continue;
		}
		if (
			node.nodeType === 1 &&
			!stepTocElement(state, stack, node, inLink, wholeDocument)
		) {
			return { matched: false, completed: false, links: state.links };
		}
	}

	const totalLetters = state.linkLetters + state.outsideLetters;
	const matched =
		(wholeDocument || state.headingCount <= 1) &&
		state.linkLetters > 0 &&
		((state.outsideLetters === 0 && state.links >= 2) ||
			(state.links >= 3 && state.linkLetters * 10 >= totalLetters * 7));
	return { matched, completed: true, links: state.links };
}

type ScanFrame = {
	readonly node: XmlNode;
	readonly previousElement?: XmlNode | undefined;
	readonly hidden: boolean;
	readonly dropped: boolean;
	readonly canContainToc: boolean;
	readonly depth: number;
};

function pushChildFrames(
	stack: ScanFrame[],
	parent: XmlNode,
	hidden: boolean,
	dropped: boolean,
	canContainToc: boolean,
	depth: number,
): void {
	const children = childNodesOf(parent);
	const previousByIndex: (XmlNode | undefined)[] = [];
	let previousElement: XmlNode | undefined;
	for (const child of children) {
		previousByIndex.push(previousElement);
		if (child.nodeType === 1) previousElement = child;
	}
	for (let index = children.length - 1; index >= 0; index -= 1) {
		const child = children[index];
		if (!child) continue;
		stack.push({
			node: child,
			previousElement: previousByIndex[index],
			hidden,
			dropped,
			canContainToc,
			depth,
		});
	}
}

function classifySpineDrop(
	node: XmlNode,
	tag: string,
	id: string,
	spineDoc: SpineDoc,
	dropped: boolean,
	canContainToc: boolean,
): { readonly dropNow: boolean; readonly nextCanContainToc: boolean } {
	if (dropped) return { dropNow: false, nextCanContainToc: false };
	const explicitDrop =
		(id !== "" &&
			(/^pg-(?:header|footer)$/iu.test(id) ||
				spineDoc.droppedIds.has(id))) ||
		hasDropSemantic(node);
	if (explicitDrop) return { dropNow: true, nextCanContainToc: false };
	if (!canContainToc || !TOC_CONTAINER_TAG.test(tag)) {
		return { dropNow: false, nextCanContainToc: canContainToc };
	}
	const tocCheck = inspectPrintedToc(node, false);
	if (tocCheck.matched) return { dropNow: true, nextCanContainToc: false };
	return {
		dropNow: false,
		nextCanContainToc: !(tocCheck.completed && tocCheck.links < 2),
	};
}

function hidePrecedingTocHeading(
	previousElement: XmlNode | undefined,
	spineDoc: SpineDoc,
	hidden: boolean,
): void {
	if (
		!previousElement ||
		!HEADING_TAG.test(tagName(previousElement)) ||
		!TOC_HEADING.test(foldText(textOf(previousElement)))
	) {
		return;
	}
	if (!hidden) {
		spineDoc.visibleLetters = Math.max(
			0,
			spineDoc.visibleLetters - countLetters(textOf(previousElement)),
		);
	}
	previousElement.setAttribute?.("hidden", "");
	const previousId = getAttribute(previousElement, "id");
	if (previousId) spineDoc.droppedIds.add(previousId);
}

function scanSpineElement(
	frame: ScanFrame,
	spineDoc: SpineDoc,
	stack: ScanFrame[],
): void {
	const { node, previousElement, hidden, dropped, canContainToc } = frame;
	const tag = tagName(node);
	const id =
		getAttribute(node, "id") ||
		(tag === "a" ? getAttribute(node, "name") : "");
	if (id && !spineDoc.ids.has(id)) {
		spineDoc.ids.set(id, spineDoc.nextOrder);
	}
	spineDoc.nextOrder += 1;

	const { dropNow, nextCanContainToc } = classifySpineDrop(
		node,
		tag,
		id,
		spineDoc,
		dropped,
		canContainToc,
	);
	const nextDropped = dropped || dropNow;
	if (!nextDropped && !hasHiddenAttribute(node) && IMAGE_TAG.test(tag)) {
		spineDoc.hasImage = true;
	}
	if (dropNow) {
		node.setAttribute?.("hidden", "");
		hidePrecedingTocHeading(previousElement, spineDoc, hidden);
	}
	if (nextDropped && id) spineDoc.droppedIds.add(id);

	const nextHidden =
		hidden ||
		nextDropped ||
		hasHiddenAttribute(node) ||
		SKIP_PROSE_TAG.test(tag);
	pushChildFrames(
		stack,
		node,
		nextHidden,
		nextDropped,
		nextCanContainToc && !nextHidden,
		frame.depth + 1,
	);
}

function scanSpineTree(
	body: XmlNode,
	spineDoc: SpineDoc,
	startDepth: number,
): boolean {
	const stack: ScanFrame[] = [];
	pushChildFrames(stack, body, false, false, true, startDepth + 1);

	while (stack.length > 0) {
		const frame = stack.pop();
		if (!frame) continue;
		if (frame.depth > MAX_DOM_DEPTH) return false;
		if (frame.node.nodeType === 3) {
			if (!frame.hidden) {
				spineDoc.visibleLetters += countLetters(textOf(frame.node));
			}
			continue;
		}
		if (frame.node.nodeType === 1) {
			scanSpineElement(frame, spineDoc, stack);
		}
	}
	return true;
}

function findBodyWithDepth(
	root: XmlNode,
): { readonly node: XmlNode; readonly depth: number } | "TooDeep" {
	const stack: { readonly node: XmlNode; readonly depth: number }[] = [
		{ node: root, depth: 0 },
	];
	while (stack.length > 0) {
		const current = stack.pop();
		if (!current) continue;
		if (current.depth > MAX_DOM_DEPTH) return "TooDeep";
		if (current.node.nodeType === 1 && tagName(current.node) === "body") {
			return current;
		}
		const children = elementChildren(current.node);
		for (let index = children.length - 1; index >= 0; index -= 1) {
			const child = children[index];
			if (child) stack.push({ node: child, depth: current.depth + 1 });
		}
	}
	return { node: root, depth: 1 };
}

function prepareSpineDoc(
	source: string | undefined,
	mimeType: string,
	droppedFragments?: ReadonlySet<string>,
): SpineDoc | null | "TooDeep" {
	const doc = source
		? parseXml(
				source,
				mimeType === "text/html" &&
					!source.trimStart().startsWith("<?xml"),
			)
		: undefined;
	if (!doc) return null;
	const html = findChildByTag(elementChildren(doc), "html") ?? doc;
	const bodyLookup = findBodyWithDepth(html);
	if (bodyLookup === "TooDeep") return "TooDeep";
	const body = bodyLookup.node;
	if (hasDropSemantic(html) || hasDropSemantic(body)) return null;

	const spineDoc: SpineDoc = {
		doc,
		ids: new Map(),
		droppedIds: new Set(droppedFragments),
		hasImage: false,
		visibleLetters: 0,
		nextOrder: 0,
	};
	const bodyId = getAttribute(body, "id");
	if (bodyId) {
		spineDoc.ids.set(bodyId, spineDoc.nextOrder);
		spineDoc.nextOrder += 1;
	}
	if (!scanSpineTree(body, spineDoc, bodyLookup.depth)) return "TooDeep";
	return inspectPrintedToc(body, true).matched ? null : spineDoc;
}

export function readSpine(
	read: ArchiveReader,
	spine: readonly ManifestItem[],
	dropPaths: Set<string>,
	dropFragments: ReadonlyMap<string, Set<string>>,
) {
	const spineIndexByPath = new Map<string, number>();
	const docs: (SpineDoc | null)[] = [];
	let activeSpineCount = 0;
	let imageSpineCount = 0;
	let imageOnlySpineCount = 0;
	let proseSpineCount = 0;

	for (const [spineIndex, item] of spine.entries()) {
		if (!spineIndexByPath.has(item.path)) {
			spineIndexByPath.set(item.path, spineIndex);
		}
		if (dropPaths.has(item.path)) {
			docs.push(null);
			continue;
		}
		if (item.mimeType.startsWith("image/")) {
			activeSpineCount += 1;
			imageSpineCount += 1;
			imageOnlySpineCount += 1;
			docs.push(null);
			continue;
		}
		const prepared = prepareSpineDoc(
			read(item.path),
			item.mimeType,
			dropFragments.get(item.path),
		);
		if (prepared === "TooDeep") return { kind: "TooDeep" as const };
		if (!prepared) {
			dropPaths.add(item.path);
			docs.push(null);
			continue;
		}
		if (prepared.visibleLetters > 0 || prepared.hasImage) {
			activeSpineCount += 1;
		}
		if (prepared.hasImage) imageSpineCount += 1;
		if (prepared.visibleLetters > 0) proseSpineCount += 1;
		else if (prepared.hasImage) imageOnlySpineCount += 1;
		docs.push(prepared);
	}

	return {
		kind: "Ready" as const,
		spineIndexByPath,
		docs,
		activeSpineCount,
		imageSpineCount,
		imageOnlySpineCount,
		proseSpineCount,
	};
}
