/**
 * Scrolls the Sheet's own scroller, and only it, so the Sentence sits in
 * its middle; nothing around the Sheet moves.
 */
export function centerInScroller(sentence: HTMLElement): void {
	const scroller = sentence.closest<HTMLElement>("[data-scroller]");
	if (!scroller) {
		sentence.scrollIntoView({ block: "center", behavior: "auto" });
		return;
	}
	const frame = scroller.getBoundingClientRect();
	const box = sentence.getBoundingClientRect();
	scroller.scrollTop += box.top - frame.top - (frame.height - box.height) / 2;
}
