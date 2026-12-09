import * as Atom from "effect/reactivity/Atom";
import * as Schema from "effect/Schema";
import { localStorageAtom } from "@/lib/local-storage-atoms";
import type { Id } from "../../convex/_generated/dataModel";
import type { GrammaticalGender } from "../../shared/grammatical-gender";
import type { WorkspaceSubject } from "./workspace-subject";

export const SIDEBAR_OPEN_STORAGE_KEY =
	"textfresser:workspace-shell:sidebar-open:v1";
export const INSPECTOR_OPEN_STORAGE_KEY =
	"textfresser:workspace-shell:inspector-open:v1";
export const INSPECTOR_TAB_STORAGE_KEY =
	"textfresser:workspace-shell:inspector-tab:v1";
export const INSPECTOR_AUTO_DOCK_STORAGE_KEY =
	"textfresser:workspace-shell:inspector-auto-dock:v1";

const INSPECTOR_TABS = ["note", "notebook", "info"] as const;
export type InspectorTab = (typeof INSPECTOR_TABS)[number];

export type QuickFindMode = "closed" | "global" | "scroll";

/** One in-Scroll Heading published for the Left Sidebar outline & Quick Find. */
export type ScrollHeadingItem = {
	readonly sentenceId: string;
	readonly position: number;
	readonly text: string;
};

/**
 * One encountered occurrence published for the Right Inspector Notebook tab.
 * Only encountered occurrences appear, and `gender` is populated strictly from
 * encountered Segments (preserving noun-presentation non-disclosure rules).
 */
export type ScrollEncounteredWord = {
	readonly attestationId: Id<"attestations">;
	readonly sentenceId: string;
	readonly segmentIndex: number;
	readonly text: string;
	readonly sentenceText?: string;
	readonly gender?: GrammaticalGender;
};

/** Active Ground Scroll metadata published to Sidebar, Inspector & Quick Find. */
export type ActiveScrollInspectorMeta = {
	readonly scrollId: string;
	readonly title: string;
	readonly language?: string;
	readonly originalUrl?: string;
	readonly sentenceCount: number;
	readonly headings: readonly ScrollHeadingItem[];
	readonly encounteredWords: readonly ScrollEncounteredWord[];
};

/** Persisted desktop docked Left Sidebar open state (ADR 0003, 0014). */
export const sidebarOpenAtom = localStorageAtom({
	key: SIDEBAR_OPEN_STORAGE_KEY,
	schema: Schema.Boolean,
	defaultValue: () => true,
});

/** Ephemeral narrow-viewport Left Sidebar slide-over drawer open state. */
export const sidebarDrawerOpenAtom = Atom.make(false).pipe(Atom.keepAlive);

/** Persisted desktop Right Inspector rail open state (ADR 0013, 0014). */
export const inspectorOpenAtom = localStorageAtom({
	key: INSPECTOR_OPEN_STORAGE_KEY,
	schema: Schema.Boolean,
	defaultValue: () => false,
});

/** Persisted active tab inside the desktop Right Inspector rail. */
export const inspectorTabAtom = localStorageAtom({
	key: INSPECTOR_TAB_STORAGE_KEY,
	schema: Schema.Literals(INSPECTOR_TABS),
	defaultValue: (): InspectorTab => "note",
});

/** Persisted preference to auto-dock Note lookups into the desktop Right Inspector. */
export const inspectorAutoDockAtom = localStorageAtom({
	key: INSPECTOR_AUTO_DOCK_STORAGE_KEY,
	schema: Schema.Boolean,
	defaultValue: () => true,
});

/**
 * Local Note inspection stack inside the desktop Right Inspector. Kept outside
 * Compass state so inspecting Notes in the rail never alters ADR 0015 URLs.
 */
export const inspectorSubjectStackAtom = Atom.make<readonly WorkspaceSubject[]>(
	[],
).pipe(Atom.keepAlive);

/** Ephemeral Quick Find (`Cmd/Ctrl+K` global, `Cmd/Ctrl+F` in-text) mode. */
export const quickFindOpenAtom = Atom.make<QuickFindMode>("closed").pipe(
	Atom.keepAlive,
);

/** Active Ground Scroll reading progress in `[0, 1]`, or `null` outside a text. */
export const activeScrollProgressAtom = Atom.make<number | null>(null);

/** Active Ground Scroll outline, encountered words, and info metadata. */
export const activeScrollInspectorAtom =
	Atom.make<ActiveScrollInspectorMeta | null>(null);
