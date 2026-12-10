/**
 * Concrete Dutch Valency Pattern extraction (nl/ADR-0009, ADR 0034, ADR 0052):
 * Luna writes one concrete caseless Dutch Valency Pattern in notation
 * (`S O`, `S op NP`, `S zich O`, `S te+Inf`, `S op dat`, `S ergens`, `het IO aan NP`, `-`),
 * checked strictly against `dutchPatternRegex` and validated complement-by-complement
 * by Dumrel, then anchored to `valencyEvidence` and settled against the 🪞 marker.
 */
import { dutchCorePrepositions, reflexiveMarker } from "dumcorpus/inventories";
import type * as Dumling from "dumling/types";
import { allowedComplementKinds, applyKnowledgeChange } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import type { InvalidModelOutput } from "../../errors.js";
import {
	type AspectContext,
	type AspectError,
	checkedChanges,
	unusable,
	write,
} from "../context.js";
import type {
	KnowledgeChange,
	KnowledgeFailure,
	KnowledgeOrigin,
} from "../types.js";
import { dutchShared } from "./prompts.js";
import {
	canonicalizeDutchPattern,
	dutchPatternRegex,
	type ProposedDutchComplement,
	parseDutchPattern,
} from "./valency-notation.js";

const dutchValencyPrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	"Extract the concrete caseless Dutch Valency Pattern that <TARGET> actually realizes in `markedSentence` under this Reading's meaning. List ONLY the governed complements present in this sentence — never add optional complements this sentence omits and never list unencountered alternatives.",
	"Write one concrete pattern in Dutch valency notation, separated by single spaces, with no parentheses and no | alternatives:",
	"- `S` = Subject. A verb's pattern (including verbal Locutions) opens with `S`, even in an imperative, infinitive or passive (map a passive subject back to `O` or `IO`). Only an impersonal verb whose subject is purely expletive `het` omits `S` (`het regent` → `-`; impersonal verb with a complement opens with `het`: `het IO aan NP`).",
	"- `O` = DirectObject (lijdend voorwerp); `IO` = IndirectObject (meewerkend voorwerp without `aan`/`voor`: «hij geeft haar een boek» → `S IO O`).",
	"- `<prep> NP` = governed Preposition complement realized in `markedSentence` («wachten op de trein» → `S op NP`; «denken aan hem» → `S aan NP`; «houden van koffie» → `S van NP`).",
	"- `zich` = lexical Reflexive («zich herinneren» → `S zich O`; inside a fixed phrase after its preposition: `op zich`). A 🪞 Reading always includes `zich`. Without 🪞, a reflexive pronoun replaceable by another object is `O` or `IO`.",
	"- `dat`, `of`, `w`, `te+Inf`, `Inf` = governed Clause complement (`proberen` + `te+Inf` → `S te+Inf`; `willen` + bare infinitive → `S Inf`). When a pronominal adverb (`erop`, `eraan`, `daarop`, `er … op`) anticipates a clause («erop rekenen dat …», «erover nadenken of …»), prefix the clause with that preposition: `op dat`, `over of`, `op te+Inf` instead of a separate `<prep> NP`.",
	"- `ergens` (place), `ergens naartoe` (direction), `op een manier` (manner), `zolang` (duration), `zoveel` (measure) = governed Adverbial complement (leave out free adjuncts of time, place, manner or cause).",
	"- `ADJ`, `als ADJ`, `voor ADJ` = governed Predicative complement («eruitzien»: `S ADJ`; «beschouwen als»: `S O als ADJ`; «houden voor»: `S O voor ADJ`).",
	"- An adjective's pattern omits `S` when used predicatively (`trots op haar` → `op NP`; bare `groot` → `-`). A noun's pattern holds only prepositions and clauses it governs (`angst voor honden` → `voor NP`; bare `huis` → `-`). Fixed parts (separable prefix `op`, expletive `het`, a Locution's own words) are never complements. Write `-` when no governed complement is realized.",
	"Use only the complement kinds `complementKinds` names. Answer with the concrete pattern alone.",
	"Examples: wachten ⏳: S op NP; opbellen 📞: S O; herinneren 🪞🧠: S zich O; regenen 🌧: -; geven 🎁: S IO O; proberen 🎯: S te+Inf; wonen 🏠: S ergens; trots 🦚: op NP; huis 🏠: -.",
].join("\n");

