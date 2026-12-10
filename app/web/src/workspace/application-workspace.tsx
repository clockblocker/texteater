import { RegistryContext } from "@effect/atom-react";
import {
	BAR_REM,
	groundOf,
	type NavigationTarget,
	type PaneNode,
	panesOf,
	planNavigation,
	restingCards,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { MotionConfig } from "motion/react";
import {
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useMotionPreference } from "@/lib/motion-preference";
import { LensesHomeView } from "@/views/lenses/lenses-home-view";
import { LibraryView } from "@/views/library-view";
import { SettingsView } from "@/views/settings-view";
import { Compass } from "@/workspace/compass/compass";
import { topSheetOf } from "@/workspace/compass/sheets";
import type { MenuItemView } from "@/workspace/compass/subject";
import { useCompassWorkspace } from "@/workspace/compass/use-compass-workspace";
import {
	initialWorkspace,
	LENSES,
	LIBRARY,
	MENU,
	SETTINGS,
} from "./application-menu";
import { applicationRenderer } from "./application-renderer";
import { ClipperHandoff } from "./clipper-handoff";
import { connectWorkspaceHistory } from "./connect-workspace-history";
import { QuickFindDialog } from "./quick-find-dialog";
import { addressedPane, isSameSheet } from "./workspace-address";
import { applicationWorkspaceAtom } from "./workspace-atoms";
import {
	WorkspaceControllerProvider,
	type WorkspaceInteraction,
	WorkspaceInteractionProvider,
} from "./workspace-controller";
import {
	isDesktopInspectorViewport,
	WorkspaceInspector,
} from "./workspace-inspector";
import {
	activeScrollInspectorAtom,
	inspectorOpenAtom,
	inspectorSubjectStackAtom,
	inspectorTabAtom,
	quickFindOpenAtom,
	sidebarDrawerOpenAtom,
	sidebarOpenAtom,
} from "./workspace-shell-atoms";
import {
	isDesktopSidebarViewport,
	WorkspaceSidebar,
} from "./workspace-sidebar";
import {
	type WorkspaceSubject,
	workspaceSubjectFor,
	workspaceSubjectKey,
} from "./workspace-subject";

/**
 * tf-demo's workspace: the Compass over the application's Subjects framed by
 * the collapsible Left Sidebar, optional Desktop Right Inspector, and Quick
 * Find dialog. Every Pane's Ground walks its line; a Rooted Pane's runs
 * Menu › Library › Section › … › Text, and Settings is the Menu Item beside
 * the Library (tf-demo ADR 0008). The URL is the Pane's Address, and the
 * browser's Back and Forward walk its Sheet Stack (tf-demo ADR 0015).
 */

/** Whether the workspace is still where it starts. */
function atStart(state: WorkspaceState<WorkspaceSubject>): boolean {
	const panes = panesOf(state.layout);
	const pane = panes[0];
	if (panes.length !== 1 || !pane || pane.covers.length) return false;
	const ground = groundOf(pane);
	return (
		pane.line.length === 2 &&
		ground.kind === "MenuItem" &&
		ground.item === LIBRARY &&
		ground.deck === null
	);
}

function isEditableTarget(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false;
	if (target.isContentEditable) return true;
	return (
		target.closest("input, textarea, select, [contenteditable='true']") !==
		null
	);
}

function frontDeckSubjectOf(
	state: WorkspaceState<WorkspaceSubject>,
	pane: PaneNode<WorkspaceSubject> | null,
): WorkspaceSubject | null {
	if (!pane) return null;
	const deck = topSheetOf(pane).deck;
	if (!deck) return null;
	const resting = restingCards(state.layout, deck);
	if (resting.length === 0) return null;
	const front =
		resting.find((card) => card.id === deck.frontId) ?? resting[0] ?? null;
	return front?.subject ?? null;
}

function handleModShortcut(
	event: KeyboardEvent,
	registry: AtomRegistry.AtomRegistry,
	isReadingText: boolean,
): boolean {
	if (event.altKey || event.shiftKey) return false;
	const lower = event.key.toLowerCase();
	if (lower === "k") {
		event.preventDefault();
		const current = registry.get(quickFindOpenAtom);
		registry.set(
			quickFindOpenAtom,
			current === "global" ? "closed" : "global",
		);
		return true;
	}
	const inReading =
		isReadingText || registry.get(activeScrollInspectorAtom) !== null;
	if (lower === "f" && inReading) {
		event.preventDefault();
		registry.set(quickFindOpenAtom, "scroll");
		return true;
	}
	return false;
}

function handleRailShortcut(
	event: KeyboardEvent,
	registry: AtomRegistry.AtomRegistry,
): void {
	if (event.altKey) return;
	if (event.key === "[") {
		event.preventDefault();
		if (isDesktopSidebarViewport()) {
			registry.set(sidebarOpenAtom, !registry.get(sidebarOpenAtom));
			return;
		}
		registry.set(
			sidebarDrawerOpenAtom,
			!registry.get(sidebarDrawerOpenAtom),
		);
		return;
	}
	if (event.key === "]" && isDesktopInspectorViewport()) {
		event.preventDefault();
		registry.set(inspectorOpenAtom, !registry.get(inspectorOpenAtom));
	}
}

function useShellShortcuts(
	registry: AtomRegistry.AtomRegistry,
	isReadingTextRef: { readonly current: boolean },
): void {
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes window keydown listener for workspace shell shortcuts while mounted
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.defaultPrevented || event.repeat) return;
			if (isEditableTarget(event.target)) return;
			if (event.metaKey || event.ctrlKey) {
				handleModShortcut(event, registry, isReadingTextRef.current);
				return;
			}
			handleRailShortcut(event, registry);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [registry, isReadingTextRef]);
}

