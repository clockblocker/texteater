import { translationLanguageValues } from "dumrel";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { loadKnowledgeSettings } from "../knowledgeSettings";
import {
	type KnownAccumulationTarget,
	shouldScheduleAccumulation,
} from "./knowledgeAccumulation";

/**
 * Asks for the translations a freshly committed occurrence adds to its
 * Reading (ADR 0047), after the click: the run reads the Reading's stored
 * translations when it starts. A Reading's first occurrence asks only
 * when the Reading is authored: a generated one's translations come from
 * that occurrence's own Knowledge run.
 */
export async function scheduleTranslationAccumulation(
	ctx: MutationCtx,
	input: {
		readonly visitorId: string;
		readonly attestationId: Id<"attestations">;
		readonly inspectRequestId?: string;
		readonly known?: KnownAccumulationTarget;
	},
): Promise<void> {
	if (!(await shouldScheduleAccumulation(ctx, input))) return;
	const settings = await loadKnowledgeSettings(ctx, input.visitorId);
	const languages = translationLanguageValues.filter(
		(language) => settings.translations[language],
	);
	if (languages.length === 0) return;
	await ctx.scheduler.runAfter(
		0,
		internal.translationAccumulationActions.accumulate,
		{
			attestationId: input.attestationId,
			languages,
			...(input.inspectRequestId
				? { inspectRequestId: input.inspectRequestId }
				: {}),
		},
	);
}
