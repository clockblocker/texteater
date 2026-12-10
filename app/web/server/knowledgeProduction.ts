import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import type * as Effect from "effect/Effect";
import type { SupportedTargetLanguage } from "../shared/supported-target-language";
import type { ClickEncounter } from "./clickResolution";

/**
 * The Knowledge production port: the model work that fills one Reading's
 * Knowledge from one occurrence. tf-demo owns the request, coverage,
 * publication and dictionary planning around it; Dumgen's
 * `knowledge.produce` does the model work (#883, #887).
 */

/** Which Knowledge aspects and leaves a run asks for: what coverage says is missing. */
export type KnowledgeRequest = Dumrel.KnowledgeRequestMask;

/**
 * One aspect or leaf a run could not produce, and why (#883 point 3). An
 * uncovered authored or Closed Route Reading comes back as a `CatalogMiss`.
 * A Variation Dimension fails only for a run that asked for the Lemma
 * Paradigm, which tf-demo does not yet store (#1232).
 */
export type KnowledgeFailure = {
	readonly aspect:
		| "transcription"
		| "definition"
		| "translations"
		| "semanticRelations"
		| "valency"
		| "source"
		| "breakdown"
		| "locutionType"
		| "sayingType"
		| "formulaRole"
		| "register"
		| "attitude"
		| "variety"
		| "stratum"
		| "keigo"
		| Dumrel.DimensionId;
	readonly leaf?: string;
	readonly code:
		| "ProviderFailure"
		| "InvalidModelOutput"
		| "Unresolved"
		| "CatalogMiss";
	readonly message: string;
};

/** What one run produced: Knowledge changes, pending relations and failures. */
export type KnowledgeProduction = {
	readonly failures: readonly KnowledgeFailure[];
	readonly changes: readonly Dumrel.KnowledgeChange<
		Dumling.Reading<SupportedTargetLanguage>
	>[];
	readonly pendingRelations: readonly (Dumrel.PendingSemanticRelation & {
		readonly target: { readonly language: SupportedTargetLanguage };
	})[];
};

/**
 * One run's input, `knowledge.produce`'s: in Occurrence mode, the Encounter
 * and Attestation (whose `valencyEvidence` is the attested government); in
 * Citation mode (`encounter`/`attestation` omitted, ADR 0050), an optional
 * short `contextHint` (e.g. `"constituent of Meteoritenhagel"`). Also carries
 * the Reading, whether the occurrence created the Reading (`New`) or reused it
 * (`TopUp`), what to produce, and whether to break the Reading down when its
 * Source leaves the Breakdown standing (`breakdown`, `knowledgeBreakdown.ts`).
 */
export type KnowledgeInput = {
	readonly encounter?: ClickEncounter;
	readonly reading: Dumling.Reading<SupportedTargetLanguage>;
	readonly attestation?: Dumling.Attestation<SupportedTargetLanguage>;
	readonly contextHint?: string;
	readonly origin: "New" | "TopUp";
	readonly request: KnowledgeRequest;
	readonly breakdown: boolean;
};

/**
 * `R` is what the producer needs: Dumgen's `Jev | Luna` in production,
 * which the run provides together with its `TraceSink`; nothing for a
 * test's fake.
 */
export type KnowledgeProducer<R = never> = <E>(
	input: KnowledgeInput,
	options: {
		/**
		 * Receives each aspect's changes as soon as it has them, one at a
		 * time; the producer waits for its Effect, and its failure is the
		 * run's only error.
		 */
		readonly onContribution: (
			changes: KnowledgeProduction["changes"],
		) => Effect.Effect<void, E>;
		/**
		 * Whether publication would drop this produced Source for pointing
		 * back (#1279). Such a Source counts as none, so the Reading is still
		 * broken down.
		 */
		readonly sourcePointsBack: (
			change: KnowledgeProduction["changes"][number],
		) => Effect.Effect<boolean, E>;
	},
) => Effect.Effect<KnowledgeProduction, E, R>;
