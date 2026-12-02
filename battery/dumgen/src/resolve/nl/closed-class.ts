/**
 * Dutch closed-class grammar resolution (`DET` and `PRON`): maps a unit's
 * spelling to authored candidates in `dutchInventory.members` (plus applicable
 * authored ADR 0046 PRON Syncretisms), resolves uniquely with zero LLM calls
 * when unambiguous, and asks one jev Choice when multiple cells share the
 * spelling (e.g., `ze`, `zij`, `die`, `deze`, `het`, `u`, `jullie`).
 */
import {
	type AuthoredMember,
	dutchClitics,
	dutchInventory,
} from "dumcorpus/inventories";
import { foldCase, isSyncretism, lemmaIdentityKey } from "dumling";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import { InvalidModelOutput, type ProviderFailure } from "../../errors.js";
import { type Ask, choice, choiceOf } from "../../segment/ask.js";
import {
	type DutchClosedRealization,
	dutchClosedRealizationsFor,
} from "../../segment/nl/closed-class.js";
import {
	dutchFrozenSAdverbNouns,
	dutchWordOf,
	findAdjacentDutchFusion,
	normalizeDutchApostrophe,
} from "../../segment/nl/normalize.js";
import type { Segment, Unit } from "../../segment/segmented-sentence.js";
import type { NeighbourSentences } from "../types.js";

export type DutchClosedOutcome =
	| { readonly _tag: "Attestation"; readonly attestation: unknown }
	| { readonly _tag: "Unresolved"; readonly reason: string }
	| { readonly _tag: "CatalogMiss"; readonly message: string };

/** Whether `segments[segmentIndex]` is the frozen `'s` of `'s morgens`/`'s avonds`/... */
function isFrozenSAt(
	segments: readonly Segment[],
	segmentIndex: number,
): boolean {
	const seg = segments[segmentIndex];
	if (!seg || foldCase(normalizeDutchApostrophe(seg.text), "nl") !== "'s")
		return false;
	for (let i = segmentIndex + 1; i < segments.length; i++) {
		const next = segments[i];
		if (!next) break;
		if (next.kind === "Whitespace") continue;
		return (
			next.kind === "ResolvableText" &&
			dutchFrozenSAdverbNouns.has(dutchWordOf(next))
		);
	}
	return false;
}

/** Builds a Dumling member object for one Dutch token, respecting Standard/Shorthand/Fused orthography (nl/ADR-0010). */
export function dutchMemberFor(
	segments: readonly Segment[],
	segmentIndex: number,
): Record<string, unknown> {
	const seg = segments[segmentIndex];
	if (!seg) throw Error(`Missing segment at index ${segmentIndex}`);

	const fusion = findAdjacentDutchFusion(segments, segmentIndex);
	if (fusion) {
		return {
			attested: seg.text,
			orthography: "Fused",
			fusion: {
				spelling: fusion.spelling,
				components: fusion.components.map((c) => ({ ...c })),
			},
			component: fusion.component,
		};
	}

	const key = foldCase(normalizeDutchApostrophe(seg.text), "nl");
	if (isFrozenSAt(segments, segmentIndex)) {
		return { attested: seg.text, orthography: "Standard" };
	}
	if (Object.hasOwn(dutchClitics, key)) {
		return { attested: seg.text, orthography: "Shorthand" };
	}
	return { attested: seg.text, orthography: "Standard" };
}

function buildClosedAttestation(
	segments: readonly Segment[],
	unit: Unit,
	chosen: DutchClosedRealization,
	lemmaOverride?: Dumling.Lemma<"nl">,
): Record<string, unknown> {
	const lemma = lemmaOverride ?? chosen.member.lemma;
	const segIdx = unit.segments[0] ?? 0;
	const member = dutchMemberFor(segments, segIdx);
	const surface: Record<string, unknown> = {
		unitKind: "Surface",
		language: "nl",
		lemma,
		normalizedSurface: chosen.normalizedSurface,
		spelling: { kind: chosen.spellingKind },
		surfaceFeatures: null,
		inflectionalFeatures: chosen.surfaceFeatures,
	};
	return {
		unitKind: "Attestation",
		members: [member],
		realizationCoverage: "Full",
		...(lemma.kind === "PRON" ? { articleEvidence: null } : {}),
		surface,
	};
}

