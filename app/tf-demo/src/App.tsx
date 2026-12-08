import { useAtom, useAtomSet } from "@effect/atom-react";
import { SidebarInset, SidebarProvider, SidebarTrigger, useTheme } from "lego";
import { ArrowLeftIcon } from "lucide-react";
import { type CSSProperties, lazy, Suspense, useEffect } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { useOnlineStatus } from "@/lib/offline-reading-cache";
import { pathnameAtom } from "@/playground/pathname-atoms";
import { PLAYGROUND_GROUPS } from "@/playground/playground-registry";
import {
	isPlaygroundPath,
	PLAYGROUND_BASE,
	playgroundPath,
	playgroundSegments,
} from "@/playground/playground-router";
import { PlaygroundView } from "@/playground/playground-view";
import { ApplicationWorkspace } from "@/workspace/application-workspace";
import { shellNavActionsAtom } from "@/workspace/compass/pane-header-meta";

const ResolutionInspector = import.meta.env.DEV
	? lazy(() =>
			import("@/devtools/resolution-inspector").then((module) => ({
				default: module.ResolutionInspector,
			})),
		)
	: null;

const WORKSPACE_VIEWPORT_STYLE = {
	paddingBlockStart: "var(--safe-area-top, 0px)",
	paddingInlineStart: "var(--safe-area-inline-start, 0px)",
	paddingInlineEnd: "var(--safe-area-inline-end, 0px)",
	"--pane-safe-inline-start": "0px",
	"--pane-safe-inline-end": "0px",
} as CSSProperties;

function OfflinePill() {
	const online = useOnlineStatus();
	if (online) return null;
	return (
		<div
			className="pointer-events-none fixed inset-x-0 z-50 flex justify-center"
			style={{
				bottom: "max(0.75rem, calc(var(--safe-area-bottom, 0px) + 0.5rem))",
				paddingInlineStart:
					"max(1rem, var(--safe-area-inline-start, 0px))",
				paddingInlineEnd: "max(1rem, var(--safe-area-inline-end, 0px))",
			}}
		>
			<p
				role="status"
				aria-live="polite"
				data-slot="offline-status"
				className="rounded-full border border-line bg-popover/95 px-3 py-1 text-xs font-medium text-ink-muted shadow-sm backdrop-blur-xs select-none"
			>
				Offline — showing saved texts
			</p>
		</div>
	);
}

/** Publishes theme toggle + (DEV-only) Playground entry to the Pane's unified App Menu. */
function ShellNavActionsSync({
	onOpenPlayground,
}: {
	readonly onOpenPlayground?: () => void;
}) {
	const { theme, setTheme } = useTheme();
	const setShellActions = useAtomSet(shellNavActionsAtom);
	const isDark =
		theme === "dark" ||
		(theme === "system" &&
			typeof window !== "undefined" &&
			window.matchMedia("(prefers-color-scheme: dark)").matches);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs app-shell theme and dev Playground actions into the shared workspace menu atom while mounted
	useEffect(() => {
		setShellActions({
			isDark,
			toggleTheme: () => setTheme(isDark ? "light" : "dark"),
			...(onOpenPlayground ? { openPlayground: onOpenPlayground } : {}),
		});
		return () => setShellActions(null);
	}, [isDark, onOpenPlayground, setShellActions, setTheme]);

	return null;
}

/**
 * One workspace (tf-demo ADR 0003): the Workspace never mounts a shell sidebar
 * or extra mobile header in either development or production builds. In
 * development builds, the Playground is opened from the Pane's unified App Menu
 * (`≡ -> Playground`) and mounts its own sidebar shell only while on `/playground/*`.
 */
function App() {
	if (!import.meta.env.DEV) {
		return (
			<main
				aria-label="Workspace"
				className="relative h-dvh min-h-0 min-w-0 flex-1 bg-paper"
				style={WORKSPACE_VIEWPORT_STYLE}
			>
				<ShellNavActionsSync />
				<ApplicationWorkspace />
				<OfflinePill />
			</main>
		);
	}
	return <DevelopmentApp />;
}

function DevelopmentApp() {
	const [pathname, navigate] = useAtom(pathnameAtom);
	const playgroundOpen = isPlaygroundPath(pathname);

	if (playgroundOpen) {
		return (
			<PlaygroundShell
				pathname={pathname}
				onNavigate={navigate}
				onLeavePlayground={() => navigate({ pathname: "/" })}
			/>
		);
	}

	return (
		<>
			<main
				aria-label="Workspace"
				className="relative h-dvh min-h-0 min-w-0 flex-1 bg-paper"
				style={WORKSPACE_VIEWPORT_STYLE}
			>
				<ShellNavActionsSync
					onOpenPlayground={() =>
						navigate({ pathname: PLAYGROUND_BASE })
					}
				/>
				<ApplicationWorkspace />
				<OfflinePill />
			</main>
			{ResolutionInspector && (
				<Suspense fallback={null}>
					<ResolutionInspector />
				</Suspense>
			)}
		</>
	);
}

function PlaygroundShell({
	pathname,
	onNavigate,
	onLeavePlayground,
}: {
	readonly pathname: string;
	readonly onNavigate: (to: { readonly pathname: string }) => void;
	readonly onLeavePlayground: () => void;
}) {
	const [playgroundEntryKey] = playgroundSegments(pathname);
	return (
		<SidebarProvider open={false}>
			<AppSidebar
				playgroundActive
				onTogglePlayground={onLeavePlayground}
				playgroundGroups={PLAYGROUND_GROUPS.map((group) => ({
					key: group.key,
					label: group.label,
					pages: group.entries.map((entry) => ({
						key: entry.key,
						title: entry.title,
						icon: entry.icon,
						active: entry.key === playgroundEntryKey,
						onShow: () =>
							onNavigate({
								pathname: playgroundPath([entry.key]),
							}),
					})),
				}))}
			/>
			<SidebarInset className="flex h-dvh min-h-0 min-w-0 flex-col overflow-hidden">
				<header className="flex h-9 shrink-0 items-center justify-between border-b border-hairline bg-paper px-2 md:hidden">
					<div className="flex items-center gap-1.5">
						<SidebarTrigger />
						<span className="text-xs font-medium text-ink">
							Playground
						</span>
					</div>
					<button
						type="button"
						onClick={onLeavePlayground}
						className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-ink-muted transition-colors hover:bg-raised hover:text-ink"
					>
						<ArrowLeftIcon
							className="size-3.5 rtl:-scale-x-100"
							aria-hidden="true"
						/>
						<span>App</span>
					</button>
				</header>
				<PlaygroundView />
			</SidebarInset>
			{ResolutionInspector && (
				<Suspense fallback={null}>
					<ResolutionInspector />
				</Suspense>
			)}
		</SidebarProvider>
	);
}

export default App;
