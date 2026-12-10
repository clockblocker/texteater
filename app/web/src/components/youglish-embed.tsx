import {
	ArrowUpRightIcon,
	Loader2Icon,
	RotateCwIcon,
	XIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
	loadYouglishWidgetApi,
	readActiveThemePreset,
	YOUGLISH_WIDGET_COMPONENTS,
	type YouglishWidgetInstance,
	youglishErrorMessage,
	youglishThemeColorsFor,
} from "@/lib/youglish-widget-api";

/** Neutralizes YouGlish widget.js inline white chrome right after synchronous `outerHTML` mount. */
function blendYouglishChrome(host: HTMLElement): void {
	const container = host.querySelector<HTMLElement>(".ygContainer");
	if (container) {
		container.style.backgroundColor = "transparent";
		container.style.zIndex = "auto";
	}
	const progress = host.querySelector<HTMLElement>(".ygProgress");
	if (progress) {
		progress.style.display = "none";
	}
}

type EmbedState =
	| { readonly status: "loading" }
	| {
			readonly status: "ready";
			readonly trackNumber: number;
			readonly totalResult: number;
	  }
	| { readonly status: "empty" }
	| { readonly status: "error"; readonly message: string };

/**
 * Free YouGlish inline embed backed by `https://youglish.com/public/emb/widget.js`.
 *
 * Mounts the widget inside an imperative child node because YouGlish's script
 * replaces the target element via `outerHTML`, which would otherwise break
 * React's DOM reconciliation on unmount or re-render.
 */
