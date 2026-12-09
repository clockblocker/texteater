import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { useConvexAuth, useMutation } from "convex/react";
import {
	Button,
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "lego";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { authenticatedActorIdAtom } from "@/hooks/anonymous-visitor-atoms";
import { authClient } from "@/lib/auth-client";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { api } from "../../convex/_generated/api";

function GoogleSignInScreen() {
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function handleGoogleSignIn() {
		setError(null);
		if (!authClient) {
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
		<div className="flex h-full min-h-dvh w-full items-center justify-center bg-paper p-6">
			<Card className="w-full max-w-sm">
				<CardHeader>
					<CardTitle>Textfresser</CardTitle>
					<CardDescription>
						Sign in to read, save texts, and keep your dictionary
						notes across devices.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-3">
					<Button
						type="button"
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
				</CardContent>
			</Card>
		</div>
	);
}

function AuthLoadingScreen() {
	return (
		<div
			className="flex h-full min-h-dvh w-full items-center justify-center bg-paper p-6"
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
			<div className="flex h-full min-h-dvh w-full items-center justify-center bg-paper p-6">
				<Card className="w-full max-w-sm">
					<CardHeader>
						<CardTitle>Sign-in issue</CardTitle>
						<CardDescription>{error}</CardDescription>
					</CardHeader>
					<CardContent>
						<Button
							type="button"
							variant="outline"
							onClick={() => window.location.reload()}
							className="w-full"
						>
							Retry
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (!ready) return <AuthLoadingScreen />;
	return <>{children}</>;
}

function HostedAuthGate({ children }: { children: ReactNode }) {
	const { isLoading, isAuthenticated } = useConvexAuth();
	const setAuthenticatedActorId = useAtomSet(authenticatedActorIdAtom);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- clears canonical actor atom whenever session is unauthenticated
	useEffect(() => {
		if (!isAuthenticated) {
			setAuthenticatedActorId(null);
		}
	}, [isAuthenticated, setAuthenticatedActorId]);

	if (isLoading) {
		return <AuthLoadingScreen />;
	}

	if (!isAuthenticated) {
		return <GoogleSignInScreen />;
	}

	return <AuthenticatedWorkspaceGate>{children}</AuthenticatedWorkspaceGate>;
}

/**
 * Keep the backend's sign-in requirement authoritative. Local desktop and
 * anonymous dev do not have a Convex auth context.
 */
export function AuthGate({ children }: { children: ReactNode }) {
	const flagsQuery = useQuery(convexQuery(api.deploymentFlags.get, {}));
	if (flagsQuery.isPending) return <AuthLoadingScreen />;
	if (!flagsQuery.data) {
		return <p role="alert">Could not check whether sign-in is required.</p>;
	}
	if (!flagsQuery.data.authRequired) return <>{children}</>;
	if (!authClient) {
		return (
			<p role="alert">Authentication is not configured on this build.</p>
		);
	}
	return <HostedAuthGate>{children}</HostedAuthGate>;
}
