import { RegistryContext } from "@effect/atom-react";
import { isRecord } from "common-utils";
import {
	type NavigationTarget,
	planNavigation,
	workspaceReducer,
} from "compass";
import { useAction } from "convex/react";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Button } from "lego";
import {
	AlertCircleIcon,
	CheckCircle2Icon,
	LoaderCircleIcon,
	XIcon,
} from "lucide-react";
import { type RefObject, useContext, useEffect, useRef, useState } from "react";
import { anonymousVisitorIdAtom } from "@/hooks/anonymous-visitor-atoms";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { submittedLink } from "../../shared/submitted-link";
import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { LIBRARY } from "./application-menu";
import { compassWorkspaceOf } from "./compass/use-compass-workspace";
import { addressedPane, isSameSheet } from "./workspace-address";
import { applicationWorkspaceAtom } from "./workspace-atoms";
import {
	type WorkspaceSubject,
	workspaceSubjectFor,
} from "./workspace-subject";

const CLIPPER_PROTOCOL_VERSION = 1;
const ACCEPTED_DISMISS_MS = 3_500;

type ValidatedClipMessage = {
	readonly html: string;
	readonly url: string;
	readonly title?: string;
	readonly language?: SupportedTargetLanguage;
};

type ClipValidationResult =
	| { readonly ok: true; readonly clip: ValidatedClipMessage }
	| { readonly ok: false; readonly message: string };

type ClipperToast =
	| { readonly kind: "importing"; readonly detail: string }
	| { readonly kind: "accepted"; readonly detail: string }
	| { readonly kind: "error"; readonly detail: string };

/**
 * Validates an incoming `texteater:clip` payload before invoking Convex.
 * Rejects empty HTML, non-http(s) URLs, malformed optional titles, or
 * unsupported target languages.
 */
function validateClipPayload(
	data: Record<string, unknown>,
): ClipValidationResult {
	if (typeof data.html !== "string" || data.html.trim().length === 0) {
		return { ok: false, message: "Clipped page HTML was empty." };
	}
	if (typeof data.url !== "string") {
		return {
			ok: false,
			message: "Only http:// and https:// pages can be clipped.",
		};
	}
	const normalizedUrl = submittedLink(data.url);
	if (normalizedUrl === undefined) {
		return {
			ok: false,
			message: "Only http:// and https:// pages can be clipped.",
		};
	}
	if (data.title !== undefined && typeof data.title !== "string") {
		return { ok: false, message: "Clipped page title must be text." };
	}
	if (
		data.language !== undefined &&
		!isSupportedTargetLanguage(data.language)
	) {
		return {
			ok: false,
			message:
				"Textfresser reads German and Dutch articles only for now.",
		};
	}
	const trimmedTitle =
		typeof data.title === "string"
			? data.title.trim() || undefined
			: undefined;
	return {
		ok: true,
		clip: {
			html: data.html,
			url: normalizedUrl,
			...(trimmedTitle === undefined ? {} : { title: trimmedTitle }),
			...(data.language === undefined ? {} : { language: data.language }),
		},
	};
}

/** Posts a clipper protocol message back to this same window origin. */
function postClipperReply(message: Record<string, unknown>): void {
	const origin = window.location.origin;
	if (!origin || origin === "null") return;
	window.postMessage(message, origin);
}

/**
 * Navigates the active Rooted Pane's Ground to the newly imported article,
 * clearing any Covers above it and cancelling any in-flight drag gesture.
 */
function openClippedArticle(
	registry: AtomRegistry.AtomRegistry,
	scrollId: Id<"scrolls">,
	title: string,
	cancelGesture?: () => void,
): void {
	const workspace = compassWorkspaceOf(registry, applicationWorkspaceAtom);
	const current = workspace.current();
	if (current.held) {
		cancelGesture?.();
	}
	const unheld = current.held
		? workspaceReducer(current, { type: "CancelGesture" })
		: current;
	const pane = addressedPane(unheld);
	if (!pane) return;
	const target: NavigationTarget<WorkspaceSubject> = {
		line: [
			{ kind: "Menu" },
			{ kind: "MenuItem", item: LIBRARY },
			{
				kind: "Sheet",
				sheet: {
					subject: workspaceSubjectFor({
						kind: "Scroll",
						scrollId,
						title,
					}),
				},
			},
		],
		covers: [],
	};
	const commands = planNavigation(unheld, pane.id, target, isSameSheet);
	let next = commands.reduce(workspaceReducer<WorkspaceSubject>, unheld);
	if (next.activePaneId !== pane.id) {
		next = workspaceReducer(next, {
			type: "ActivatePane",
			paneId: pane.id,
		});
	}
	if (next !== current) {
		workspace.reset(next);
	}
}