export const dutchValencyCoveragePolicy = {
	task: "`reading` names one Reading of a Dutch Lemma: `lemma` is its Canonical Form, and its `emojiDescription` names the Reading's one meaning. `markedSentence` marks one occurrence of it with <TARGET>…</TARGET>. Each option is one concrete caseless Dutch Valency Pattern already recorded for this Reading (`S` = Subject, `O` = DirectObject, `IO` = IndirectObject, `zich` = Reflexive, `<prep> NP` = governed preposition, `<prep> dat|of|w|te+Inf|Inf` = clause, `ergens/ergens naartoe/op een manier/zolang/zoveel` = governed adverbial, `ADJ/als ADJ/voor ADJ` = predicative, `het ...` = subjectless verb).",
	matches:
		"Look only at the governed complements `<TARGET>` actually realizes in `markedSentence` (converting a passive subject back to active `O` or `IO`, and ignoring free adjuncts of time, place, manner or cause). An option matches when it lists the exact same set of governed complements realized in this sentence.",
	noMatch:
		"When `<TARGET>` realizes a different complement combination — an extra object, a different governed preposition, a subordinate clause, or fewer complements than every listed option — answer NoMatch rather than picking the nearest option.",
} as const;

export const dutchValencyCoverageQuestion = {
	question:
		"Which recorded Dutch Valency Pattern matches the exact governed complements `<TARGET>` realizes in `markedSentence`? Answer NoMatch if this occurrence realizes a different pattern or no governed complements.",
	noMatch:
		"This occurrence realizes a different pattern than every listed option, or no governed complements",
} as const;

type DutchValencyEvidence = Extract<
	Dumling.Attestation<"nl">,
	{ readonly valencyEvidence: unknown }
>["valencyEvidence"][number];

const patternAnswer = { type: "string", pattern: dutchPatternRegex } as const;

function patternOf(
	stage: string,
	output: unknown,
): readonly ProposedDutchComplement[] | InvalidModelOutput {
	if (typeof output !== "string")
		return unusable(stage, "Luna answered no Dutch valency pattern");
	const read = parseDutchPattern(output);
	return read.ok
		? read.pattern
		: unusable(
				stage,
				`Luna's Dutch valency pattern «${output.slice(0, 120)}» does not read: ${read.error}`,
			);
}

const dutchPrepositionLemma = (
	canonicalForm: string,
): Dumling.Lemma<"nl", "Lexeme", "ADP"> => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "ADP",
	canonicalForm,
	coreFeatures: {},
});

function dutchComplementOf(
	complement: ProposedDutchComplement,
): Dumrel.DutchValencyComplement {
	if (complement.kind === "Preposition")
		return {
			kind: "Preposition",
			preposition: dutchPrepositionLemma(complement.preposition),
		};
	if (complement.kind === "Reflexive")
		return complement.preposition === undefined
			? { kind: "Reflexive" }
			: {
					kind: "Reflexive",
					preposition: dutchPrepositionLemma(complement.preposition),
				};
	if (complement.kind === "Clause")
		return complement.preposition === undefined
			? { kind: "Clause", form: complement.form }
			: {
					kind: "Clause",
					form: complement.form,
					preposition: dutchPrepositionLemma(complement.preposition),
				};
	return complement;
}

function validPattern(
	reading: Dumling.Reading<"nl">,
	proposed: readonly ProposedDutchComplement[],
): {
	readonly kept: Dumrel.DutchValencyComplement[];
	readonly dropped: {
		readonly complement: ProposedDutchComplement;
		readonly reason: string;
	}[];
} {
	const kept: Dumrel.DutchValencyComplement[] = [];
	const dropped: {
		complement: ProposedDutchComplement;
		reason: string;
	}[] = [];
	for (const complement of proposed) {
		const candidate = dutchComplementOf(complement);
		const applied = applyKnowledgeChange({
			source: reading,
			knowledge: {},
			change: {
				kind: "Contribute",
				aspect: "valency",
				value: [[...kept, candidate]],
			},
		});
		if (applied.success) kept.push(candidate);
		else
			dropped.push({
				complement,
				reason: applied.error.message.slice(0, 200),
			});
	}
	return { kept, dropped };
}

function prepositionCovered(
	pattern: readonly Dumrel.DutchValencyComplement[],
	form: string,
): boolean {
	return pattern.some(
		(complement) =>
			(complement.kind === "Preposition" &&
				complement.preposition.canonicalForm === form) ||
			(complement.kind === "Clause" &&
				complement.preposition?.canonicalForm === form),
	);
}

function attestedPrepositions(
	lemma: Dumling.Lemma<"nl">,
	proposed: readonly Dumrel.DutchValencyComplement[],
	evidence: readonly DutchValencyEvidence[],
): {
	readonly added: Dumrel.DutchValencyComplement[];
	readonly failures: KnowledgeFailure[];
} {
	const takesPrepositions = allowedComplementKinds(lemma).some(
		(kind) => kind === "Preposition",
	);
	const added: Dumrel.DutchValencyComplement[] = [];
	const failures: KnowledgeFailure[] = [];
	for (const { complement } of evidence) {
		if (complement.kind !== "Preposition") continue;
		const form = complement.preposition.canonicalForm;
		if (!takesPrepositions) {
			failures.push({
				aspect: "valency",
				leaf: form,
				code: "Unresolved",
				message: `The occurrence attests ${form}, and a ${lemma.family} ${lemma.kind} pattern takes no preposition`,
			});
			continue;
		}
		if (!dutchCorePrepositions.has(form)) {
			failures.push({
				aspect: "valency",
				leaf: form,
				code: "Unresolved",
				message: `The occurrence attests ${form}, which is no core Dutch governable preposition`,
			});
			continue;
		}
		if (prepositionCovered([...proposed, ...added], form)) continue;
		added.push({
			kind: "Preposition",
			preposition: dutchPrepositionLemma(form),
		});
	}
	return { added, failures };
}

