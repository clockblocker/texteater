import "./support/dom";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { RegistryProvider } from "@effect/atom-react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { MotionGlobalConfig } from "motion/react";
import type { Id } from "../convex/_generated/dataModel";
import { SentenceList } from "../src/views/scroll-view";
import type { SentenceView } from "../src/views/timed-transcript-list";

const S1 = "sentence_1" as Id<"sentences">;
const S2 = "sentence_2" as Id<"sentences">;

const originalAudioDescriptor = Object.getOwnPropertyDescriptor(
	globalThis,
	"Audio",
);

class FakeAudio {
	src = "";
	preload = "";
	currentTime = 0;
	ended = false;
	onended: (() => void) | null = null;
	onerror: (() => void) | null = null;
	pauseCalls = 0;
	playCalls = 0;

	play(): Promise<void> {
		this.playCalls += 1;
		return Promise.resolve();
	}

	pause(): void {
		this.pauseCalls += 1;
	}
}

let createdAudios: FakeAudio[] = [];

beforeEach(() => {
	MotionGlobalConfig.skipAnimations = true;
	createdAudios = [];
	Object.defineProperty(globalThis, "Audio", {
		configurable: true,
		value: class TrackedAudio extends FakeAudio {
			constructor() {
				super();
				createdAudios.push(this);
			}
		},
	});
});

afterEach(() => {
	cleanup();
	MotionGlobalConfig.skipAnimations = false;
	if (originalAudioDescriptor) {
		Object.defineProperty(globalThis, "Audio", originalAudioDescriptor);
	} else {
		Reflect.deleteProperty(globalThis, "Audio");
	}
});

const flushMicrotasks = async () => {
	await Promise.resolve();
	await Promise.resolve();
	await Promise.resolve();
};

function makeSentence(
	sentenceId: Id<"sentences">,
	position: number,
	paragraph: number,
	tokens: readonly (readonly [
		"ResolvableText" | "Punctuation" | "Whitespace",
		string,
	])[],
): SentenceView {
	return {
		sentenceId,
		position,
		paragraph,
		language: "de",
		stitchedText: tokens.map(([, text]) => text).join(""),
		segments: tokens.map(([kind, text], index) => ({
			index,
			kind,
			text,
			encountered: false,
		})),
	};
}

