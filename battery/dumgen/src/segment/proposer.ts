/**
 * Transport-agnostic Syntactic Proposer contract for `segment.inUnits`:
 * schema, cached developer prompt, dense piece-input formatter, and defensive
 * JSON parser. Lives under `src/segment/` with zero imports of `luna.ts` or
 * any transport, so segmentation stays pure and provider-independent.
 */
import { isRecord } from "common-utils";
import type * as Dumling from "dumling/types";
import type * as Effect from "effect/Effect";
import type { AskFailure } from "./ask.js";

const PROPOSAL_RELATIONS = [
	"article-head",
	"verbal-complex",
	"governed-prep",
	"lexical-reflexive",
	"expletive",
	"locution",
	"saying",
	"correlator",
	"circumposition",
	"split-adverb",
	"spelled-apart",
	"name",
	"construct-compound",
	"possessive-clitic",
] as const;

export type ProposalRelation = (typeof PROPOSAL_RELATIONS)[number];

const VERB_SUBKINDS = [
	"auxiliary",
	"separable-particle",
	"passive",
	"state-ambiguous",
	"causative-lassen",
	"modal-passive",
	"recipient-passive",
	"phrasal-particle",
] as const;

export type VerbSubkind = (typeof VERB_SUBKINDS)[number];

export type ClauseSpan = {
	readonly start: number;
	readonly end: number;
};

export type ProposalItem = {
	readonly members: readonly number[];
	readonly relation: ProposalRelation;
	readonly head: number | null;
	readonly dependent: number | null;
	readonly verbSubkind: VerbSubkind | null;
	readonly subMembers: readonly (readonly number[])[] | null;
};

type BorderlineItem = {
	readonly members: readonly number[];
	readonly relation: ProposalRelation;
	readonly head: number | null;
	readonly dependent: number | null;
	readonly subMembers: readonly (readonly number[])[] | null;
};

export type SyntacticProposal = {
	readonly clauses: readonly ClauseSpan[];
	readonly proposals: readonly ProposalItem[];
	readonly borderline: readonly BorderlineItem[];
};

export const EMPTY_PROPOSAL: SyntacticProposal = {
	clauses: [],
	proposals: [],
	borderline: [],
};

/** One structured syntactic proposal request sent through the host's proposer port. */
export type ProposeRequest = {
	readonly stage: string;
	readonly systemPrompt: string;
	readonly input: string;
	readonly outputSchema: Readonly<Record<string, unknown>>;
	readonly strict: true;
	readonly cachePrompt: true;
	readonly maxOutputTokens: number;
};

/** Effect port for Step 1 of `segment.inUnits`: returns a parsed `SyntacticProposal`. */
export type Propose = ((
	request: ProposeRequest,
) => Effect.Effect<SyntacticProposal, AskFailure>) & {
	readonly reasoningEnabled?: boolean;
};

const DIRECTED_BINARY_RELATIONS = [
	"article-head",
	"governed-prep",
	"lexical-reflexive",
	"expletive",
	"possessive-clitic",
] as const;

const WHOLE_UNIT_RELATIONS = [
	"saying",
	"correlator",
	"circumposition",
	"split-adverb",
	"spelled-apart",
	"name",
	"construct-compound",
] as const;

const VERB_SUBKIND_ENUM = [...VERB_SUBKINDS];
const VALID_RELATIONS = new Set<string>(PROPOSAL_RELATIONS);
const VALID_SUBKINDS = new Set<string>(VERB_SUBKINDS);

const DIRECTED_BINARY_BRANCH = {
	type: "object",
	additionalProperties: false,
	required: ["relation", "head", "dependent"],
	properties: {
		relation: {
			type: "string",
			enum: [...DIRECTED_BINARY_RELATIONS],
		},
		head: { type: "integer" },
		dependent: { type: "integer" },
	},
} as const;

