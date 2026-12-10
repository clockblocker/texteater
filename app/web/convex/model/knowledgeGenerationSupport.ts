import { isRecord } from "common-utils";
import type * as Dumling from "dumling/types";
import { isCoreHomographRisk, translationLanguageValues } from "dumrel";
import { parseSupportedReading } from "../../server/operationalParsing";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { loadKnowledgeSettings } from "../knowledgeSettings";
import { loadRelationPublicationAuthorization } from "../relationPublication";
import {
	claimKnowledgeRun,
	endKnowledgeRun,
	type KnowledgeAttempt,
} from "./knowledgeAttempts";
import {
	knowledgeCoverageOf,
	missingKnowledge,
	nothingMissing,
} from "./knowledgeCoverage";
import { scheduleKnowledgeGeneration } from "./knowledgeScheduling";
import {
	loadOccurrenceAttestation,
	readingValue,
} from "./occurrenceAttestations";
import {
	type LinkRoute,
	movedLinks,
	movedPieces,
	type ResolveLinkRoute,
	routeKey,
	shadowRouteOf,
	storedLemmasOf,
} from "./pendingLinks";

async function onlyLemmaOf(
	ctx: MutationCtx,
	route: LinkRoute,
): Promise<Dumling.Lemma | undefined> {
	if (
		isCoreHomographRisk({
			language: route.language,
			family: route.family as Dumling.Family,
			kind: route.kind,
			canonicalForm: route.canonicalForm,
		})
	) {
		return undefined;
	}
	const stored = await storedLemmasOf(ctx, route);
	const [only, ...others] = stored;
	return only && others.length === 0 ? only : undefined;
}

function changeTargets(change: unknown): unknown[] {
	if (!isRecord(change)) return [];
	if (change.aspect === "source")
		return isRecord(change.value) ? [change.value.target] : [];
	if (change.aspect === "breakdown" && Array.isArray(change.value)) {
		return change.value.flatMap((piece) => {
			if (!isRecord(piece)) return [];
			if (Array.isArray(piece.parts)) return piece.parts;
			return piece.target !== undefined ? [piece.target] : [];
		});
	}
	return [];
}

function movedChange<Change>(
	change: Change,
	resolve: ResolveLinkRoute,
): Change {
	if (!isRecord(change)) return change;
	if (change.aspect === "source") {
		const next = movedLinks("source", change.value, resolve);
		return next === change.value
			? change
			: ({ ...change, value: next } as Change);
	}
	if (change.aspect === "breakdown") {
		const next = movedPieces(change.value, resolve);
		return next === change.value
			? change
			: ({ ...change, value: next } as Change);
	}
	return change;
}

/**
 * Generated Breakdown and Source changes with each safe, unambiguous pending
 * link whose part is already stored as one Lemma moved to it.
 */
export async function withStoredLinkTargets<Change>(
	ctx: MutationCtx,
	changes: readonly Change[],
): Promise<Change[]> {
	const routes = new Map<string, LinkRoute>();
	for (const target of changes.flatMap(changeTargets)) {
		const route = shadowRouteOf(target);
		if (route) routes.set(routeKey(route), route);
	}
	if (routes.size === 0) return [...changes];
	const routeEntries = [...routes.entries()];
	const resolved = await Promise.all(
		routeEntries.map(([, route]) => onlyLemmaOf(ctx, route)),
	);
	const lemmas = new Map<string, Dumling.Lemma>();
	for (const [index, [key]] of routeEntries.entries()) {
		const lemma = resolved[index];
		if (lemma) lemmas.set(key, lemma);
	}
	if (lemmas.size === 0) return [...changes];
	const resolve: ResolveLinkRoute = (route) => lemmas.get(routeKey(route));
	return changes.map((change) => movedChange(change, resolve));
}

/**
 * Ensures Knowledge generation for a Reading opened by an actor, reusing their
 * Attestation, any global Attestation, or Citation mode (`attestationId: undefined`,
 * ADR 0050) for Citation-resolved Readings needing e.g. language top-ups.
 */
