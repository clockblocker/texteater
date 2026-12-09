import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../convex/_generated/api";

/**
 * Whether DEV inspection capture is active on the connected Convex deployment
 * (`TF_INSPECTION=1`). Skipped outside Vite DEV builds so production and unit
 * test query clients open no `deploymentFlags:get` subscription.
 */
export function useInspectionEnabled(): boolean {
	const isDev = import.meta.env.DEV === true;
	const flagsQuery = useQuery(
		convexQuery(api.deploymentFlags.get, isDev ? {} : "skip"),
	);
	return isDev && flagsQuery.data?.inspection === true;
}
