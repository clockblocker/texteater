import { useAtom } from "@effect/atom-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "lego";
import { type CSSProperties, lazy, type ReactNode, Suspense } from "react";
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

const ResolutionInspector = import.meta.env.DEV
	? lazy(() =>
			import("@/devtools/resolution-inspector").then((module) => ({
				default: module.ResolutionInspector,
			})),
		)
	: null;

const PRODUCTION_VIEWPORT_STYLE = {
	paddingBlockStart: "var(--safe-area-top, 0px)",
	paddingInlineStart: "var(--safe-area-inline-start, 0px)",
	paddingInlineEnd: "var(--safe-area-inline-end, 0px)",
	"--pane-safe-inline-start": "0px",
	"--pane-safe-inline-end": "0px",
} as CSSProperties;

const DEV_VIEWPORT_STYLE = {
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
				className="rounded-full border border-line bg-paper-elevated/95 px-3 py-1 text-xs font-medium text-ink-muted shadow-sm backdrop-blur-xs select-none"
			>
				Offline — showing saved texts
			</p>
		</div>
	);
}

/**
 * One workspace (tf-demo ADR 0003): the Library and Settings are Menu Items
 * on a Pane's Ground line, not shell destinations, and the URL is that
 * Pane's Address (tf-demo ADR 0015). A production build has no sidebar; a
 * development build keeps one for the Playground, which is open exactly when
 * the URL says so, so Back, Forward and reload behave.
 */
function App() {
	if (!import.meta.env.DEV) {
		return (
			<section
				aria-label="Workspace"
				className="relative h-dvh min-h-0 min-w-0 flex-1 bg-paper"
				style={PRODUCTION_VIEWPORT_STYLE}
			>
				<ApplicationWorkspace />
				<OfflinePill />
			</section>
		);
	}
	return (
		<DevelopmentShell
			workspace={
				<section
					aria-label="Workspace"
					className="relative h-dvh min-h-0 min-w-0 flex-1 bg-canvas max-md:h-[calc(100dvh-3rem)]"
					style={DEV_VIEWPORT_STYLE}
				>
					<ApplicationWorkspace />
					<OfflinePill />
				</section>
			}
		/>
	);
}

function DevelopmentShell({ workspace }: { workspace: ReactNode }) {
	const [pathname, navigate] = useAtom(pathnameAtom);
	const playgroundOpen = isPlaygroundPath(pathname);
	const [playgroundEntryKey] = playgroundSegments(pathname);
	return (
		<SidebarProvider open={false}>
			<AppSidebar
				playgroundActive={playgroundOpen}
				onTogglePlayground={() =>
					navigate({
						pathname: playgroundOpen ? "/" : PLAYGROUND_BASE,
					})
				}
				playgroundGroups={
					playgroundOpen
						? PLAYGROUND_GROUPS.map((group) => ({
								key: group.key,
								label: group.label,
								pages: group.entries.map((entry) => ({
									key: entry.key,
									title: entry.title,
									icon: entry.icon,
									active: entry.key === playgroundEntryKey,
									onShow: () =>
										navigate({
											pathname: playgroundPath([
												entry.key,
											]),
										}),
								})),
							}))
						: []
				}
			/>
			<SidebarInset className="min-h-dvh min-w-0 overflow-hidden">
				<header className="flex h-12 shrink-0 items-center border-b px-3 md:hidden">
					<SidebarTrigger />
				</header>
				{playgroundOpen ? <PlaygroundView /> : workspace}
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