export async function ensureReadingKnowledgeForActor(
	ctx: MutationCtx,
	input: {
		readonly actorId: string;
		readonly readingId: Id<"readings">;
		readonly attestationId?: Id<"attestations">;
	},
): Promise<boolean> {
	const reading = await ctx.db.get(input.readingId);
	if (!reading) return false;
	let resolvedAttestationId = input.attestationId;
	let attemptScope: string;
	if (resolvedAttestationId) {
		const [attestation, encounter] = await Promise.all([
			ctx.db.get(resolvedAttestationId),
			ctx.db
				.query("visitorEncounters")
				.withIndex("by_visitor_id_and_attestation_id", (q) =>
					q
						.eq("visitorId", input.actorId)
						.eq("attestationId", resolvedAttestationId),
				)
				.first(),
		]);
		if (
			!attestation ||
			attestation.readingId !== input.readingId ||
			!encounter
		) {
			return false;
		}
		attemptScope = encounter._id;
	} else {
		const globalAttestation = await ctx.db
			.query("attestations")
			.withIndex("by_reading_id", (q) =>
				q.eq("readingId", input.readingId),
			)
			.first();
		if (globalAttestation) {
			resolvedAttestationId = globalAttestation._id;
			attemptScope = `global:${input.readingId}`;
		} else {
			attemptScope = `citation:${input.readingId}`;
		}
	}
	const [lemma, settings] = await Promise.all([
		ctx.db.get(reading.lemmaId),
		loadKnowledgeSettings(ctx, input.actorId),
	]);
	if (!lemma) return false;
	const languages = translationLanguageValues.filter(
		(language) => settings.translations[language],
	);
	await scheduleKnowledgeGeneration(ctx, {
		attemptKey: `coverage:${attemptScope}:${languages.join(",") || "none"}`,
		visitorId: input.actorId,
		readingId: input.readingId,
		...(resolvedAttestationId !== undefined
			? { attestationId: resolvedAttestationId }
			: {}),
		known: {
			reading,
			lemma,
			translationLanguages: languages,
			inspectRequestId: undefined,
		},
	});
	return true;
}

export async function beginKnowledgeRunSnapshot(
	ctx: MutationCtx,
	attempt: KnowledgeAttempt,
	accumulated: Doc<"accumulatedKnowledge"> | null,
) {
	const hasAttestation = attempt.attestationId !== undefined;
	const missing = missingKnowledge(accumulated, {
		translationLanguages: attempt.translationLanguages ?? ["en"],
		hasAttestation,
	});

	if (attempt.attestationId !== undefined) {
		const occurrence = await loadOccurrenceAttestation(
			ctx,
			attempt.attestationId,
		);
		if (
			!occurrence ||
			occurrence.reading._id !== attempt.readingId ||
			occurrence.reading.readingKey !== attempt.ownerReadingKey
		) {
			throw new Error(
				"Generation attempt no longer matches its occurrence.",
			);
		}
		if (nothingMissing(missing)) {
			await endKnowledgeRun(ctx, attempt, null, { kind: "LostRace" });
			return { kind: "Full" as const };
		}
		const runNumber = await claimKnowledgeRun(ctx, attempt);
		if (runNumber === null) return null;
		const coverage = knowledgeCoverageOf(accumulated);
		const [first, authorization, settings] = await Promise.all([
			ctx.db
				.query("attestations")
				.withIndex("by_reading_id", (q) =>
					q.eq("readingId", occurrence.reading._id),
				)
				.first(),
			loadRelationPublicationAuthorization(ctx, {
				skipControlWhenUnqualified: true,
			}),
			loadKnowledgeSettings(ctx, attempt.visitorId),
		]);
		return {
			kind: "Generate" as const,
			mode: "Occurrence" as const,
			reading: occurrence.publicReading,
			encounter: occurrence.encounter,
			attestation: occurrence.publicAttestation,
			existingKnowledge: coverage.knowledge,
			checkedRelationKinds: [...coverage.checkedRelationKinds],
			runNumber,
			translationLanguages: [...missing.translationLanguages],
			semanticRelationsSettings: settings.semanticRelations,
			topUpOnly: !missing.base,
			pendingValencyTopUp: missing.pendingValency,
			origin:
				first?._id === attempt.attestationId
					? ("New" as const)
					: ("TopUp" as const),
			authorization,
		};
	}

	// Citation mode (ADR 0050): on-demand Shadow lookup with no Scroll Attestation.
	const storedReading = await ctx.db.get(attempt.readingId);
	const storedLemma = storedReading
		? await ctx.db.get(storedReading.lemmaId)
		: null;
	if (
		!storedReading ||
		!storedLemma ||
		storedReading.readingKey !== attempt.ownerReadingKey
	) {
		throw new Error(
			"Citation generation attempt no longer matches its Reading.",
		);
	}
	if (nothingMissing(missing)) {
		await endKnowledgeRun(ctx, attempt, null, { kind: "LostRace" });
		return { kind: "Full" as const };
	}
	const runNumber = await claimKnowledgeRun(ctx, attempt);
	if (runNumber === null) return null;
	const coverage = knowledgeCoverageOf(accumulated);
	const [authorization, settings] = await Promise.all([
		loadRelationPublicationAuthorization(ctx, {
			skipControlWhenUnqualified: true,
		}),
		loadKnowledgeSettings(ctx, attempt.visitorId),
	]);
	return {
		kind: "Generate" as const,
		mode: "Citation" as const,
		reading: parseSupportedReading(
			readingValue(storedReading, storedLemma),
		),
		...(attempt.contextHint !== undefined
			? { contextHint: attempt.contextHint }
			: {}),
		existingKnowledge: coverage.knowledge,
		checkedRelationKinds: [...coverage.checkedRelationKinds],
		runNumber,
		translationLanguages: [...missing.translationLanguages],
		semanticRelationsSettings: settings.semanticRelations,
		topUpOnly: !missing.base,
		pendingValencyTopUp: false,
		origin: "New" as const,
		authorization,
	};
}