describe("Unified prose sentence blocks & punctuation gluing", () => {
	test("prose Scrolls render sentence blocks with a borderless gutter TTS toggle, lift Stop menu, and Space stop", async () => {
		const synthesized: string[] = [];
		const convex = {
			action: (_ref: unknown, args: { text: string }) => {
				synthesized.push(args.text);
				return Promise.resolve({
					kind: "Ready",
					url: `https://example.test/${synthesized.length}.mp3`,
					mimeType: "audio/mpeg",
					cached: false,
				});
			},
		} as unknown as ConvexReactClient;

		const sentences: readonly SentenceView[] = [
			makeSentence(S1, 0, 0, [
				["ResolvableText", "Es"],
				["Whitespace", " "],
				["ResolvableText", "war"],
				["Whitespace", " "],
				["ResolvableText", "einmal"],
				["Punctuation", "."],
			]),
			makeSentence(S2, 1, 0, [
				["Punctuation", "„"],
				["ResolvableText", "Ach"],
				["Punctuation", "“"],
				["Punctuation", ","],
				["Whitespace", " "],
				["ResolvableText", "sagte"],
				["Whitespace", " "],
				["ResolvableText", "der"],
				["Whitespace", " "],
				["ResolvableText", "Hund"],
				["Punctuation", "."],
			]),
		];

		const view = render(
			<RegistryProvider>
				<ConvexProvider client={convex}>
					<SentenceList
						language="de"
						sentences={sentences}
						selectedSegmentKey={null}
						onSegmentClick={async () => {}}
					/>
				</ConvexProvider>
			</RegistryProvider>,
		);

		const article = view.container.querySelector("article");
		expect(article?.getAttribute("data-transcript")).toBe("prose");

		// Legacy inline speaker buttons are completely gone; gutter seek controls have zero OS title tooltip.
		expect(
			view.container.querySelector('[data-slot="tts-sentence-button"]'),
		).toBeNull();
		const rows = view.container.querySelectorAll<HTMLElement>(
			'[data-slot="transcript-cue"]',
		);
		expect(rows).toHaveLength(2);
		for (const proseCell of view.container.querySelectorAll<HTMLElement>(
			'[data-slot="transcript-cue-prose"]',
		)) {
			expect(proseCell.className).not.toContain("--cue-hover-bg");
		}
		const gutterButtons =
			view.container.querySelectorAll<HTMLButtonElement>(
				'[data-slot="sentence-seek-button"]',
			);
		expect(gutterButtons).toHaveLength(2);
		for (const button of gutterButtons) {
			expect(button.hasAttribute("title")).toBeFalse();
		}

		// Clicking gutter button plays generated sentence audio and activates the row equalizer.
		await act(async () => {
			fireEvent.click(gutterButtons[0] as HTMLButtonElement);
			await flushMicrotasks();
		});
		expect(synthesized).toEqual(["Es war einmal."]);
		expect(rows[0]?.getAttribute("data-playback-active")).toBe("true");
		expect(rows[0]?.getAttribute("data-playback-state")).toBe("playing");
		expect(
			rows[0]?.querySelector('[data-slot="playback-equalizer"]'),
		).not.toBeNull();

		// Right-clicking the active prose sentence opens the lift menu with Stop (no timestamp).
		act(() => {
			fireEvent.contextMenu(rows[0] as HTMLElement, {
				clientX: 140,
				clientY: 60,
			});
		});
		const liftPlay = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-play"]',
		);
		expect(liftPlay?.textContent).toBe("Stop");

		// Dismiss lift menu via Escape, then press Space to stop generated audio.
		act(() => {
			fireEvent.keyDown(window, { key: "Escape" });
		});
		act(() => {
			fireEvent.keyDown(window, { key: " ", code: "Space" });
		});
		expect(rows[0]?.getAttribute("data-playback-state")).toBe("idle");
		expect(createdAudios[0]?.pauseCalls).toBeGreaterThanOrEqual(1);
	});

	test("empty-row background click plays sentence TTS and clicking a word stops active sentence audio", async () => {
		const synthesized: string[] = [];
		const wordClicks: string[] = [];
		const convex = {
			action: (_ref: unknown, args: { text: string }) => {
				synthesized.push(args.text);
				return Promise.resolve({
					kind: "Ready",
					url: `https://example.test/${synthesized.length}.mp3`,
					mimeType: "audio/mpeg",
					cached: false,
				});
			},
		} as unknown as ConvexReactClient;

		const sentences: readonly SentenceView[] = [
			makeSentence(S2, 0, 0, [
				["Punctuation", "„"],
				["ResolvableText", "Ach"],
				["Punctuation", "“"],
				["Punctuation", ","],
				["Whitespace", " "],
				["ResolvableText", "sagte"],
				["Whitespace", " "],
				["ResolvableText", "der"],
				["Whitespace", " "],
				["ResolvableText", "Hund"],
				["Punctuation", "."],
			]),
		];

		const view = render(
			<RegistryProvider>
				<ConvexProvider client={convex}>
					<SentenceList
						language="de"
						sentences={sentences}
						selectedSegmentKey={null}
						onSegmentClick={async (sentence, index) => {
							wordClicks.push(`${sentence.sentenceId}:${index}`);
						}}
					/>
				</ConvexProvider>
			</RegistryProvider>,
		);

		const row = view.container.querySelector<HTMLElement>(
			'[data-slot="transcript-cue"]',
		);
		const prose = row?.querySelector<HTMLElement>(
			'[data-slot="transcript-cue-prose"]',
		);
		if (!row || !prose) throw new Error("Missing prose row");

		await act(async () => {
			fireEvent.pointerDown(prose, {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				clientX: 220,
				clientY: 90,
			});
			fireEvent.pointerUp(prose, {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				clientX: 220,
				clientY: 90,
			});
			await flushMicrotasks();
		});
		expect(synthesized).toEqual(["„Ach“, sagte der Hund."]);
		expect(row.getAttribute("data-playback-state")).toBe("playing");

		const achWord = row.querySelector<HTMLButtonElement>(
			'[data-slot="reader-segment"]',
		);
		if (!achWord) throw new Error("Missing word segment");
		await act(async () => {
			fireEvent.click(achWord);
			await flushMicrotasks();
		});
		expect(row.getAttribute("data-playback-state")).toBe("idle");
		expect(wordClicks).toEqual([`${S2}:1`]);
	});

	test("glues opening/closing quotes and commas onto adjacent words, including long German compounds", () => {
		const longCompound = "Donaudampfschifffahrtsgesellschaftskapitän";
		const sentence = makeSentence(S1, 0, 0, [
			["Punctuation", "„"],
			["ResolvableText", "Ach"],
			["Punctuation", "“"],
			["Punctuation", ","],
			["Whitespace", " "],
			["ResolvableText", "totschlagen"],
			["Punctuation", ","],
			["Whitespace", " "],
			["ResolvableText", longCompound],
			["Punctuation", ","],
			["Whitespace", " "],
			["ResolvableText", "Packan"],
			["Punctuation", "?"],
			["Punctuation", "“"],
		]);

		const view = render(
			<RegistryProvider>
				<SentenceList
					language="de"
					sentences={[sentence]}
					selectedSegmentKey={null}
					onSegmentClick={async () => {}}
				/>
			</RegistryProvider>,
		);

		const nowrapGroups = Array.from(
			view.container.querySelectorAll("span.whitespace-nowrap"),
		).map((el) => el.textContent);

		expect(nowrapGroups).toEqual([
			"„Ach“,",
			"totschlagen,",
			`${longCompound},`,
			"Packan?“",
		]);
		expect(
			view.container.querySelectorAll('[data-slot="reader-segment"]'),
		).toHaveLength(4);
	});
});