function buildClipActionArgs(visitorId: string, clip: ValidatedClipMessage) {
	return {
		visitorId,
		html: clip.html,
		url: clip.url,
		...(clip.title === undefined ? {} : { title: clip.title }),
		...(clip.language === undefined ? {} : { language: clip.language }),
		...(import.meta.env.DEV ? { inspectionVisitorId: visitorId } : {}),
	};
}

/**
 * Workspace receiver for the zero-dependency browser clipper (#1375).
 * Listens on `window` messages (never URL query/hash params, which ADR 0015
 * strips in `main.tsx`), handshakes readiness, submits clipped HTML to
 * Convex, shows a compact status toast, and opens the imported article on
 * the active Rooted Pane's Ground.
 */
export function ClipperHandoff({
	cancelGestureRef,
}: {
	readonly cancelGestureRef?: RefObject<(() => void) | null>;
}) {
	const registry = useContext(RegistryContext);
	const submitClippedHtml = useAction(
		api.clippedHtmlIntake.submitClippedHtml,
	);
	const [toast, setToast] = useState<ClipperToast | null>(null);
	const inFlightRef = useRef(false);
	const dismissTimerRef = useRef<number | null>(null);
	const dismissOnBlurRef = useRef(false);
	const dismissButtonRef = useRef<HTMLButtonElement | null>(null);
	const isMountedRef = useRef(true);

	function clearDismissTimer() {
		dismissOnBlurRef.current = false;
		if (dismissTimerRef.current !== null) {
			window.clearTimeout(dismissTimerRef.current);
			dismissTimerRef.current = null;
		}
	}

	function dismissToast() {
		clearDismissTimer();
		setToast(null);
	}

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes window message listener and cleans up timers for browser clipper handoff while mounted
	useEffect(() => {
		isMountedRef.current = true;

		function showToast(next: ClipperToast) {
			if (isMountedRef.current) {
				setToast(next);
			}
		}

		function scheduleDismiss() {
			clearDismissTimer();
			dismissTimerRef.current = window.setTimeout(() => {
				dismissTimerRef.current = null;
				if (!isMountedRef.current) return;
				if (document.activeElement === dismissButtonRef.current) {
					dismissOnBlurRef.current = true;
					return;
				}
				setToast((current) =>
					current?.kind === "accepted" ? null : current,
				);
			}, ACCEPTED_DISMISS_MS);
		}

		async function runClipSubmission(clip: ValidatedClipMessage) {
			const visitorId = registry.get(anonymousVisitorIdAtom);
			postClipperReply({
				type: "texteater:clip-ack",
				status: "Importing",
			});
			showToast({
				kind: "importing",
				detail: clip.title ?? clip.url,
			});

			try {
				const result = await submitClippedHtml(
					buildClipActionArgs(visitorId, clip),
				);
				if (result.status === "Rejected") {
					showToast({ kind: "error", detail: result.message });
					postClipperReply({
						type: "texteater:clip-done",
						status: "Rejected",
						message: result.message,
					});
					return;
				}
				openClippedArticle(
					registry,
					result.scrollId,
					result.title,
					() => cancelGestureRef?.current?.(),
				);
				showToast({ kind: "accepted", detail: result.title });
				scheduleDismiss();
				postClipperReply({
					type: "texteater:clip-done",
					status: "Accepted",
					scrollId: result.scrollId,
					title: result.title,
				});
			} catch (cause) {
				const message = visitorErrorMessage(
					cause,
					"Could not add the clipped article.",
				);
				showToast({ kind: "error", detail: message });
				postClipperReply({
					type: "texteater:clip-done",
					status: "Error",
					message,
				});
			}
		}

		async function handleClip(data: Record<string, unknown>) {
			const validated = validateClipPayload(data);
			if (!validated.ok) {
				clearDismissTimer();
				showToast({ kind: "error", detail: validated.message });
				postClipperReply({
					type: "texteater:clip-done",
					status: "Rejected",
					message: validated.message,
				});
				return;
			}
			if (inFlightRef.current) {
				postClipperReply({
					type: "texteater:clip-done",
					status: "Rejected",
					message: "Another article is already being added.",
				});
				return;
			}
			inFlightRef.current = true;
			clearDismissTimer();
			try {
				await runClipSubmission(validated.clip);
			} finally {
				inFlightRef.current = false;
			}
		}

		function onMessage(event: MessageEvent) {
			if (event.source !== window) return;
			const origin = window.location.origin;
			if (!origin || origin === "null" || event.origin !== origin) return;
			if (!isRecord(event.data)) return;
			if (event.data.type === "texteater:clip-ping") {
				postClipperReply({
					type: "texteater:clip-ready",
					version: CLIPPER_PROTOCOL_VERSION,
				});
				return;
			}
			if (event.data.type === "texteater:clip") {
				void handleClip(event.data);
			}
		}

		window.addEventListener("message", onMessage);
		return () => {
			isMountedRef.current = false;
			clearDismissTimer();
			window.removeEventListener("message", onMessage);
		};
	}, [cancelGestureRef, registry, submitClippedHtml]);

	return (
		<section
			aria-label="Clipper status"
			style={{
				paddingBottom: "calc(1rem + var(--safe-area-bottom, 0px))",
				paddingInlineStart:
					"calc(1rem + var(--safe-area-inline-start, 0px))",
				paddingInlineEnd:
					"calc(1rem + var(--safe-area-inline-end, 0px))",
			}}
			className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-end sm:inset-x-auto sm:end-0"
		>
			{toast ? (
				<div
					role={toast.kind === "error" ? "alert" : "status"}
					aria-live={toast.kind === "error" ? "assertive" : "polite"}
					className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-paper-elevated px-3.5 py-3 text-start text-sm text-ink shadow-card-rest ring-1 ring-foreground/10"
				>
					<ToastIcon kind={toast.kind} />
					<div className="min-w-0 flex-1">
						<p className="font-medium text-ink">
							{toast.kind === "importing"
								? "Adding clipped article…"
								: toast.kind === "accepted"
									? "Article ready"
									: "Couldn't add clipped article"}
						</p>
						<p className="mt-0.5 line-clamp-2 text-xs text-ink-muted text-pretty">
							{toast.detail}
						</p>
					</div>
					{toast.kind !== "importing" ? (
						<Button
							ref={dismissButtonRef}
							type="button"
							variant="ghost"
							size="icon-sm"
							className="-me-1.5 -mt-1 shrink-0 touch-manipulation text-ink-muted transition-[color,transform] duration-150 active:scale-[0.95] active:text-ink motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
							onClick={dismissToast}
							onBlur={() => {
								if (dismissOnBlurRef.current) {
									dismissToast();
								}
							}}
						>
							<XIcon className="size-4" aria-hidden="true" />
							<span className="sr-only">Dismiss</span>
						</Button>
					) : null}
				</div>
			) : null}
		</section>
	);
}

function ToastIcon({ kind }: { readonly kind: ClipperToast["kind"] }) {
	if (kind === "importing") {
		return (
			<LoaderCircleIcon
				className="mt-0.5 size-4 shrink-0 animate-spin text-primary"
				aria-hidden="true"
			/>
		);
	}
	if (kind === "accepted") {
		return (
			<CheckCircle2Icon
				className="mt-0.5 size-4 shrink-0 text-primary"
				aria-hidden="true"
			/>
		);
	}
	return (
		<AlertCircleIcon
			className="mt-0.5 size-4 shrink-0 text-destructive"
			aria-hidden="true"
		/>
	);
}