const LOCUTION_BRANCH = {
	type: "object",
	additionalProperties: false,
	required: ["relation", "members", "head", "subMembers"],
	properties: {
		relation: { type: "string", enum: ["locution"] },
		members: { type: "array", items: { type: "integer" } },
		head: { type: ["integer", "null"] },
		subMembers: {
			type: "array",
			items: { type: "array", items: { type: "integer" } },
		},
	},
} as const;

const WHOLE_UNIT_BRANCH = {
	type: "object",
	additionalProperties: false,
	required: ["relation", "members"],
	properties: {
		relation: {
			type: "string",
			enum: [...WHOLE_UNIT_RELATIONS],
		},
		members: { type: "array", items: { type: "integer" } },
	},
} as const;

/**
 * OpenAI Responses API `strict: true` JSON Schema for `SyntacticProposal`.
 * Uses relation-discriminated `anyOf` branches so each proposal/borderline
 * item emits only the fields its relation uses (no `null` filler fields and
 * no redundant `members` array on binary `head`/`dependent` links), cutting
 * output tokens by ~35–39% while keeping strict validation.
 */
export const PROPOSAL_JSON_SCHEMA: Readonly<Record<string, unknown>> = {
	type: "object",
	additionalProperties: false,
	required: ["clauses", "proposals", "borderline"],
	properties: {
		clauses: {
			type: "array",
			description:
				"Syntactic clause intervals [start, end] over 1-based dense piece IDs, separating embedded/relative/parenthetical clauses from surrounding clauses.",
			items: {
				type: "object",
				additionalProperties: false,
				required: ["start", "end"],
				properties: {
					start: { type: "integer" },
					end: { type: "integer" },
				},
			},
		},
		proposals: {
			type: "array",
			description:
				"Non-singleton syntactic units ONLY (length >= 2, ascending 1-based piece IDs). NEVER emit singletons.",
			items: {
				anyOf: [
					DIRECTED_BINARY_BRANCH,
					{
						type: "object",
						additionalProperties: false,
						required: [
							"relation",
							"head",
							"dependent",
							"verbSubkind",
						],
						properties: {
							relation: {
								type: "string",
								enum: ["verbal-complex"],
							},
							head: { type: "integer" },
							dependent: { type: "integer" },
							verbSubkind: {
								type: "string",
								enum: VERB_SUBKIND_ENUM,
							},
						},
					},
					LOCUTION_BRANCH,
					WHOLE_UNIT_BRANCH,
				],
			},
		},
		borderline: {
			type: "array",
			description:
				"Plausible but uncertain multi-piece candidates to be verified by the downstream Rule Auditor (e.g. potential governed prep vs adjunct, state passive vs perfect, idiom vs literal, separable particle vs adverb).",
			items: {
				anyOf: [
					DIRECTED_BINARY_BRANCH,
					{
						type: "object",
						additionalProperties: false,
						required: ["relation", "head", "dependent"],
						properties: {
							relation: {
								type: "string",
								enum: ["verbal-complex"],
							},
							head: { type: "integer" },
							dependent: { type: "integer" },
						},
					},
					LOCUTION_BRANCH,
					WHOLE_UNIT_BRANCH,
				],
			},
		},
	},
};

function parseMembers(value: unknown): number[] {
	if (!Array.isArray(value)) return [];
	return [...new Set(value.map(Number))]
		.filter((n) => Number.isInteger(n) && n >= 1)
		.sort((a, b) => a - b);
}

function parseSubMembers(value: unknown): number[][] | null {
	if (!Array.isArray(value)) return null;
	const parsed = value.map(parseMembers).filter((chunk) => chunk.length > 0);
	return parsed.length > 0 ? parsed : null;
}

function parseOptInt(value: unknown): number | null {
	if (value === null || value === undefined) return null;
	const n = Number(value);
	return Number.isInteger(n) && n >= 1 ? n : null;
}

