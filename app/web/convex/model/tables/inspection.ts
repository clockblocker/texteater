import { defineTable } from "convex/server";
import { v } from "convex/values";
import { inspectionStepValidator } from "../inspection";

const inspectionClickFields = {
	requestId: v.string(),
	visitorId: v.string(),
	sentenceId: v.optional(v.id("sentences")),
	selectedSegment: v.string(),
	sentence: v.string(),
	startedAt: v.number(),
	selectionKind: v.union(
		v.literal("Available"),
		v.literal("Resolving"),
		v.literal("Analysis"),
		v.literal("PronounExplanation"),
		v.literal("FolioProcessing"),
		v.literal("SelectionTranslation"),
		v.literal("SelectionContext"),
	),
	resolutionState: v.optional(v.string()),
	finishedAt: v.optional(v.number()),
	knowledgeState: v.optional(v.string()),
	definitionTextState: v.optional(v.string()),
};

const inspectionStepFields = inspectionStepValidator.extend({
	requestId: v.string(),
});

const inspectionPayloadFields = {
	stepId: v.id("inspectionSteps"),
	part: v.number(),
	text: v.string(),
};

export const inspectionClickDocValidator = v.object({
	_id: v.id("inspectionClicks"),
	_creationTime: v.number(),
	...inspectionClickFields,
});

export const inspectionStepDocValidator = inspectionStepFields.extend({
	_id: v.id("inspectionSteps"),
	_creationTime: v.number(),
});

export const inspectionPayloadDocValidator = v.object({
	_id: v.id("inspectionPayloads"),
	_creationTime: v.number(),
	...inspectionPayloadFields,
});

/**
 * The Inspection trace of each click: the click, its steps, and their
 * payloads.
 */
export const inspectionTables = {
	inspectionClicks: defineTable(inspectionClickFields)
		.index("by_request_id", ["requestId"])
		.index("by_visitor_id_and_started_at", ["visitorId", "startedAt"]),
	inspectionSteps: defineTable(inspectionStepFields)
		.index("by_request_id_and_started_at", ["requestId", "startedAt"])
		.index("by_request_id_and_id", ["requestId", "id"]),
	inspectionPayloads: defineTable(inspectionPayloadFields).index(
		"by_step_id_and_part",
		["stepId", "part"],
	),
};
