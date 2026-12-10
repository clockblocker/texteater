import { RegistryContext, useAtomValue } from "@effect/atom-react";
import {
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useContext } from "react";

/**
 * Imperative reads and writes of the workspace atom, without the rendered
 * snapshot. Held separately from `CompassWorkspace` so callers outside React
 * render can dispatch through the same registry.
 */
export type CompassWorkspaceHandle<S> = {
	/**
	 * What handlers read: the atom's value in the registry, which `dispatch`
	 * writes at once, so a handler sees its own command's result before the
	 * next render.
	 */
	readonly current: () => WorkspaceState<S>;
	readonly dispatch: (command: WorkspaceCommand<S>) => WorkspaceState<S>;
	/** Apply a sequence of commands atomically with one atom write. */
	readonly dispatchBatch?: (
		commands: readonly WorkspaceCommand<S>[],
	) => WorkspaceState<S>;
	/** Start over from `state`. */
	readonly reset: (state: WorkspaceState<S>) => void;
};

/**
 * The single-pane Ground, Cover stack, and Decks as the battery's reducer keeps
 * them, held in an atom by whoever renders the Compass so it can also persist
 * them and send its own commands (web ADR 0014).
 */
export type CompassWorkspace<S> = {
	/** What renders. */
	readonly state: WorkspaceState<S>;
	readonly current: () => WorkspaceState<S>;
	readonly dispatch: (command: WorkspaceCommand<S>) => WorkspaceState<S>;
	readonly dispatchBatch?: (
		commands: readonly WorkspaceCommand<S>[],
	) => WorkspaceState<S>;
	readonly reset: (state: WorkspaceState<S>) => void;
};

type WorkspaceAtom<S> = Atom.Writable<WorkspaceState<S>>;

/** The Compass's reads and writes of `atom`, straight through `registry`. */
export function compassWorkspaceOf<S>(
	registry: AtomRegistry.AtomRegistry,
	atom: WorkspaceAtom<S>,
): CompassWorkspaceHandle<S> {
	return {
		current: () => registry.get(atom),
		dispatch: (command) => {
			const next = workspaceReducer(registry.get(atom), command);
			registry.set(atom, next);
			return next;
		},
		dispatchBatch: (commands) => {
			let state = registry.get(atom);
			if (commands.length === 0) return state;
			for (const command of commands) {
				state = workspaceReducer(state, command);
			}
			registry.set(atom, state);
			return state;
		},
		reset: (fresh) => registry.set(atom, fresh),
	};
}

/** The workspace in `atom`, rendered from and written through the registry. */
export function useCompassWorkspace<S>(
	atom: WorkspaceAtom<S>,
): CompassWorkspace<S> {
	const registry = useContext(RegistryContext);
	return {
		state: useAtomValue(atom),
		...compassWorkspaceOf(registry, atom),
	};
}
