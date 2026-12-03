import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { RestingControls } from "./resting-controls";

beforeAll(() => {
	GlobalRegistrator.register({ url: "http://localhost/" });
});

afterAll(async () => {
	await GlobalRegistrator.unregister();
});

afterEach(() => {
	cleanup();
});

test("RestingControls rests ordinary Card controls while exempting data-deck-interactive buttons", () => {
	const clicks: string[] = [];

	const view = render(
		<RestingControls resting={true}>
			<button
				type="button"
				onClick={() => {
					clicks.push("ordinary");
				}}
			>
				Ordinary link
			</button>
			<button
				type="button"
				data-deck-interactive="true"
				onClick={() => {
					clicks.push("interactive");
				}}
			>
				Speak
			</button>
		</RestingControls>,
	);

	const ordinary = view.getByRole("button", { name: "Ordinary link" });
	const interactive = view.getByRole("button", { name: "Speak" });

	expect(ordinary.getAttribute("tabindex")).toBe("-1");
	expect(interactive.getAttribute("tabindex")).toBeNull();

	fireEvent.click(ordinary);
	fireEvent.click(interactive);

	expect(clicks).toEqual(["interactive"]);
});
