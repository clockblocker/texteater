/**
 * Open-route Dutch pragmatic metadata (`register`, `attitude`, `variety`)
 * judged in a single batched `jev` request (ADR 0059).
 */
import type { Question } from "@typesafe-ai/sdk";
import { attitudeValues, registerValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { choice, choiceOf } from "../../segment/ask.js";
import {
	type AspectContext,
	type AspectError,
	judgeState,
} from "../context.js";
import type { PragmaticRequest } from "../de/pragmatics.js";
import type { KnowledgeChange } from "../types.js";

const registerCriteria: Readonly<Record<Dumrel.Register, string>> = {
	Neutral: "Standard everyday Dutch with no marked register.",
	Colloquial: "Informal spoken or colloquial Dutch (spreektaal / informeel).",
	Slang: "Subcultural, youth, or strongly informal slang.",
	Vulgar: "Coarse, taboo, or profane register (vulgair / plat).",
	Formal: "Elevated, official, academic, or bureaucratic register (formeel).",
	Literary: "Poetic or literary-bookish register (literair).",
	Archaic: "Dated or archaic usage (verouderd).",
};

const attitudeCriteria: Readonly<Record<Dumrel.Attitude | "Neutral", string>> =
	{
		Neutral: "No intrinsic evaluative slant.",
		Pejorative:
			"Inherently derogatory or dismissive (pejoratief / neerbuigend).",
		Jocular: "Inherently playful or humorous (schertsend).",
		Euphemistic:
			"Deliberately indirect softening of a harsh concept (eufemistisch).",
		Affectionate: "Inherently tender or endearing (kooswoord).",
	};

const dutchVarietyCriteria = {
	PanDutch: "Standard across the Netherlands and Flanders.",
	NL: "Primarily Netherlands-specific (Nederlands-Nederlands).",
	BE: "Primarily Belgian/Flemish Dutch (Belgisch-Nederlands).",
} as const;

const dutchRegionalVarieties = ["NL", "BE"] as const;

export const produceDutchPragmatics = (
	context: AspectContext<"nl">,
	requested: PragmaticRequest,
): Effect.Effect<readonly KnowledgeChange<"nl">[], AspectError> =>
	Effect.gen(function* () {
		const questions: Record<string, Question> = {};
		if (requested.register) {
			questions.register = choice(
				"Which register best fits this Dutch Reading as a whole (Van Dale/ANW usage label)?",
				registerCriteria,
			);
		}
		if (requested.attitude) {
			questions.attitude = choice(
				"Does this Dutch Reading carry an inherent pragmatic attitude/stance?",
				attitudeCriteria,
			);
		}
		if (requested.variety) {
			questions.variety = choice(
				"Is this Dutch Reading regionally restricted to NL or BE Dutch?",
				dutchVarietyCriteria,
			);
		}
		if (Object.keys(questions).length === 0) return [];
		const answers = yield* context.ask({
			stage: "pragmatics",
			state: judgeState(context, {
				policy: "Judge the Dutch Reading's stable dictionary usage labels (register, inherent attitude, regional NL/BE variety) for the Lemma itself in its Emoji Description sense — NEVER from the style, genre, or tone of `markedSentence`. An ordinary everyday word appearing inside a literary novel or casual speech is still Neutral; only pick Colloquial, Slang, Vulgar, Formal, Literary, or Archaic when Van Dale/ANW would put that usage label on the headword itself. Proper names are Neutral.",
			}),
			questions,
		});
		const changes: KnowledgeChange<"nl">[] = [];
		if (requested.register) {
			const picked = choiceOf(answers, "register").choice;
			const register = registerValues.find((value) => value === picked);
			if (register) {
				changes.push({
					kind: "Contribute",
					aspect: "register",
					value: register,
				});
			}
		}
		if (requested.attitude) {
			const picked = choiceOf(answers, "attitude").choice;
			const attitude = attitudeValues.find((value) => value === picked);
			if (attitude) {
				changes.push({
					kind: "Contribute",
					aspect: "attitude",
					value: attitude,
				});
			}
		}
		if (requested.variety) {
			const picked = choiceOf(answers, "variety").choice;
			const variety = dutchRegionalVarieties.find(
				(value) => value === picked,
			);
			if (variety) {
				changes.push({
					kind: "Contribute",
					aspect: "variety",
					value: [variety],
				});
			}
		}
		return changes;
	});
