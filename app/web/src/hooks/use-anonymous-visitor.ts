import { useAtomValue } from "@effect/atom-react";
import {
	anonymousVisitorIdAtom,
	authenticatedActorIdAtom,
} from "./anonymous-visitor-atoms";

/**
 * The active actor ID for client query keys and local anonymous dev. On a
 * hosted deployment, the server always derives identity from the verified JWT.
 */
export function useAnonymousVisitorId(): string {
	const authenticatedActorId = useAtomValue(authenticatedActorIdAtom);
	const anonymousVisitorId = useAtomValue(anonymousVisitorIdAtom);
	return authenticatedActorId ?? anonymousVisitorId;
}
