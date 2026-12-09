import { afterEach, describe, expect, test } from "bun:test";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
	DEFAULT_READER_TYPOGRAPHY,
	READER_TYPOGRAPHY_STORAGE_KEY,
	type ReaderTypography,
	readerColumnStyle,
	readerProseClass,
	readerTypographyAtom,
} from "./reader-typography-atoms";

const originalStorage = Reflect.get(globalThis, "localStorage");

afterEach(() => {
	Reflect.set(globalThis, "localStorage", originalStorage);
});

function useStorage(entries: Map<string, string>) {
	Reflect.set(globalThis, "localStorage", {
		getItem: (key: string) => entries.get(key) ?? null,
		setItem: (key: string, value: string) => entries.set(key, value),
		removeItem: (key: string) => entries.delete(key),
	});
}

describe("readerTypographyAtom", () => {
	test("defaults to literary serif with German hyphenation and persists on first read", () => {
		const entries = new Map<string, string>();
		useStorage(entries);

		expect(AtomRegistry.make().get(readerTypographyAtom)).toEqual(
			DEFAULT_READER_TYPOGRAPHY,
		);
		expect(entries.get(READER_TYPOGRAPHY_STORAGE_KEY)).toBe(
			JSON.stringify(DEFAULT_READER_TYPOGRAPHY),
		);
	});

	test("reads a valid stored preference from localStorage", () => {
		const stored: ReaderTypography = {
			fontFamily: "sans",
			fontSize: "lg",
			lineHeight: "relaxed",
			measure: "wide",
			hyphenate: false,
		};
		useStorage(
			new Map([[READER_TYPOGRAPHY_STORAGE_KEY, JSON.stringify(stored)]]),
		);

		expect(AtomRegistry.make().get(readerTypographyAtom)).toEqual(stored);
	});

	test("writes updates as JSON and notifies subscribers", () => {
		const entries = new Map<string, string>();
		useStorage(entries);
		const registry = AtomRegistry.make();
		const heard: ReaderTypography[] = [];
		const unsubscribe = registry.subscribe(readerTypographyAtom, (value) =>
			heard.push(value),
		);

		const next: ReaderTypography = {
			...DEFAULT_READER_TYPOGRAPHY,
			fontSize: "xl",
			measure: "narrow",
		};
		registry.set(readerTypographyAtom, next);
		unsubscribe();

		expect(heard).toEqual([next]);
		expect(entries.get(READER_TYPOGRAPHY_STORAGE_KEY)).toBe(
			JSON.stringify(next),
		);
	});

	test("falls back to default when stored data is malformed or invalid", () => {
		const invalid = JSON.stringify({
			...DEFAULT_READER_TYPOGRAPHY,
			fontFamily: "monospace",
		});
		const entries = new Map([[READER_TYPOGRAPHY_STORAGE_KEY, invalid]]);
		useStorage(entries);

		expect(AtomRegistry.make().get(readerTypographyAtom)).toEqual(
			DEFAULT_READER_TYPOGRAPHY,
		);
		expect(entries.get(READER_TYPOGRAPHY_STORAGE_KEY)).toBe(invalid);
	});

	test("handles disabled Storage without throwing and keeps in-memory writes", () => {
		Reflect.set(globalThis, "localStorage", {
			getItem: () => {
				throw new Error("Storage disabled");
			},
			setItem: () => {
				throw new Error("Storage disabled");
			},
		});
		const registry = AtomRegistry.make();
		const unsubscribe = registry.subscribe(readerTypographyAtom, () => {});
		const next: ReaderTypography = {
			...DEFAULT_READER_TYPOGRAPHY,
			hyphenate: false,
		};

		expect(registry.get(readerTypographyAtom)).toEqual(
			DEFAULT_READER_TYPOGRAPHY,
		);
		registry.set(readerTypographyAtom, next);
		expect(registry.get(readerTypographyAtom)).toEqual(next);
		unsubscribe();
	});
});

describe("readerProseClass & readerColumnStyle", () => {
	test("emits literary serif, hyphenation limits, and distinct mobile sizes without @max-md:text-base", () => {
		const defaultClasses = readerProseClass(DEFAULT_READER_TYPOGRAPHY);
		expect(defaultClasses).toContain("font-serif");
		expect(defaultClasses).toContain(
			"hyphens-auto [hyphenate-limit-chars:8_4_3]",
		);
		expect(defaultClasses).not.toContain("@max-md:text-base");

		const xlSans = readerProseClass({
			fontFamily: "sans",
			fontSize: "xl",
			lineHeight: "relaxed",
			measure: "wide",
			hyphenate: false,
		});
		expect(xlSans).toContain("font-sans");
		expect(xlSans).toContain("text-[1.3125rem]");
		expect(xlSans).toContain("leading-[1.82]");
		expect(xlSans).toContain("hyphens-none");
		expect(xlSans).not.toContain("@max-md:text-base");
	});

	test("maps measure steps onto maxWidth while keeping the responsive pane gutter", () => {
		expect(readerColumnStyle("narrow")).toEqual({
			maxWidth: "38rem",
			paddingInline: "var(--pane-gutter, 1rem)",
		});
		expect(readerColumnStyle("default")).toEqual({
			maxWidth: "var(--container-note)",
			paddingInline: "var(--pane-gutter, 1rem)",
		});
		expect(readerColumnStyle("wide")).toEqual({
			maxWidth: "50rem",
			paddingInline: "var(--pane-gutter, 1rem)",
		});
	});
});
