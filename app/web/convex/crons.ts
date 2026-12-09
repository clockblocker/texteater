import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
	"clean up expired Resolution Sessions",
	{ hours: 1 },
	internal.resolutionSessions.cleanupExpired,
	{},
);

crons.interval(
	"clean up expired Luna Ahead rows",
	{ hours: 6 },
	internal.lunaAheadBatches.cleanupExpired,
	{},
);

crons.interval(
	"clean up expired Knowledge Changes",
	{ hours: 6 },
	internal.knowledgeGeneration.cleanupExpiredChanges,
	{},
);

crons.interval(
	"clean up expired Resolution Inspection rows",
	{ hours: 6 },
	internal.resolutionInspection.cleanupExpired,
	{},
);

export default crons;
