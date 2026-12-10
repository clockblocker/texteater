import type { TextStyleKind } from "../../shared/sentence-decorations";

const EDITABLE_SELECTOR =
	"input, textarea, select, [contenteditable=''], [contenteditable='true'], [contenteditable='plaintext-only']";

export function isEditableTarget(target: EventTarget | null): boolean {
	if (!(target instanceof Element)) return false;
	return target.closest(EDITABLE_SELECTOR) !== null;
}

function isApplePlatform(): boolean {
	if (typeof navigator === "undefined") return false;
	const agent = navigator as Navigator & {
		readonly userAgentData?: { readonly platform?: string };
	};
	const platform = agent.userAgentData?.platform ?? navigator.platform ?? "";
	return /mac|iphone|ipad|ipod/i.test(platform);
}

/**
 * Whether `event` is the Opt+T / Alt+T selection translation shortcut.
 * Uses `event.code === "KeyT"` because macOS Option+T produces `"†"` (or a
 * layout-specific character) in `event.key`.
 */
export function isTranslateSelectionShortcut(event: KeyboardEvent): boolean {
	if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
		return false;
	if (event.code !== "KeyT") return false;
	if (isEditableTarget(event.target)) return false;
	return true;
}

/**
 * Whether `event` is the Cmd+B / Cmd+I (Ctrl+B / Ctrl+I off Apple platforms)
 * inline styling shortcut. Uses `event.code` (`KeyB` / `KeyI`) so shortcuts
 * work identically on Cyrillic, Hebrew, Arabic, and Latin keyboard layouts.
 */
export function styleShortcutForEvent(
	event: KeyboardEvent,
): TextStyleKind | null {
	if (event.altKey || event.shiftKey) return null;
	const primaryHeld = isApplePlatform()
		? event.metaKey && !event.ctrlKey
		: event.ctrlKey && !event.metaKey;
	if (!primaryHeld) return null;
	if (isEditableTarget(event.target)) return null;
	if (event.code === "KeyB") return "bold";
	if (event.code === "KeyI") return "italic";
	return null;
}

/** Human-readable platform keycap hint for Bold / Italic buttons. */
export function styleShortcutLabel(style: TextStyleKind): string {
	const prefix = isApplePlatform() ? "⌘" : "Ctrl+";
	return style === "bold" ? `${prefix}B` : `${prefix}I`;
}

function isIgnoredProseElement(node: Node): boolean {
	if (node.nodeType !== Node.ELEMENT_NODE) return false;
	const element = node as Element;
	return (
		element.getAttribute("data-slot") === "explainer-badge" ||
		element.tagName === "RT" ||
		element.tagName === "RP"
	);
}

/** Collects all visible prose Text nodes inside `sentenceEl` (skipping badges and `<rt>`). */
function proseTextNodesOf(sentenceEl: HTMLElement): Text[] {
	const nodes: Text[] = [];
	const visit = (node: Node) => {
		if (isIgnoredProseElement(node)) return;
		if (node.nodeType === Node.TEXT_NODE) {
			nodes.push(node as Text);
			return;
		}
		for (let child = node.firstChild; child; child = child.nextSibling) {
			visit(child);
		}
	};
	visit(sentenceEl);
	return nodes;
}

/** Exact prose text of `sentenceEl`, excluding `<ExplainerBadge>` and `<rt>` chrome. */
export function proseTextOf(sentenceEl: HTMLElement): string {
	return proseTextNodesOf(sentenceEl)
		.map((textNode) => textNode.data)
		.join("");
}

function countProseCharsInNode(node: Node): number {
	if (isIgnoredProseElement(node)) return 0;
	if (node.nodeType === Node.TEXT_NODE) return (node as Text).data.length;
	let total = 0;
	for (let child = node.firstChild; child; child = child.nextSibling) {
		total += countProseCharsInNode(child);
	}
	return total;
}

function measureTargetNodeOffset(node: Node, targetOffset: number): number {
	if (node.nodeType === Node.TEXT_NODE) {
		return Math.max(0, Math.min(targetOffset, (node as Text).data.length));
	}
	const limit = Math.max(0, Math.min(targetOffset, node.childNodes.length));
	let total = 0;
	for (let index = 0; index < limit; index += 1) {
		const child = node.childNodes[index];
		if (child) total += countProseCharsInNode(child);
	}
	return total;
}

/**
 * Character offset of `(targetNode, targetOffset)` inside `sentenceEl`'s prose
 * text (skipping `<ExplainerBadge>` glyphs and `<rt>` furigana so live badges
 * never drift UTF-16 offsets).
 */
export function textOffsetWithin(
	sentenceEl: HTMLElement,
	targetNode: Node,
	targetOffset: number,
	fallback: "start" | "end",
): number {
	const fullLength = proseTextOf(sentenceEl).length;
	if (!sentenceEl.contains(targetNode)) {
		return fallback === "start" ? 0 : fullLength;
	}

	let total = 0;
	let found = false;

	const walk = (node: Node) => {
		if (found) return;
		if (isIgnoredProseElement(node)) {
			if (node === targetNode || node.contains(targetNode)) found = true;
			return;
		}
		if (node === targetNode) {
			total += measureTargetNodeOffset(node, targetOffset);
			found = true;
			return;
		}
		if (node.nodeType === Node.TEXT_NODE) {
			total += (node as Text).data.length;
			return;
		}
		for (let child = node.firstChild; child; child = child.nextSibling) {
			walk(child);
			if (found) return;
		}
	};

	walk(sentenceEl);
	return found ? total : fallback === "start" ? 0 : fullLength;
}

export function resolveProsePoint(
	sentenceEl: HTMLElement,
	targetOffset: number,
	preferNextNodeOnBoundary: boolean,
): { readonly node: Text; readonly offset: number } | null {
	const nodes = proseTextNodesOf(sentenceEl);
	if (nodes.length === 0) return null;
	let remaining = Math.max(0, Math.trunc(targetOffset));
	for (let index = 0; index < nodes.length; index += 1) {
		const node = nodes[index];
		if (!node) continue;
		const len = node.data.length;
		if (
			remaining < len ||
			(remaining === len &&
				(!preferNextNodeOnBoundary || index === nodes.length - 1))
		) {
			return { node, offset: remaining };
		}
		remaining -= len;
	}
	const last = nodes[nodes.length - 1];
	return last ? { node: last, offset: last.data.length } : null;
}

export const escapeAttrValue = (value: string): string =>
	typeof CSS !== "undefined" && typeof CSS.escape === "function"
		? CSS.escape(value)
		: value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
