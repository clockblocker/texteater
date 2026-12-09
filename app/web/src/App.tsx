import { useAtomSet } from "@effect/atom-react";
import { useTheme } from "lego";
import { type CSSProperties, lazy, Suspense, useEffect } from "react";
import { AuthGate } from "@/components/auth-gate";
import { useOnlineStatus } from "@/lib/offline-reading-cache";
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

/** Publishes theme toggle to the Pane's unified App Menu. */
function ShellNavActionsSync() {
	const { theme, setTheme } = useTheme();
	const setShellActions = useAtomSet(shellNavActionsAtom);
	const isDark =
		theme === "dark" ||
		(theme === "system" &&
			typeof window !== "undefined" &&
			window.matchMedia("(prefers-color-scheme: dark)").matches);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs app-shell theme action into the shared workspace menu atom while mounted
	useEffect(() => {
		setShellActions({
			isDark,
			toggleTheme: () => setTheme(isDark ? "light" : "dark"),
		});
		return () => setShellActions(null);
	}, [isDark, setShellActions, setTheme]);

	return null;
}

/**
 * One workspace (ADR 0003): the Workspace owns all navigation without a shell
 * sidebar or extra mobile header in either development or production builds.
 */
function App() {
	return (
		<>
			<main
				aria-label="Workspace"
				className="relative h-dvh min-h-0 min-w-0 flex-1 bg-paper"
				style={WORKSPACE_VIEWPORT_STYLE}
			>
				<AuthGate>
					<ShellNavActionsSync />
					<ApplicationWorkspace />
					<OfflinePill />
				</AuthGate>
			</main>
			{ResolutionInspector ? (
				<Suspense fallback={null}>
					<ResolutionInspector />
				</Suspense>
			) : null}
		</>
	);
}

export default App;
