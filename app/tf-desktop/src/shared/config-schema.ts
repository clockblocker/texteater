import { z } from "zod";

export const CONVEX_ENV_KEYS = [
	"TYPESAFE_API_KEY",
	"OPENAI_API_KEY",
	"GOOGLE_CLOUD_TTS_API_KEY",
	"TF_KNOWLEDGE_PRODUCTION",
	"CLICK_CALL_DEADLINE_MS",
	"TF_SEGMENT_PROPOSER_MODEL",
	"TF_SEGMENT_PROPOSER_EFFORT",
	"TF_LUNA_AHEAD",
	"TF_DEMO_ADMIN",
	"TF_INSPECTION",
] as const;

export type ConvexEnvKey = (typeof CONVEX_ENV_KEYS)[number];

export const SECRET_ENV_KEYS: ReadonlySet<ConvexEnvKey> = new Set([
	"TYPESAFE_API_KEY",
	"OPENAI_API_KEY",
	"GOOGLE_CLOUD_TTS_API_KEY",
]);

export const LocalDeploymentStateSchema = z.object({
	instanceName: z.string().min(1),
	instanceSecret: z.string().min(1),
	adminKey: z.string().min(1),
	pushedBundleSha256: z.string().min(1).optional(),
});

export type LocalDeploymentState = z.infer<typeof LocalDeploymentStateSchema>;

export const ConvexBundleManifestSchema = z.object({
	sha256: z.string().min(1),
	generatedAt: z.string().min(1),
	convexVersion: z.string().min(1),
	moduleCount: z.number().int().nonnegative(),
});

export type ConvexBundleManifest = z.infer<typeof ConvexBundleManifestSchema>;

export const StoredEnvRecordSchema = z.object({
	encrypted: z.boolean(),
	entries: z.record(z.string(), z.string()),
});

export const SettingsUpdatePayloadSchema = z.object({
	typesafeApiKey: z.string().optional(),
	clearTypesafeApiKey: z.boolean().optional(),
	openaiApiKey: z.string().optional(),
	clearOpenaiApiKey: z.boolean().optional(),
	knowledgeProduction: z.boolean(),
	demoAdmin: z.boolean(),
	inspection: z.boolean(),
	clickCallDeadlineMs: z.string().optional(),
});

export type SettingsUpdatePayload = z.infer<typeof SettingsUpdatePayloadSchema>;
