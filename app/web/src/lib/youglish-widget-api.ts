import type { ThemePreset } from "lego";

export const YOUGLISH_WIDGET_SCRIPT_URL =
	"https://youglish.com/public/emb/widget.js";

/**
 * Compact YouGlish widget component bitmask:
 * Caption (8) + Speed controls (16) + Control buttons (64).
 */
export const YOUGLISH_WIDGET_COMPONENTS = 8 | 16 | 64;

export const YOUGLISH_ERROR_CODES = {
	PLAYER: 1,
	OUTDATED_BROWSER: 2,
	TIMEOUT: 3,
	GENERIC: 4,
} as const;

export type YouglishFetchDoneEvent = {
	readonly query?: string;
	readonly lang?: string;
	readonly accent?: string;
	readonly totalResult?: number;
};

export type YouglishVideoChangeEvent = {
	readonly video?: string;
	readonly trackNumber?: number;
};

export type YouglishErrorEvent = {
	readonly code?: number;
};

export type YouglishThemeColors = {
	readonly backgroundColor: string;
	readonly panelsBackgroundColor: string;
	readonly titleColor: string;
	readonly captionColor: string;
	readonly textColor: string;
	readonly linkColor: string;
	readonly markerColor: string;
	readonly queryColor: string;
	readonly keywordColor: string;
};

export type YouglishWidgetOptions = {
	readonly backgroundColor?: string;
	readonly panelsBackgroundColor?: string;
	readonly titleColor?: string;
	readonly captionColor?: string;
	readonly textColor?: string;
	readonly linkColor?: string;
	readonly markerColor?: string;
	readonly queryColor?: string;
	readonly keywordColor?: string;
	readonly width?: number;
	readonly height?: number;
	readonly autoStart?: 0 | 1;
	readonly components?: number;
	readonly captionSize?: number;
	readonly restrictionMode?: 0 | 1;
	readonly videoQuality?: "default" | "small" | "medium" | "highres";
	readonly events?: {
		readonly onFetchDone?: (event: YouglishFetchDoneEvent) => void;
		readonly onVideoChange?: (event: YouglishVideoChangeEvent) => void;
		readonly onPlayerReady?: () => void;
		readonly onError?: (event: YouglishErrorEvent) => void;
	};
};

export type YouglishWidgetInstance = {
	fetch: (query: string, lang: string, accent?: string) => void;
	play: () => void;
	pause: () => void;
	replay: () => void;
	next: () => void;
	previous: () => void;
	close: () => void;
};

export type YouglishWidgetConstructor = new (
	element: HTMLElement | string,
	options?: YouglishWidgetOptions,
) => YouglishWidgetInstance;

type YouglishWindow = Window & {
	YG?: {
		readonly Widget?: YouglishWidgetConstructor;
	};
	onYouglishAPIReady?: () => void;
};

const LOAD_TIMEOUT_MS = 12_000;

let widgetApiPromise: Promise<YouglishWidgetConstructor> | null = null;

/** Lazily loads the official YouGlish embed widget script once per page. */
export function loadYouglishWidgetApi(): Promise<YouglishWidgetConstructor> {
	const win = window as YouglishWindow;
	if (win.YG?.Widget) {
		return Promise.resolve(win.YG.Widget);
	}
	if (widgetApiPromise) return widgetApiPromise;

	widgetApiPromise = new Promise<YouglishWidgetConstructor>(
		(resolve, reject) => {
			const previousReady = win.onYouglishAPIReady;
			const timeout = window.setTimeout(() => {
				widgetApiPromise = null;
				reject(new Error("Timed out loading YouGlish."));
			}, LOAD_TIMEOUT_MS);

			win.onYouglishAPIReady = () => {
				previousReady?.();
				window.clearTimeout(timeout);
				const WidgetCtor = (window as YouglishWindow).YG?.Widget;
				if (WidgetCtor) {
					resolve(WidgetCtor);
				} else {
					widgetApiPromise = null;
					reject(
						new Error("YouGlish widget API did not initialize."),
					);
				}
			};

			const existing = document.querySelector<HTMLScriptElement>(
				`script[src="${YOUGLISH_WIDGET_SCRIPT_URL}"]`,
			);
			if (existing && existing.dataset.failed === "true") {
				existing.remove();
			}

			if (
				!document.querySelector<HTMLScriptElement>(
					`script[src="${YOUGLISH_WIDGET_SCRIPT_URL}"]`,
				)
			) {
				const script = document.createElement("script");
				script.src = YOUGLISH_WIDGET_SCRIPT_URL;
				script.async = true;
				script.charset = "utf-8";
				script.onerror = () => {
					script.dataset.failed = "true";
					window.clearTimeout(timeout);
					widgetApiPromise = null;
					reject(new Error("Could not load the YouGlish widget."));
				};
				document.head.appendChild(script);
			}
		},
	);

	return widgetApiPromise;
}

