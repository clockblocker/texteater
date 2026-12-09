import { defineSchema } from "convex/server";
import { authoredCatalogTables } from "./model/tables/authoredCatalog";
import { dictionaryTables } from "./model/tables/dictionary";
import { explanationTables } from "./model/tables/explanations";
import { inspectionTables } from "./model/tables/inspection";
import { knowledgeTables } from "./model/tables/knowledge";
import { lunaAheadBatchTables } from "./model/tables/lunaAheadBatches";
import { relationPublicationTables } from "./model/tables/relationPublication";
import { resolutionTables } from "./model/tables/resolution";
import { scrollTables } from "./model/tables/scrolls";
import { ttsTables } from "./model/tables/tts";
import { userTables } from "./model/tables/users";
import { visitorTables } from "./model/tables/visitors";

/** Each domain's tables live in `model/tables/`; this composes them. */
export default defineSchema({
	...authoredCatalogTables,
	...inspectionTables,
	...scrollTables,
	...dictionaryTables,
	...knowledgeTables,
	...relationPublicationTables,
	...userTables,
	...visitorTables,
	...resolutionTables,
	...lunaAheadBatchTables,
	...explanationTables,
	...ttsTables,
});
