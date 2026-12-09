import { RegistryContext } from "@effect/atom-react";
import type * as Effect from "effect/Effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
	useCallback,
	useContext,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import {
	runCommandEffect,
	squashCommandFailure,
} from "@/lib/command-scheduler";

/**
 * Shared React lifecycle wrapper for Effect-scheduled commands: allocates a
 * per-hook lane key, tracks `isPending` across overlapping calls, guards
 * post-unmount state updates, and optionally aborts in-flight work on unmount.
 */
export function useCommandRunner(options?: {
	readonly abortOnUnmount?: boolean;
}) {
	const abortOnUnmount = options?.abortOnUnmount ?? false;
	const registry = useContext(RegistryContext);
	const laneKey = useId();
	const [pendingCount, setPendingCount] = useState(0);
	const isMountedRef = useRef(true);
	const unmountAbortRef = useRef<AbortController | null>(null);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- tracks mounted lifetime and optional unmount AbortController for in-flight scheduled commands
	useEffect(() => {
		isMountedRef.current = true;
		const controller = abortOnUnmount ? new AbortController() : null;
		unmountAbortRef.current = controller;
		return () => {
			isMountedRef.current = false;
			controller?.abort();
			if (unmountAbortRef.current === controller) {
				unmountAbortRef.current = null;
			}
		};
	}, [abortOnUnmount]);

	const execute = useCallback(
		async <A, E>(
			buildEffect: (
				registry: AtomRegistry.AtomRegistry,
				laneKey: string,
			) => Effect.Effect<A, E>,
		): Promise<A> => {
			setPendingCount((count) => count + 1);
			try {
				const outcome = await runCommandEffect(
					buildEffect(registry, laneKey),
					abortOnUnmount
						? { signal: unmountAbortRef.current?.signal }
						: undefined,
				);
				if (AsyncResult.isFailure(outcome)) {
					throw squashCommandFailure(outcome);
				}
				return outcome.value;
			} finally {
				if (isMountedRef.current) {
					setPendingCount((count) => Math.max(0, count - 1));
				}
			}
		},
		[abortOnUnmount, laneKey, registry],
	);

	return { execute, isPending: pendingCount > 0 } as const;
}