type DutchReflexive = Extract<
	Dumrel.DutchValencyComplement,
	{ readonly kind: "Reflexive" }
>;

function settledReflexive(
	reading: Dumling.Reading<"nl">,
	pattern: readonly Dumrel.DutchValencyComplement[],
	evidence: readonly DutchValencyEvidence[],
):
	| {
			readonly pattern: Dumrel.DutchValencyComplement[];
			readonly dropped?: {
				readonly complement: unknown;
				readonly reason: string;
			};
	  }
	| { readonly failure: KnowledgeFailure } {
	const marked =
		"emojiDescription" in reading &&
		reading.emojiDescription.startsWith(reflexiveMarker);
	const proposed = pattern.find(
		(complement): complement is DutchReflexive =>
			complement.kind === "Reflexive",
	);
	const rest = pattern.filter((complement) => complement !== proposed);
	const hasReflexiveEvidence = evidence.some(
		({ complement }) => complement.kind === "Reflexive",
	);

	if (!marked) {
		if (!proposed) return { pattern: [...pattern] };
		if (hasReflexiveEvidence) return { pattern: [...pattern] };
		if (proposed.preposition !== undefined)
			return {
				pattern: rest,
				dropped: {
					complement: proposed,
					reason: `A Reading without ${reflexiveMarker} takes no fixed-phrase Reflexive unless attested`,
				},
			};
		if (rest.some((c) => c.kind === "DirectObject"))
			return {
				pattern: rest,
				dropped: {
					complement: proposed,
					reason: `A Reading without ${reflexiveMarker} has no unattested Reflexive beside a DirectObject`,
				},
			};
		return {
			failure: {
				aspect: "valency",
				leaf: "Reflexive",
				code: "Unresolved",
				message: `A Reading without ${reflexiveMarker} cannot accept an unattested Reflexive complement`,
			},
		};
	}

	const reflexive: DutchReflexive = proposed ?? { kind: "Reflexive" };
	return { pattern: [...rest, reflexive] };
}

export const extractDutchValencyPattern = (
	context: AspectContext<"nl">,
	options: {
		readonly anchorEvidence: boolean;
		readonly stage?: string;
	},
): Effect.Effect<
	{
		readonly pattern: Dumrel.ValencyPattern | null;
		readonly failures: KnowledgeFailure[];
	},
	AspectError
> =>
	Effect.gen(function* () {
		const stage = options.stage ?? "valency";
		const proposed = yield* write(
			context,
			stage,
			dutchValencyPrompt,
			{ complementKinds: [...allowedComplementKinds(context.lemma)] },
			patternAnswer,
			(output) => patternOf(stage, output),
			{ strict: true },
		);
		const { kept, dropped } = validPattern(context.reading, proposed);
		if (dropped.length > 0)
			context.log.event({
				name: "DroppedValencyComplements",
				data: { dropped },
			});
		const evidence =
			context.attestation && "valencyEvidence" in context.attestation
				? context.attestation.valencyEvidence
				: [];
		const attested = options.anchorEvidence
			? attestedPrepositions(context.lemma, kept, evidence)
			: { added: [], failures: [] };
		const settled = settledReflexive(
			context.reading,
			[...kept, ...attested.added],
			evidence,
		);
		if ("failure" in settled)
			return {
				pattern: null,
				failures: [...attested.failures, settled.failure],
			};
		if (settled.dropped)
			context.log.event({
				name: "DroppedValencyComplements",
				data: { dropped: [settled.dropped] },
			});
		if (settled.pattern.length === 0)
			return { pattern: null, failures: attested.failures };
		const canonical = canonicalizeDutchPattern(settled.pattern);
		return {
			pattern: canonical,
			failures: attested.failures,
		};
	});

export const produceDutchValency = (
	context: AspectContext<"nl">,
	origin: KnowledgeOrigin,
): Effect.Effect<
	{
		readonly changes: KnowledgeChange<"nl">[];
		readonly failures: KnowledgeFailure[];
	},
	AspectError
> =>
	Effect.gen(function* () {
		const { pattern, failures } = yield* extractDutchValencyPattern(
			context,
			{ anchorEvidence: origin === "New" },
		);
		if (pattern === null) return { changes: [], failures };
		const changes = checkedChanges(context, "valency", [
			{ kind: "Contribute", aspect: "valency", value: [pattern] },
		]);
		if (!Array.isArray(changes)) return yield* changes;
		return { changes, failures };
	});
