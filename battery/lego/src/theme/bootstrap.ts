export type Theme = "dark" | "light" | "system";
export type ResolvedTheme = Exclude<Theme, "system">;
export type LightThemePreset = "crisp" | "paper";
export type DarkThemePreset = "slate" | "ink";
export type ThemePreset = LightThemePreset | DarkThemePreset;

export const THEME_PRESETS: readonly ThemePreset[] = [
	"crisp",
	"paper",
	"slate",
	"ink",
];
export const DEFAULT_LIGHT_PRESET: LightThemePreset = "crisp";
export const DEFAULT_DARK_PRESET: DarkThemePreset = "slate";

export type ThemeBootstrapOptions = {
	defaultTheme?: Theme;
	defaultLightPreset?: LightThemePreset;
	defaultDarkPreset?: DarkThemePreset;
	storageKey?: string;
};

type ThemePresets = {
	readonly lightPreset?: LightThemePreset;
	readonly darkPreset?: DarkThemePreset;
};

export const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)";
const THEME_VALUES: readonly Theme[] = ["dark", "light", "system"];
const LIGHT_PRESET_VALUES: readonly LightThemePreset[] = ["crisp", "paper"];
const DARK_PRESET_VALUES: readonly DarkThemePreset[] = ["slate", "ink"];

export function lightPresetStorageKey(storageKey: string): string {
	return `${storageKey}:light-preset`;
}

export function darkPresetStorageKey(storageKey: string): string {
	return `${storageKey}:dark-preset`;
}

export function isTheme(value: string | null): value is Theme {
	return value !== null && THEME_VALUES.includes(value as Theme);
}

export function isLightThemePreset(
	value: string | null,
): value is LightThemePreset {
	return (
		value !== null &&
		LIGHT_PRESET_VALUES.includes(value as LightThemePreset)
	);
}

export function isDarkThemePreset(
	value: string | null,
): value is DarkThemePreset {
	return (
		value !== null && DARK_PRESET_VALUES.includes(value as DarkThemePreset)
	);
}

export function getSystemTheme(): ResolvedTheme {
	if (typeof window === "undefined") return "dark";
	return window.matchMedia(COLOR_SCHEME_QUERY).matches ? "dark" : "light";
}

export function resolveTheme(
	theme: Theme,
	systemTheme?: ResolvedTheme,
): ResolvedTheme {
	return theme === "system" ? (systemTheme ?? getSystemTheme()) : theme;
}

export function resolveThemePreset(
	resolvedTheme: ResolvedTheme,
	presets: ThemePresets = {},
): ThemePreset {
	return resolvedTheme === "light"
		? (presets.lightPreset ?? DEFAULT_LIGHT_PRESET)
		: (presets.darkPreset ?? DEFAULT_DARK_PRESET);
}

/** Applies a theme mode and preset without reading or writing persistent storage. */
export function applyTheme(
	theme: Theme,
	presets: ThemePresets = {},
): ResolvedTheme {
	const root = document.documentElement;
	const resolved = resolveTheme(theme);
	const resolvedPreset = resolveThemePreset(resolved, presets);
	root.classList.remove("light", "dark");
	root.classList.add(resolved);
	if (root.dataset) {
		root.dataset.theme = resolvedPreset;
	} else if (typeof root.setAttribute === "function") {
		root.setAttribute("data-theme", resolvedPreset);
	}
	root.style.colorScheme = resolved;
	return resolved;
}

function readStorage(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function writeStorage(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// Storage can be unavailable in privacy modes; the in-memory theme still applies.
	}
}

export function readStoredTheme(storageKey: string): Theme | null {
	const stored = readStorage(storageKey);
	return isTheme(stored) ? stored : null;
}

export function writeStoredTheme(storageKey: string, theme: Theme): void {
	writeStorage(storageKey, theme);
}

export function readStoredLightPreset(
	storageKey: string,
): LightThemePreset | null {
	const stored = readStorage(lightPresetStorageKey(storageKey));
	return isLightThemePreset(stored) ? stored : null;
}

export function writeStoredLightPreset(
	storageKey: string,
	preset: LightThemePreset,
): void {
	writeStorage(lightPresetStorageKey(storageKey), preset);
}

export function readStoredDarkPreset(
	storageKey: string,
): DarkThemePreset | null {
	const stored = readStorage(darkPresetStorageKey(storageKey));
	return isDarkThemePreset(stored) ? stored : null;
}

export function writeStoredDarkPreset(
	storageKey: string,
	preset: DarkThemePreset,
): void {
	writeStorage(darkPresetStorageKey(storageKey), preset);
}

/**
 * Applies the semantic theme and active preset before React mounts so the first
 * paint already carries the right color scheme and palette. Call it from the
 * synchronous browser entry point after importing `lego/styles.css`.
 */
export function initializeTheme({
	defaultTheme = "system",
	defaultLightPreset = DEFAULT_LIGHT_PRESET,
	defaultDarkPreset = DEFAULT_DARK_PRESET,
	storageKey = "theme",
}: ThemeBootstrapOptions = {}): Theme {
	const theme = readStoredTheme(storageKey) ?? defaultTheme;
	const lightPreset = readStoredLightPreset(storageKey) ?? defaultLightPreset;
	const darkPreset = readStoredDarkPreset(storageKey) ?? defaultDarkPreset;
	applyTheme(theme, { lightPreset, darkPreset });
	return theme;
}
