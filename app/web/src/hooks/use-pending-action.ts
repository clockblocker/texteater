import { useAction } from "convex/react";
import type {
	FunctionArgs,
	FunctionReference,
	FunctionReturnType,
} from "convex/server";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useCallback } from "react";
import { useCommandRunner } from "@/hooks/use-command-runner";
import {
	createCommandScheduler,
	tryCommandPromise,
} from "@/lib/command-scheduler";

const pendingActionScheduler = createCommandScheduler();

/**
 * Schedules an action under `singleFlight` concurrency for `laneKey` so
 * overlapping invocations share one in-flight call instead of racing.
 */
export function schedulePendingAction<Args, Result>(
	registry: AtomRegistry.AtomRegistry,
	laneKey: string,
	args: Args,
	execute: (args: Args) => Promise<Result>,
) {
	return pendingActionScheduler.schedule(
		registry,
		{ mode: "singleFlight", key: () => laneKey },
		args,
		tryCommandPromise(() => execute(args)),
	);
}

export function usePendingAction<Action extends FunctionReference<"action">>(
	action: Action,
) {
	const actionFn = useAction(action);
	const { execute, isPending } = useCommandRunner();

	const run = useCallback(
		(args: FunctionArgs<Action>): Promise<FunctionReturnType<Action>> =>
			execute((registry, laneKey) =>
				schedulePendingAction(registry, laneKey, args, actionFn),
			),
		[actionFn, execute],
	);
	return { run, isPending } as const;
}
