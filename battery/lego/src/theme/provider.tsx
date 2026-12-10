import * as React from "react";

import {
	applyTheme,
	COLOR_SCHEME_QUERY,
	type DarkThemePreset,
	DEFAULT_DARK_PRESET,
	DEFAULT_LIGHT_PRESET,
	darkPresetStorageKey,
	getSystemTheme,
	isDarkThemePreset,
	isLightThemePreset,
	isTheme,
	type LightThemePreset,
	lightPresetStorageKey,
	type ResolvedTheme,
	readStoredDarkPreset,
	readStoredLightPreset,
	readStoredTheme,
	resolveTheme,
	resolveThemePreset,
	type Theme,
	type ThemePreset,
	writeStoredDarkPreset,
	writeStoredLightPreset,
	writeStoredTheme,
} from "./bootstrap";

type ThemeProviderProps = {
	children: React.ReactNode;
	defaultTheme?: Theme;
	defaultLightPreset?: LightThemePreset;
	defaultDarkPreset?: DarkThemePreset;
	storageKey?: string;
};

type ThemeProviderState = {
	/** Mode: `"light"`, `"dark"`, or `"system"`. */
	theme: Theme;
	setTheme: (theme: Theme) => void;
	/** Resolved light/dark scheme after evaluating `"system"`. */
	resolvedTheme: ResolvedTheme;
	/** Active visual preset (`"crisp" | "paper" | "slate" | "ink"`). */
	preset: ThemePreset;
	/** Resolved visual preset currently applied to `<html>` via `data-theme`. */
	resolvedPreset: ThemePreset;
	/** Preferred light preset used whenever `resolvedTheme` is `"light"`. */
	lightPreset: LightThemePreset;
	/** Preferred dark preset used whenever `resolvedTheme` is `"dark"`. */
	darkPreset: DarkThemePreset;
	/** Selects one of the four presets and switches to its light/dark scheme. */
	setPreset: (preset: ThemePreset) => void;
};

const ThemeProviderContext = React.createContext<
	ThemeProviderState | undefined
>(undefined);

function disableTransitionsTemporarily() {
	const style = document.createElement("style");
	style.appendChild(
		document.createTextNode(
			"*,*::before,*::after{-webkit-transition:none!important;transition:none!important}",
		),
	);
	document.head.appendChild(style);

	let frame1: number | null = null;
	let frame2: number | null = null;

	return {
		restore: () => {
			window.getComputedStyle(document.body);
			frame1 = requestAnimationFrame(() => {
				frame1 = null;
				frame2 = requestAnimationFrame(() => {
					frame2 = null;
					style.remove();
				});
			});
		},
		cancel: () => {
			if (frame1 !== null) {
				cancelAnimationFrame(frame1);
				frame1 = null;
			}
			if (frame2 !== null) {
				cancelAnimationFrame(frame2);
				frame2 = null;
			}
			style.remove();
		},
	};
}

function isEditableTarget(target: EventTarget | null) {
	if (!(target instanceof HTMLElement)) return false;
	if (target.isContentEditable) return true;
	return (
		target.closest("input, textarea, select, [contenteditable='true']") !==
		null
	);
}

/**
 * Owns the persisted theme mode and active reading preset, keeps `<html>`
 * classes and `data-theme` in sync, follows system changes, and toggles
 * between the user's preferred light and dark presets on `d` outside editable
 * targets.
 */
