import { describe, expect, test } from "bun:test";
import { convexQuery } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";
import {
	readingBlockLayoutQuery,
	readingNoteQueryArgs,
} from "@/lib/note-queries";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { prefetchCardNotes } from "./card-note-prefetch";

describe("prefetchCardNotes", () => {
	test("prefetches Reading with activeSurfaceId and activeAttestationId matching UnitReadingNoteView", async () => {
		const fetchedKeys: unknown[] = [];
		const prefetchedKeys: unknown[] = [];
		const lemma = {
			language: "de" as const,
			family: "Lexeme" as const,
			kind: "NOUN" as const,
		};
		const fakeClient = {
			fetchQuery: async (options: { queryKey: unknown }) => {
				fetchedKeys.push(options.queryKey);
				return { kind: "Reading", reading: { lemma } };
			},
			prefetchQuery: async (options: { queryKey: unknown }) => {
				prefetchedKeys.push(options.queryKey);
			},
		} as unknown as QueryClient;

		const activeSurfaceId = "surface-1" as Id<"surfaces">;
		const activeAttestationId = "attestation-1" as Id<"attestations">;

		await prefetchCardNotes(fakeClient, "visitor-1", [
			{
				key: "req-1:Reading",
				target: {
					kind: "Reading",
					readingId: "reading-1" as Id<"readings">,
				},
				presentationContext: {
					activeSurfaceId,
					activeAttestationId,
				},
			},
		]);

		expect(fetchedKeys).toEqual([
			convexQuery(
				api.readingNotes.get,
				readingNoteQueryArgs("visitor-1", "reading-1", {
					activeSurfaceId,
					activeAttestationId,
				}),
			).queryKey,
		]);
		expect(prefetchedKeys).toEqual([
			convexQuery(api.knowledgeSettings.get, { visitorId: "visitor-1" })
				.queryKey,
			readingBlockLayoutQuery("visitor-1", lemma).queryKey,
		]);
	});
});
