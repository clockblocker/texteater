/**
 * Open-route German pragmatic metadata (`register`, `attitude`, `variety`)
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
import type { KnowledgeChange } from "../types.js";

export type PragmaticRequest = {
	readonly register: boolean;
	readonly attitude: boolean;
	readonly variety: boolean;
};

const registerCriteria: Readonly<Record<Dumrel.Register, string>> = {
	Neutral:
		"Standard everyday or general-purpose German with no marked register.",
	Colloquial:
		"Informal spoken or everyday colloquial German (umgangssprachlich).",
	Slang: "Subcultural, youth, or strongly informal slang (salopp / Jugendsprache).",
	Vulgar: "Coarse, taboo, or profane register (vulgär / derb).",
	Formal: "Elevated, official, academic, or bureaucratic register (gehoben / amtlich).",
	Literary:
		"Poetic or literary-bookish register (dichterisch / bildungssprachlich).",
	Archaic:
		"Dated or archaic usage no longer current in modern prose (veraltet).",
};

const attitudeCriteria: Readonly<Record<Dumrel.Attitude | "Neutral", string>> =
	{
		Neutral: "No intrinsic evaluative slant.",
		Pejorative:
			"Inherently derogatory, dismissive, or contemptuous (abwertend).",
		Jocular: "Inherently playful, ironic, or humorous (scherzhaft).",
		Euphemistic:
			"Deliberately indirect softening of a harsh or taboo concept (verhüllend).",
		Affectionate:
			"Inherently tender, endearing, or fond (kosewort / liebevoll).",
	};

const germanVarietyCriteria = {
	PanGerman:
		"Standard across the German-speaking area with no regional restriction.",
	DE: "Primarily Germany-specific (Deutschland / bundesdeutsch).",
	AT: "Primarily Austrian German (österreichisch).",
	CH: "Primarily Swiss Standard German (schweizerisch / Helvetismus).",
} as const;

const germanRegionalVarieties = ["DE", "AT", "CH"] as const;

export const produceGermanPragmatics = (
	context: AspectContext<"de">,
	requested: PragmaticRequest,
): Effect.Effect<readonly KnowledgeChange<"de">[], AspectError> =>
	Effect.gen(function* () {
		const questions: Record<string, Question> = {};
		if (requested.register) {
			questions.register = choice(
				"Which register best fits this German Reading as a whole (Duden/DWDS usage label)?",
				registerCriteria,
			);
		}
		if (requested.attitude) {
			questions.attitude = choice(
				"Does this German Reading carry an inherent pragmatic attitude/stance?",
				attitudeCriteria,
			);
		}
		if (requested.variety) {
			questions.variety = choice(
				"Is this German Reading regionally restricted to a specific DACH variety?",
				germanVarietyCriteria,
			);
		}
		if (Object.keys(questions).length === 0) return [];
		const answers = yield* context.ask({
			stage: "pragmatics",
			state: judgeState(context, {
				policy: "Judge the Reading's stable dictionary usage labels (register, inherent attitude, regional DACH variety) for the Lemma itself in its Emoji Description sense — NEVER from the style, genre, or tone of `markedSentence`. An ordinary everyday word appearing inside a literary novel or casual speech is still Neutral; only pick Colloquial, Slang, Vulgar, Formal, Literary, or Archaic when Duden/DWDS would put that usage label on the headword itself. Proper names are Neutral.",
			}),
			questions,
		});
		const changes: KnowledgeChange<"de">[] = [];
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
			const variety = germanRegionalVarieties.find(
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
