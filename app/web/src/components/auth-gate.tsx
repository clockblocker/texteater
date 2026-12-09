import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { useConvexAuth, useMutation } from "convex/react";
import { Button } from "lego";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { authenticatedActorIdAtom } from "@/hooks/anonymous-visitor-atoms";
import { AUTH_SITE_URL, authClient } from "@/lib/auth-client";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { api } from "../../convex/_generated/api";

const AUTH_SURFACE_CLASS =
	"flex w-full max-w-sm flex-col gap-5 rounded-2xl border border-[var(--border-card-rest)] bg-popover p-6 text-ink shadow-[var(--shadow-card)]";

function GoogleSignInScreen() {
	const titleId = useId();
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleGoogleSignIn() {
		setError(null);
		if (!AUTH_SITE_URL) {
			setError(
				"Authentication is not configured on this build (missing VITE_CONVEX_SITE_URL).",
			);
			return;
		}
		setPending(true);
		try {
			const result = await authClient.signIn.social({
				provider: "google",
				callbackURL: window.location.origin,
			});
			if (result?.error) {
				setError(
					result.error.message ?? "Could not start Google sign-in.",
				);
				setPending(false);
			}
		} catch (caught) {
			setError(
				visitorErrorMessage(caught, "Could not start Google sign-in."),
			);
			setPending(false);
		}
	}

	return (
		<div className="flex h-full min-h-dvh w-full items-center justify-center bg-paper p-6 text-ink">
			<section aria-labelledby={titleId} className={AUTH_SURFACE_CLASS}>
				<header className="flex flex-col gap-1.5">
					<h1
						id={titleId}
						className="font-serif text-2xl leading-tight font-medium tracking-[-0.02em] text-ink text-balance"
					>
						Textfresser
					</h1>
					<p className="text-sm leading-relaxed text-ink-muted text-pretty">
						Sign in to read, save texts, and keep your dictionary
						notes across devices.
					</p>
				</header>
				<div className="flex flex-col gap-3">
					<Button
						type="button"
						size="lg"
						disabled={pending}
						onClick={() => void handleGoogleSignIn()}
						className="w-full"
					>
						{pending
							? "Redirecting to Google…"
							: "Continue with Google"}
					</Button>
					{error ? (
						<p role="alert" className="text-sm text-destructive">
							{error}
						</p>
					) : null}
				</div>
			</section>
		</div>
	);
}

function AuthLoadingScreen() {
	return (
		<div
			className="flex h-full min-h-dvh w-full items-center justify-center bg-paper p-6 text-ink"
			role="status"
			aria-label="Checking sign-in status"
		>
			<p className="text-sm text-ink-muted">Loading Textfresser…</p>
		</div>
	);
}

/**
 * Provisions the application-owned `users` row for the signed-in JWT once,
 * publishes its canonical `userId` into `authenticatedActorIdAtom`, and only
 * then mounts the workspace so every query and cache key uses the canonical ID.
 */
function AuthenticatedWorkspaceGate({ children }: { children: ReactNode }) {
	const errorTitleId = useId();
	const ensureCurrentUser = useMutation(api.users.ensureCurrentUser);
	const setAuthenticatedActorId = useAtomSet(authenticatedActorIdAtom);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const startedRef = useRef(false);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- provisions application user record once on authentication transition
	useEffect(() => {
		if (startedRef.current) return;
		startedRef.current = true;
		let cancelled = false;
		void ensureCurrentUser({})
			.then((user) => {
				if (cancelled) return;
				setAuthenticatedActorId(user.userId);
				setReady(true);
			})
			.catch((caught) => {
				if (cancelled) return;
				startedRef.current = false;
				setError(
					visitorErrorMessage(
						caught,
						"Could not load your account. Try reloading.",
					),
				);
			});
		return () => {
			cancelled = true;
		};
	}, [ensureCurrentUser, setAuthenticatedActorId]);

	if (error) {
		return (
			<div className="flex h-full min-h-dvh w-full items-center justify-center bg-paper p-6 text-ink">
				<section
					aria-labelledby={errorTitleId}
					className={AUTH_SURFACE_CLASS}
				>
					<header className="flex flex-col gap-1.5">
						<h1
							id={errorTitleId}
							className="text-lg leading-snug font-semibold tracking-[-0.015em] text-ink text-balance"
						>
							Sign-in issue
						</h1>
						<p className="text-sm leading-relaxed text-ink-muted text-pretty">
							{error}
						</p>
					</header>
					<Button
						type="button"
						variant="outline"
						onClick={() => window.location.reload()}
						className="w-full"
					>
						Retry
					</Button>
				</section>
			</div>
		);
	}

	if (!ready) return <AuthLoadingScreen />;
	return <>{children}</>;
}

/**
 * Enforces Google sign-in on hosted deployments (`deploymentFlags.authRequired`).
 * On local dev / offline desktop (`TF_ALLOW_ANONYMOUS=1`), renders the workspace
 * immediately without blocking on sign-in.
 */
export function AuthGate({ children }: { children: ReactNode }) {
	const flagsQuery = useQuery(convexQuery(api.deploymentFlags.get, {}));
	const { isLoading, isAuthenticated } = useConvexAuth();
	const setAuthenticatedActorId = useAtomSet(authenticatedActorIdAtom);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- clears canonical actor atom whenever session is unauthenticated
	useEffect(() => {
		if (!isAuthenticated) {
			setAuthenticatedActorId(null);
		}
	}, [isAuthenticated, setAuthenticatedActorId]);

	if (flagsQuery.isPending) {
		return <AuthLoadingScreen />;
	}

	if (!flagsQuery.data?.authRequired) {
		return <>{children}</>;
	}

	if (isLoading) {
		return <AuthLoadingScreen />;
	}

	if (!isAuthenticated) {
		return <GoogleSignInScreen />;
	}

	return <AuthenticatedWorkspaceGate>{children}</AuthenticatedWorkspaceGate>;
}
