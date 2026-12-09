import { useAction } from "convex/react";
import type { FunctionArgs } from "convex/server";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useCallback } from "react";
import { useCommandRunner } from "@/hooks/use-command-runner";
import {
	createCommandScheduler,
	tryCommandPromise,
} from "@/lib/command-scheduler";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { submittedLink } from "../../shared/submitted-link";

/** A submission's outcome: a single Scroll, a multi-part Book Section, or a rejection. */
type TextOrLinkSubmissionResult =
	| {
			readonly status: "Accepted";
			readonly scrollId: Id<"scrolls">;
			readonly title?: string;
	  }
	| {
			readonly status: "Accepted";
			readonly sectionId: Id<"sections">;
			readonly firstScrollId: Id<"scrolls">;
			readonly title: string;
			readonly partCount: number;
	  }
	| { readonly status: "Rejected"; readonly message: string };

type Submitted = TextOrLinkSubmissionResult;

type TextSubmissionArgs = FunctionArgs<typeof api.orchestration.submitText>;
type LinkSubmissionArgs = FunctionArgs<typeof api.orchestration.submitLink>;

const textOrLinkScheduler = createCommandScheduler();

/**
 * Schedules a Library text or link submission under one `singleFlight` lane
 * so duplicate or overlapping submits cannot race `submitText` and `submitLink`.
 */
export function scheduleTextOrLinkSubmission(
	registry: AtomRegistry.AtomRegistry,
	laneKey: string,
	args: TextSubmissionArgs,
	deps: {
		readonly submitText: (args: TextSubmissionArgs) => Promise<Submitted>;
		readonly submitLink: (args: LinkSubmissionArgs) => Promise<Submitted>;
	},
) {
	return textOrLinkScheduler.schedule(
		registry,
		{ mode: "singleFlight", key: () => laneKey },
		args,
		tryCommandPromise(() => {
			const url = submittedLink(args.sourceText);
			if (url === undefined) return deps.submitText(args);
			return deps.submitLink({
				link: url,
				visitorId: args.visitorId,
				...(args.language === undefined
					? {}
					: { language: args.language }),
				...(args.inspectionVisitorId === undefined
					? {}
					: { inspectionVisitorId: args.inspectionVisitorId }),
			});
		}),
	);
}

/**
 * The Library's text box: a lone http(s) link goes to `submitLink`, which
 * fetches the article (#1196); anything else is pasted text for
 * `submitText`. An accepted link carries its article's title.
 */
export function useTextOrLinkSubmission() {
	const submitText = useAction(api.orchestration.submitText);
	const submitLink = useAction(api.orchestration.submitLink);
	const { execute, isPending } = useCommandRunner();

	const run = useCallback(
		(args: TextSubmissionArgs): Promise<Submitted> =>
			execute((registry, laneKey) =>
				scheduleTextOrLinkSubmission(registry, laneKey, args, {
					submitText,
					submitLink,
				}),
			),
		[execute, submitLink, submitText],
	);
	return { run, isPending } as const;
}