export function ThemeProvider({
	children,
	defaultTheme = "system",
	defaultLightPreset = DEFAULT_LIGHT_PRESET,
	defaultDarkPreset = DEFAULT_DARK_PRESET,
	storageKey = "theme",
}: ThemeProviderProps) {
	const [theme, setThemeState] = React.useState<Theme>(
		() => readStoredTheme(storageKey) ?? defaultTheme,
	);
	const [lightPreset, setLightPresetState] = React.useState<LightThemePreset>(
		() => readStoredLightPreset(storageKey) ?? defaultLightPreset,
	);
	const [darkPreset, setDarkPresetState] = React.useState<DarkThemePreset>(
		() => readStoredDarkPreset(storageKey) ?? defaultDarkPreset,
	);
	const [systemTheme, setSystemTheme] = React.useState<ResolvedTheme>(() =>
		getSystemTheme(),
	);

	const setTheme = React.useCallback(
		(nextTheme: Theme) => {
			writeStoredTheme(storageKey, nextTheme);
			setThemeState(nextTheme);
		},
		[storageKey],
	);

	const setPreset = React.useCallback(
		(nextPreset: ThemePreset) => {
			if (isLightThemePreset(nextPreset)) {
				writeStoredLightPreset(storageKey, nextPreset);
				writeStoredTheme(storageKey, "light");
				setLightPresetState(nextPreset);
				setThemeState("light");
				return;
			}
			writeStoredDarkPreset(storageKey, nextPreset);
			writeStoredTheme(storageKey, "dark");
			setDarkPresetState(nextPreset);
			setThemeState("dark");
		},
		[storageKey],
	);

	const didMountRef = React.useRef(false);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs <html> theme classes/data-theme and prefers-color-scheme listener
	React.useEffect(() => {
		let cancelTransitionDisable: (() => void) | undefined;
		const presets = { lightPreset, darkPreset };
		if (didMountRef.current) {
			const transitionGuard = disableTransitionsTemporarily();
			applyTheme(theme, presets);
			transitionGuard.restore();
			cancelTransitionDisable = transitionGuard.cancel;
		} else {
			didMountRef.current = true;
			applyTheme(theme, presets);
		}

		if (theme !== "system") {
			return cancelTransitionDisable;
		}
		const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY);
		const handleChange = () => {
			setSystemTheme(getSystemTheme());
			applyTheme("system", presets);
		};
		mediaQuery.addEventListener("change", handleChange);
		return () => {
			cancelTransitionDisable?.();
			mediaQuery.removeEventListener("change", handleChange);
		};
	}, [darkPreset, lightPreset, theme]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes to global window keydown for the d theme shortcut
	React.useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.repeat) return;
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (isEditableTarget(event.target)) return;
			if (event.key.toLowerCase() !== "d") return;

			setThemeState((currentTheme) => {
				const nextTheme: Theme =
					currentTheme === "dark"
						? "light"
						: currentTheme === "light"
							? "dark"
							: getSystemTheme() === "dark"
								? "light"
								: "dark";
				writeStoredTheme(storageKey, nextTheme);
				return nextTheme;
			});
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [storageKey]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes to cross-tab localStorage storage events
	React.useEffect(() => {
		const lightKey = lightPresetStorageKey(storageKey);
		const darkKey = darkPresetStorageKey(storageKey);
		const handleStorageChange = (event: StorageEvent) => {
			if (event.storageArea !== localStorage) return;
			if (event.key === storageKey) {
				setThemeState(
					isTheme(event.newValue) ? event.newValue : defaultTheme,
				);
				return;
			}
			if (event.key === lightKey) {
				setLightPresetState(
					isLightThemePreset(event.newValue)
						? event.newValue
						: defaultLightPreset,
				);
				return;
			}
			if (event.key === darkKey) {
				setDarkPresetState(
					isDarkThemePreset(event.newValue)
						? event.newValue
						: defaultDarkPreset,
				);
			}
		};

		window.addEventListener("storage", handleStorageChange);
		return () => window.removeEventListener("storage", handleStorageChange);
	}, [defaultDarkPreset, defaultLightPreset, defaultTheme, storageKey]);

	const resolvedTheme = resolveTheme(theme, systemTheme);
	const resolvedPreset = resolveThemePreset(resolvedTheme, {
		lightPreset,
		darkPreset,
	});

	const value = React.useMemo<ThemeProviderState>(
		() => ({
			theme,
			setTheme,
			resolvedTheme,
			preset: resolvedPreset,
			resolvedPreset,
			lightPreset,
			darkPreset,
			setPreset,
		}),
		[
			darkPreset,
			lightPreset,
			resolvedPreset,
			resolvedTheme,
			setPreset,
			setTheme,
			theme,
		],
	);

	return (
		<ThemeProviderContext.Provider value={value}>
			{children}
		</ThemeProviderContext.Provider>
	);
}

export function useOptionalTheme(): ThemeProviderState | null {
	return React.useContext(ThemeProviderContext) ?? null;
}

export function useTheme(): ThemeProviderState {
	const context = React.useContext(ThemeProviderContext);
	if (context === undefined) {
		throw new Error("useTheme must be used within a ThemeProvider");
	}
	return context;
}