function describeCandidate(option: DutchClosedRealization): string {
	const { lemma, knowledge } = option.member;
	const core = Object.entries(lemma.coreFeatures)
		.filter(([, v]) => v !== null)
		.map(([k, v]) => `${k}=${String(v)}`)
		.join(", ");
	const def = knowledge.definition ? ` — ${knowledge.definition}` : "";
	return `${lemma.kind} "${lemma.canonicalForm}" (${core})${def}`;
}

type AuthoredDutchSyncretism = {
	readonly member: AuthoredMember<"nl">;
	readonly unitKeys: readonly string[];
};

let cachedDutchSyncretisms: readonly AuthoredDutchSyncretism[] | undefined;

function dutchSyncretisms(): readonly AuthoredDutchSyncretism[] {
	cachedDutchSyncretisms ??= dutchInventory.members.flatMap((member) =>
		isSyncretism(member.lemma)
			? [
					{
						member,
						unitKeys:
							member.lemma.syncretized.map(lemmaIdentityKey),
					},
				]
			: [],
	);
	return cachedDutchSyncretisms;
}

/** Finds every authored ADR 0046 Dutch PRON Syncretism whose syncretized cells are all among `options`. */
function matchingSyncretisms(
	options: readonly DutchClosedRealization[],
): readonly {
	readonly member: AuthoredMember<"nl">;
	readonly first: DutchClosedRealization;
}[] {
	const byKey = new Map<string, DutchClosedRealization>();
	for (const opt of options) {
		if (opt.surfaceFeatures !== null) continue;
		const key = lemmaIdentityKey(opt.member.lemma);
		if (!byKey.has(key)) byKey.set(key, opt);
	}
	if (byKey.size < 2) return [];
	const found: {
		readonly member: AuthoredMember<"nl">;
		readonly first: DutchClosedRealization;
	}[] = [];
	for (const { member, unitKeys } of dutchSyncretisms()) {
		if (!unitKeys.every((key) => byKey.has(key))) continue;
		const firstKey = unitKeys[0];
		const first = firstKey ? byKey.get(firstKey) : undefined;
		if (first) found.push({ member, first });
	}
	return found;
}

function lookupUniqueCandidates(
	seg: Segment,
	unit: Unit,
	kind: "DET" | "PRON",
): readonly DutchClosedRealization[] {
	let options = dutchClosedRealizationsFor(seg.surface ?? seg.text, kind);
	if (options.length === 0 && seg.surface) {
		options = dutchClosedRealizationsFor(seg.text, kind);
	}
	if (unit.identity && options.length > 1) {
		const id = unit.identity;
		const filtered = options.filter(({ member }) => {
			const core: Readonly<Record<string, unknown>> =
				member.lemma.coreFeatures;
			return (
				member.lemma.canonicalForm === id.canonicalForm &&
				(core.pronType ?? null) === id.pronType &&
				(id.poss === undefined || core.poss === id.poss)
			);
		});
		if (filtered.length > 0) options = filtered;
	}
	const uniqueByLemma: DutchClosedRealization[] = [];
	const seenLemmas = new Set<string>();
	for (const opt of options) {
		const k = `${opt.member.lemma.canonicalForm}|${JSON.stringify(opt.member.lemma.coreFeatures)}|${JSON.stringify(opt.surfaceFeatures)}`;
		if (!seenLemmas.has(k)) {
			seenLemmas.add(k);
			uniqueByLemma.push(opt);
		}
	}
	return uniqueByLemma;
}