/** Resets the cached script-loader promise for unit tests. */
export function resetYouglishWidgetApiLoaderForTests(): void {
	widgetApiPromise = null;
}

const YOUGLISH_THEME_PALETTES: Readonly<
	Record<ThemePreset, YouglishThemeColors>
> = {
	slate: {
		backgroundColor: "#272d32",
		panelsBackgroundColor: "#1d2327",
		titleColor: "#e5eaee",
		captionColor: "#e5eaee",
		textColor: "#9ea6ac",
		linkColor: "#6aacf4",
		markerColor: "#514019",
		queryColor: "#e8b45e",
		keywordColor: "#e8b45e",
	},
	ink: {
		backgroundColor: "#23211f",
		panelsBackgroundColor: "#191715",
		titleColor: "#e4e0d9",
		captionColor: "#e4e0d9",
		textColor: "#9f9b93",
		linkColor: "#6db1f0",
		markerColor: "#493810",
		queryColor: "#ebb75b",
		keywordColor: "#ebb75b",
	},
	crisp: {
		backgroundColor: "#ffffff",
		panelsBackgroundColor: "#f4f6f7",
		titleColor: "#1b2025",
		captionColor: "#1b2025",
		textColor: "#636a71",
		linkColor: "#1063c2",
		markerColor: "#ffe5a2",
		queryColor: "#985800",
		keywordColor: "#985800",
	},
	paper: {
		backgroundColor: "#fcf9f2",
		panelsBackgroundColor: "#efe8db",
		titleColor: "#2c251c",
		captionColor: "#2c251c",
		textColor: "#6c6358",
		linkColor: "#005b9f",
		markerColor: "#ffdc93",
		queryColor: "#985800",
		keywordColor: "#985800",
	},
};

function isThemePreset(value: string | null): value is ThemePreset {
	return (
		value === "slate" ||
		value === "ink" ||
		value === "crisp" ||
		value === "paper"
	);
}

/** Reads the active Lego visual preset from `<html data-theme>` safely. */
export function readActiveThemePreset(): ThemePreset {
	if (typeof document !== "undefined") {
		const attr = document.documentElement.getAttribute("data-theme");
		if (isThemePreset(attr)) return attr;
		if (document.documentElement.classList.contains("light")) {
			return "crisp";
		}
		if (document.documentElement.classList.contains("dark")) {
			return "slate";
		}
	}
	if (
		typeof window !== "undefined" &&
		typeof window.matchMedia === "function" &&
		window.matchMedia("(prefers-color-scheme: light)").matches
	) {
		return "crisp";
	}
	return "slate";
}

/** Hex palette tuned to match Textfresser's four Lego theme presets. */
export function youglishThemeColorsFor(
	preset: ThemePreset,
): YouglishThemeColors {
	return YOUGLISH_THEME_PALETTES[preset];
}

export function youglishErrorMessage(code: number | undefined): string {
	switch (code) {
		case YOUGLISH_ERROR_CODES.TIMEOUT:
			return "YouGlish took too long to respond.";
		case YOUGLISH_ERROR_CODES.OUTDATED_BROWSER:
			return "This browser does not support the YouGlish embed.";
		case YOUGLISH_ERROR_CODES.PLAYER:
			return "YouGlish could not play this clip right now.";
		default:
			return "YouGlish could not load right now.";
	}
}