function parseClauses(raw: unknown): ClauseSpan[] {
	if (!Array.isArray(raw)) return [];
	const out: ClauseSpan[] = [];
	for (const item of raw) {
		if (!isRecord(item)) continue;
		const start = Number(item.start);
		const end = Number(item.end);
		if (
			Number.isInteger(start) &&
			Number.isInteger(end) &&
			start >= 1 &&
			end >= start
		) {
			out.push({ start, end });
		}
	}
	return out;
}

function resolveItemMembers(
	rawMembers: unknown,
	head: number | null,
	dependent: number | null,
): number[] {
	const explicit = parseMembers(rawMembers);
	if (explicit.length >= 2) return explicit;
	if (head !== null && dependent !== null && head !== dependent) {
		return head < dependent ? [head, dependent] : [dependent, head];
	}
	return explicit;
}

function parseProposalItems(raw: unknown): ProposalItem[] {
	if (!Array.isArray(raw)) return [];
	const out: ProposalItem[] = [];
	for (const item of raw) {
		if (!isRecord(item)) continue;
		const rel = typeof item.relation === "string" ? item.relation : "";
		if (!VALID_RELATIONS.has(rel)) continue;
		const head = parseOptInt(item.head);
		const dependent = parseOptInt(item.dependent);
		const members = resolveItemMembers(item.members, head, dependent);
		if (members.length < 2) continue;
		const subkind =
			typeof item.verbSubkind === "string" &&
			VALID_SUBKINDS.has(item.verbSubkind)
				? (item.verbSubkind as VerbSubkind)
				: null;
		out.push({
			members,
			relation: rel as ProposalRelation,
			head,
			dependent,
			verbSubkind: subkind,
			subMembers: parseSubMembers(item.subMembers),
		});
	}
	return out;
}

function parseBorderlineItems(raw: unknown): BorderlineItem[] {
	if (!Array.isArray(raw)) return [];
	const out: BorderlineItem[] = [];
	for (const item of raw) {
		if (!isRecord(item)) continue;
		const rel = typeof item.relation === "string" ? item.relation : "";
		if (!VALID_RELATIONS.has(rel)) continue;
		const head = parseOptInt(item.head);
		const dependent = parseOptInt(item.dependent);
		const members = resolveItemMembers(item.members, head, dependent);
		if (members.length < 2) continue;
		out.push({
			members,
			relation: rel as ProposalRelation,
			head,
			dependent,
			subMembers: parseSubMembers(item.subMembers),
		});
	}
	return out;
}

/**
 * Validates and normalizes a raw proposer payload (`{ clauses, proposals,
 * borderline }`), returning `undefined` when the top-level object is missing
 * its required arrays so the caller raises `InvalidModelOutput`.
 */
export function parseSyntacticProposal(
	raw: unknown,
): SyntacticProposal | undefined {
	if (!isRecord(raw)) return undefined;
	if (
		!Array.isArray(raw.clauses) ||
		!Array.isArray(raw.proposals) ||
		!Array.isArray(raw.borderline)
	) {
		return undefined;
	}
	return {
		clauses: parseClauses(raw.clauses),
		proposals: parseProposalItems(raw.proposals),
		borderline: parseBorderlineItems(raw.borderline),
	};
}

/** Formats one sentence and its dense 1-based pieces as the proposer's user message. */
export function formatProposerInput(
	language: Dumling.Language,
	text: string,
	pieces: readonly {
		readonly id: number;
		readonly text: string;
		readonly surface: string;
		readonly fusedWord?: string;
	}[],
): string {
	const lines: string[] = [
		`language: ${language}`,
		`sentence: ${text}`,
		"pieces:",
	];
	for (const piece of pieces) {
		const tags: string[] = [];
		if (piece.surface !== piece.text) {
			tags.push(`surface=${JSON.stringify(piece.surface)}`);
		}
		if (piece.fusedWord) {
			tags.push(`fused=${JSON.stringify(piece.fusedWord)}`);
		}
		const suffix = tags.length > 0 ? ` (${tags.join(", ")})` : "";
		lines.push(`${piece.id}: ${JSON.stringify(piece.text)}${suffix}`);
	}
	return lines.join("\n");
}