export function ApplicationWorkspace() {
	const workspace = useCompassWorkspace(applicationWorkspaceAtom);
	const { preference } = useMotionPreference();
	/**
	 * A fresh Compass after starting over, so no gesture outlives its
	 * workspace. The workspace atom lives above this key and is reset, not
	 * remounted.
	 */
	const [run, setRun] = useState(0);
	const registry = useContext(RegistryContext);
	const cancelGesture = useRef<(() => void) | null>(null);
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- keeps browser history synchronized with the workspace sheet stack while mounted
	useEffect(
		() =>
			connectWorkspaceHistory(registry, () => cancelGesture.current?.()),
		[registry],
	);
	const { state } = workspace;
	const latestWorkspace = useRef(workspace);
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- keeps latest workspace handle in a ref for stable callbacks
	useLayoutEffect(() => {
		latestWorkspace.current = workspace;
	});

	const pane = addressedPane(state);
	const ground = pane ? groundOf(pane) : null;
	const menuItemRung = pane?.line[1];
	const activeMenuItem =
		menuItemRung?.kind === "MenuItem" ? menuItemRung.item : null;
	const isAtMenuItemRoot =
		pane !== null &&
		pane.line.length === 2 &&
		pane.covers.length === 0 &&
		ground?.kind === "MenuItem";
	const activeGroundSubject =
		ground?.kind === "Sheet" ? ground.presentation.subject : null;
	const activeGroundSubjectKey = activeGroundSubject
		? workspaceSubjectKey(activeGroundSubject)
		: null;
	const activeLineSubjectKeys = useMemo(() => {
		const keys = new Set<string>();
		if (!pane) return keys;
		for (const rung of pane.line) {
			if (rung.kind === "Sheet") {
				keys.add(workspaceSubjectKey(rung.presentation.subject));
			}
		}
		return keys;
	}, [pane]);
	const mirroredDeckSubject = frontDeckSubjectOf(state, pane);

	const isReadingTextRef = useRef(activeGroundSubject?.kind === "Scroll");
	isReadingTextRef.current = activeGroundSubject?.kind === "Scroll";
	useShellShortcuts(registry, isReadingTextRef);

	const applyNavigation = useCallback(
		(target: NavigationTarget<WorkspaceSubject>) => {
			const current = latestWorkspace.current.current();
			if (current.held) {
				cancelGesture.current?.();
			}
			const unheld = current.held
				? workspaceReducer(current, { type: "CancelGesture" })
				: current;
			const targetPane = addressedPane(unheld);
			if (!targetPane) return;
			const commands = planNavigation(
				unheld,
				targetPane.id,
				target,
				isSameSheet,
			);
			if (commands.length === 0) return;
			const next = commands.reduce(
				workspaceReducer<WorkspaceSubject>,
				unheld,
			);
			if (next !== current) {
				latestWorkspace.current.reset(next);
			}
		},
		[],
	);

	const selectMenuItem = useCallback(
		(item: string) => {
			applyNavigation({
				line: [{ kind: "Menu" }, { kind: "MenuItem", item }],
				covers: [],
			});
		},
		[applyNavigation],
	);

	const openSubjectAsCover = useCallback((subject: WorkspaceSubject) => {
		const current = latestWorkspace.current.current();
		const targetPane = addressedPane(current);
		if (!targetPane) return;
		latestWorkspace.current.dispatch({
			type: "FollowLink",
			paneId: targetPane.id,
			subject,
		});
	}, []);

	const navigateToSubject = useCallback(
		(subject: WorkspaceSubject) => {
			if (subject.kind === "Guide") {
				openSubjectAsCover(subject);
				return;
			}
			applyNavigation({
				line: [
					{ kind: "Menu" },
					{ kind: "MenuItem", item: LIBRARY },
					{ kind: "Sheet", sheet: { subject } },
				],
				covers: [],
			});
		},
		[applyNavigation, openSubjectAsCover],
	);

	const dockCoverToInspector = useCallback(
		(_paneId: string, sheetId: string, subject: WorkspaceSubject) => {
			const stack = registry.get(inspectorSubjectStackAtom);
			const top = stack.at(-1);
			const nextStack =
				top && workspaceSubjectKey(top) === workspaceSubjectKey(subject)
					? stack
					: [...stack, subject];
			registry.set(inspectorSubjectStackAtom, nextStack);
			registry.set(inspectorTabAtom, "note");
			registry.set(inspectorOpenAtom, true);
			latestWorkspace.current.dispatch({ type: "GoBack", sheetId });
		},
		[registry],
	);

	const canCloseAllSheets = !atStart(state);
	const closeAllSheets = useCallback(() => {
		/* the counter runs on, so no new Presentation takes the id of
		   one the browser's history still names */
		const fresh = initialWorkspace();
		latestWorkspace.current.reset({
			...fresh,
			nextId: Math.max(
				fresh.nextId,
				latestWorkspace.current.current().nextId,
			),
		});
		setRun((value) => value + 1);
	}, []);
	const controller = useMemo(
		() => ({ canCloseAllSheets, closeAllSheets }),
		[canCloseAllSheets, closeAllSheets],
	);
	const renderWorkspaceMenuItem = useCallback(
		(item: string, view: MenuItemView<WorkspaceSubject>) => (
			<MenuItemRung>
				{item === SETTINGS ? (
					<SettingsView />
				) : item === LENSES ? (
					<LensesRung onOpenCover={openSubjectAsCover} />
				) : (
					<LibraryRung view={view} />
				)}
			</MenuItemRung>
		),
		[openSubjectAsCover],
	);
	return (
		<MotionConfig
			reducedMotion={preference === "ignore" ? "never" : "user"}
		>
			<WorkspaceControllerProvider controller={controller}>
				<div className="flex h-full min-h-0 min-w-0 overflow-hidden bg-paper">
					<WorkspaceSidebar
						activeMenuItem={activeMenuItem}
						isAtMenuItemRoot={isAtMenuItemRoot}
						activeGroundSubjectKey={activeGroundSubjectKey}
						activeLineSubjectKeys={activeLineSubjectKeys}
						onSelectMenuItem={selectMenuItem}
						onNavigate={navigateToSubject}
					/>
					<div className="relative min-h-0 min-w-0 flex-1">
						<Compass
							key={run}
							workspace={workspace}
							renderer={applicationRenderer}
							menu={MENU}
							renderMenuItem={renderWorkspaceMenuItem}
							cancelGestureRef={cancelGesture}
							onDockCover={dockCoverToInspector}
						/>
					</div>
					<WorkspaceInspector
						mirroredDeckSubject={mirroredDeckSubject}
						onOpenCover={openSubjectAsCover}
					/>
				</div>
				<QuickFindDialog
					onSelectMenuItem={selectMenuItem}
					onNavigate={navigateToSubject}
					onOpenCover={openSubjectAsCover}
				/>
				<ClipperHandoff cancelGestureRef={cancelGesture} />
			</WorkspaceControllerProvider>
		</MotionConfig>
	);
}

