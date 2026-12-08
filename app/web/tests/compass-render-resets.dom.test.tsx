import "./support/dom";
import { expect, test } from "bun:test";
import { act, fireEvent, render } from "@testing-library/react";
import { useLayoutEffect, useRef } from "react";
import { useFolded } from "../src/presentation/heading";

/*
 * #985's prop-driven fold reset runs during render rather than in an effect:
 * an unwatched Cover's `folded` is false on the render that unwatches it.
 */

/** A Cover's section and its scroller, recording `folded` at every commit. */
function FoldProbe({
	watching,
	commits,
}: {
	watching: boolean;
	commits: { watching: boolean; folded: boolean }[];
}) {
	const section = useRef<HTMLElement>(null);
	const folded = useFolded(section, watching);
	useLayoutEffect(() => {
		commits.push({ watching, folded });
	});
	return (
		<section ref={section}>
			<div data-scroller="" />
		</section>
	);
}

test("an unwatched Cover reports unfolded on the render that unwatches it", () => {
	const commits: { watching: boolean; folded: boolean }[] = [];
	const view = render(<FoldProbe watching commits={commits} />);
	const scroller =
		view.container.querySelector<HTMLElement>("[data-scroller]");
	if (!scroller) throw new Error("The probe renders a scroller.");

	/* happy-dom lays nothing out, so the Body is given its scroll range: a
	   Heading folds only where the Body still scrolls once folded */
	Object.defineProperties(scroller, {
		scrollHeight: { value: 2000 },
		clientHeight: { value: 600 },
	});
	scroller.scrollTop = 100;
	act(() => {
		fireEvent.scroll(scroller);
	});
	expect(commits.at(-1)).toEqual({ watching: true, folded: true });

	commits.length = 0;
	view.rerender(<FoldProbe watching={false} commits={commits} />);
	expect(commits).toEqual([{ watching: false, folded: false }]);
});