type CellOptionEntry = {
	readonly opt: DutchClosedRealization;
	readonly lemma?: Dumling.Lemma<"nl">;
};

function buildClosedCellOptions(
	uniqueByLemma: readonly DutchClosedRealization[],
): {
	readonly criteria: Record<string, string>;
	readonly optionMap: ReadonlyMap<string, CellOptionEntry>;
} {
	const syncretisms = matchingSyncretisms(uniqueByLemma);
	const criteria: Record<string, string> = {};
	const optionMap = new Map<string, CellOptionEntry>();
	for (const [idx, opt] of uniqueByLemma.entries()) {
		const key = `c${idx}`;
		criteria[key] = describeCandidate(opt);
		optionMap.set(key, { opt });
	}
	for (const [idx, syn] of syncretisms.entries()) {
		const key = `s${idx}`;
		criteria[key] =
			`Ambiguous in context (Syncretism): ${syn.member.knowledge.definition ?? syn.member.lemma.canonicalForm}`;
		optionMap.set(key, { opt: syn.first, lemma: syn.member.lemma });
	}
	criteria.Unresolved = "Cannot determine from this sentence and context";
	return { criteria, optionMap };
}

/** Resolves a closed Dutch `DET` or `PRON` unit against `dutchInventory`. */
export const resolveDutchClosedClass = (
	sentenceText: string,
	segments: readonly Segment[],
	unit: Unit,
	neighbours: NeighbourSentences,
	ask: Ask,
): Effect.Effect<
	DutchClosedOutcome | undefined,
	ProviderFailure | InvalidModelOutput
> =>
	Effect.gen(function* () {
		if (unit.route === "Unresolved") return undefined;
		const { family, kind } = unit.route;
		if (family !== "Lexeme" || (kind !== "DET" && kind !== "PRON"))
			return undefined;
		if (unit.segments.length !== 1) {
			return {
				_tag: "CatalogMiss",
				message: `Closed Dutch ${kind} expects a single token`,
			};
		}
		const seg = segments[unit.segments[0] ?? 0];
		if (!seg) {
			return {
				_tag: "CatalogMiss",
				message: `Missing segment for Dutch ${kind}`,
			};
		}
		const uniqueByLemma = lookupUniqueCandidates(seg, unit, kind);
		const only = uniqueByLemma[0];
		if (!only) {
			return {
				_tag: "CatalogMiss",
				message: `No authored Dutch ${kind} matches spelling ${JSON.stringify(seg.text)}`,
			};
		}
		if (uniqueByLemma.length === 1) {
			return {
				_tag: "Attestation",
				attestation: buildClosedAttestation(segments, unit, only),
			};
		}

		const { criteria, optionMap } = buildClosedCellOptions(uniqueByLemma);
		const answers = yield* ask({
			stage: "nl-closed-cell",
			state: {
				sentence: sentenceText,
				target: seg.text,
				...(neighbours.before ? { before: neighbours.before } : {}),
				...(neighbours.after ? { after: neighbours.after } : {}),
			},
			questions: {
				cell: choice(
					`In Dutch sentence ${JSON.stringify(sentenceText)}, which exact grammatical cell does ${kind} ${JSON.stringify(seg.text)} realize? Pick a Syncretism option ONLY when neither this sentence nor its neighbours settle gender/number.`,
					criteria,
				),
			},
		});
		const picked = choiceOf(answers, "cell");
		if (picked.choice === "Unresolved") {
			return { _tag: "Unresolved", reason: "JudgeUnresolved" };
		}
		const match = optionMap.get(picked.choice);
		if (!match) {
			return yield* new InvalidModelOutput({
				stage: "nl-closed-cell",
				message: `Unexpected choice ${picked.choice}`,
			});
		}
		return {
			_tag: "Attestation",
			attestation: buildClosedAttestation(
				segments,
				unit,
				match.opt,
				match.lemma,
			),
		};
	});