/** A Menu Item's rung fills its Pane under the Pane bar and scrolls. */
function MenuItemRung({ children }: { children: ReactNode }) {
	return (
		<div
			className="flex h-full min-h-0 flex-col"
			style={{ paddingTop: `${BAR_REM.toString()}rem` }}
		>
			<div
				data-scroller=""
				className="flex min-h-0 flex-1 flex-col overflow-y-auto"
			>
				{children}
			</div>
		</div>
	);
}

/**
 * The Library's selection is the Ground's: a Section or a Text picked
 * there, or a Text added, is its content.
 */
function LibraryRung({ view }: { view: MenuItemView<WorkspaceSubject> }) {
	const latest = useRef(view);
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- keeps latest menu item view handle in a ref for stable interaction callbacks
	useLayoutEffect(() => {
		latest.current = view;
	});
	const interaction = useMemo<WorkspaceInteraction>(
		() => ({
			follow: (target) => {
				if (target.kind === "Scroll" || target.kind === "Section")
					latest.current.select(workspaceSubjectFor(target));
			},
			presentCards: () => {},
		}),
		[],
	);
	return (
		<WorkspaceInteractionProvider interaction={interaction}>
			<LibraryView />
		</WorkspaceInteractionProvider>
	);
}

/** Lenses catalog rung: opening any Lens pushes it as a Cover so Back returns to the catalog. */
function LensesRung({
	onOpenCover,
}: {
	readonly onOpenCover: (subject: WorkspaceSubject) => void;
}) {
	const interaction = useMemo<WorkspaceInteraction>(
		() => ({
			follow: (target, presentationContext) =>
				onOpenCover(workspaceSubjectFor(target, presentationContext)),
			presentCards: () => {},
		}),
		[onOpenCover],
	);
	return (
		<WorkspaceInteractionProvider interaction={interaction}>
			<LensesHomeView />
		</WorkspaceInteractionProvider>
	);
}