export function YouglishEmbed({
	query,
	languageName,
	externalHref,
	onClose,
}: {
	readonly query: string;
	readonly languageName: string;
	readonly externalHref: string;
	readonly onClose: () => void;
}) {
	const rawId = useId();
	const hostRef = useRef<HTMLDivElement | null>(null);
	const [retryNonce, setRetryNonce] = useState(0);
	const [state, setState] = useState<EmbedState>({ status: "loading" });

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- drives imperative YouGlish DOM widget lifecycle and bridges its postMessage callbacks into render state
	useEffect(() => {
		const host = hostRef.current;
		if (!host) return;

		let disposed = false;
		let widget: YouglishWidgetInstance | null = null;
		const safeId = `yg-widget-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}-${retryNonce}`;

		setState({ status: "loading" });
		host.innerHTML = "";

		const cleanupWidget = () => {
			if (widget) {
				try {
					widget.close();
				} catch {
					// Ignore errors if YouGlish already tore down or React detached the DOM node.
				}
			}
			widget = null;
			host.innerHTML = "";
		};

		void loadYouglishWidgetApi()
			.then((WidgetCtor) => {
				if (disposed) return;

				const target = document.createElement("div");
				target.id = safeId;
				host.innerHTML = "";
				host.appendChild(target);

				const palette = youglishThemeColorsFor(readActiveThemePreset());

				widget = new WidgetCtor(safeId, {
					...palette,
					autoStart: 1,
					components: YOUGLISH_WIDGET_COMPONENTS,
					captionSize: 22,
					events: {
						onFetchDone: (event) => {
							if (disposed) return;
							const total = Number(event.totalResult ?? 0);
							if (total <= 0) {
								cleanupWidget();
								setState({ status: "empty" });
								return;
							}
							setState((prev) => ({
								status: "ready",
								trackNumber:
									prev.status === "ready"
										? prev.trackNumber
										: 1,
								totalResult: total,
							}));
						},
						onVideoChange: (event) => {
							if (disposed) return;
							const nextTrack = Number(event.trackNumber ?? 1);
							setState((prev) =>
								prev.status === "ready"
									? {
											...prev,
											trackNumber:
												nextTrack > 0 ? nextTrack : 1,
										}
									: prev,
							);
						},
						onError: (event) => {
							if (disposed) return;
							cleanupWidget();
							setState({
								status: "error",
								message: youglishErrorMessage(event.code),
							});
						},
					},
				});

				widget.fetch(query, languageName);
				blendYouglishChrome(host);
			})
			.catch((cause: unknown) => {
				if (disposed) return;
				cleanupWidget();
				setState({
					status: "error",
					message:
						cause instanceof Error && cause.message
							? cause.message
							: youglishErrorMessage(undefined),
				});
			});

		return () => {
			disposed = true;
			cleanupWidget();
		};
	}, [languageName, query, rawId, retryNonce]);

	return (
		<section
			aria-label={`YouGlish clips for ${query}`}
			data-slot="youglish-embed"
			data-deck-interactive="true"
			data-state={state.status}
			onPointerDown={(event) => {
				event.stopPropagation();
			}}
			className="note-arrival mt-1 overflow-hidden rounded-lg border border-hairline bg-paper-elevated/80"
		>
			<div className="flex items-center justify-between gap-2 border-b border-hairline px-2.5 py-1.5 text-xs leading-none">
				<div className="flex min-w-0 items-center gap-2">
					<span className="font-medium text-ink-soft">YouGlish</span>
					{state.status === "ready" ? (
						<span
							data-slot="youglish-track-count"
							className="text-ink-faint tabular-nums"
						>
							{state.trackNumber} / {state.totalResult}
						</span>
					) : null}
				</div>
				<div className="flex shrink-0 items-center gap-1">
					<a
						href={externalHref}
						target="_blank"
						rel="noopener noreferrer"
						data-slot="youglish-link"
						onClick={(event) => {
							event.stopPropagation();
						}}
						className="inline-flex items-center gap-0.5 rounded-sm px-1.5 py-1 text-ink-faint transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/60 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
					>
						<span>Open</span>
						<ArrowUpRightIcon
							aria-hidden="true"
							className="size-3 stroke-[1.75]"
						/>
					</a>
					<button
						type="button"
						aria-label="Close YouGlish"
						data-slot="youglish-close"
						onClick={(event) => {
							event.stopPropagation();
							onClose();
						}}
						className="inline-flex size-6 cursor-pointer touch-manipulation items-center justify-center rounded-sm text-ink-faint transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-link/60 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
					>
						<XIcon
							aria-hidden="true"
							className="size-3.5 stroke-[1.75]"
						/>
					</button>
				</div>
			</div>

			{state.status === "loading" ? (
				<div
					role="status"
					className="flex items-center gap-2 px-3 py-3 text-xs text-ink-muted"
				>
					<Loader2Icon
						aria-hidden="true"
						className="size-3.5 animate-spin motion-reduce:animate-none"
					/>
					<span>Loading YouGlish…</span>
				</div>
			) : null}

			{state.status === "empty" ? (
				<div
					role="status"
					className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs text-ink-muted"
				>
					<span>No YouGlish clips found for “{query}”.</span>
					<a
						href={externalHref}
						target="_blank"
						rel="noopener noreferrer"
						onClick={(event) => {
							event.stopPropagation();
						}}
						className="font-medium text-link underline-offset-2 hover:underline"
					>
						Search on YouGlish
					</a>
				</div>
			) : null}

			{state.status === "error" ? (
				<div
					role="status"
					className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs text-ink-muted"
				>
					<span className="text-destructive">{state.message}</span>
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={(event) => {
								event.stopPropagation();
								setRetryNonce((n) => n + 1);
							}}
							className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-hairline bg-raised/60 px-2 py-1 text-ink transition-colors duration-150 hover:bg-raised"
						>
							<RotateCwIcon
								aria-hidden="true"
								className="size-3 stroke-[1.75]"
							/>
							<span>Try again</span>
						</button>
						<a
							href={externalHref}
							target="_blank"
							rel="noopener noreferrer"
							onClick={(event) => {
								event.stopPropagation();
							}}
							className="font-medium text-link underline-offset-2 hover:underline"
						>
							Open on YouGlish
						</a>
					</div>
				</div>
			) : null}

			<div
				ref={hostRef}
				data-slot="youglish-embed-host"
				className="w-full"
			/>
		</section>
	);
}
