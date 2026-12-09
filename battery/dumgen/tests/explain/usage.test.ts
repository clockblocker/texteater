import { expect } from "bun:test";
import { testEffect } from "common-utils/effect-test";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import type { LunaAsk, LunaRequest, LunaResponse } from "../../src/luna.js";
import { operations } from "../../src/operations.js";
import type { JevAsk } from "../../src/segment/jev.js";
import { liveOver } from "../live-over.js";

const unusedJev: JevAsk = async () => {
	throw new Error("explain.usage never calls Jev");
};

function fakeLuna(output: unknown | ((request: LunaRequest) => unknown)): {
	readonly ask: LunaAsk;
	readonly sent: LunaRequest[];
} {
	const sent: LunaRequest[] = [];
	const ask: LunaAsk = async (request): Promise<LunaResponse> => {
		sent.push(request);
		const value = typeof output === "function" ? output(request) : output;
		return {
			output: value,
		};
	};
	return { ask, sent };
}

testEffect(
	"explain.usage resurfaces a dismissed matching Authored Guide at $0 without calling Luna (#1419)",
	() =>
		Effect.gen(function* () {
			const luna = fakeLuna({
				headline: "Should never be called",
				body: "Should never be called",
				linkedGuideId: "",
			});
			const result = yield* operations.explain
				.usage({
					language: "de",
					markedPassage: "Heute <target>gibt es</target> Regen.",
					into: "en",
					dismissedMatchingGuideIds: ["de/es-gibt"],
				})
				.pipe(
					Effect.provide(
						liveOver({ jev: unusedJev, luna: luna.ask }),
					),
				);

			expect(result).toEqual({
				kind: "ResurfacedGuide",
				guideId: "de/es-gibt",
			});
			expect(luna.sent).toHaveLength(0);
		}),
);

testEffect(
	"explain.usage explains an uncovered pattern and keeps only verified catalog Guide deep-links (#1419)",
	() =>
		Effect.gen(function* () {
			const validLuna = fakeLuna({
				headline: "Impersonal 'es gibt'",
				body: "Here 'es' is a fixed dummy subject and 'Regen' is in the Accusative.",
				linkedGuideId: "de/es-gibt",
			});
			const verified = yield* operations.explain
				.usage({
					language: "de",
					markedPassage: "Heute <target>gibt es</target> Regen.",
					into: "en",
					catalogGuides: [
						{
							guideId: "de/es-gibt",
							title: "es gibt",
							oneLiner: "There is / there are + Accusative.",
						},
					],
				})
				.pipe(
					Effect.provide(
						liveOver({ jev: unusedJev, luna: validLuna.ask }),
					),
				);

			expect(verified).toEqual({
				kind: "Explained",
				headline: "Impersonal 'es gibt'",
				body: "Here 'es' is a fixed dummy subject and 'Regen' is in the Accusative.",
				linkedGuideId: "de/es-gibt",
			});
			expect(validLuna.sent).toHaveLength(1);

			// Hallucinated guide ID is stripped strictly.
			const hallucinatingLuna = fakeLuna({
				headline: "Modal nuance",
				body: "Softens the request.",
				linkedGuideId: "de/nonexistent-guide-999",
			});
			const stripped = yield* operations.explain
				.usage({
					language: "de",
					markedPassage: "Komm <target>mal</target> her!",
					into: "en",
					catalogGuides: [
						{
							guideId: "de/modal-particles",
							title: "Modal particles",
							oneLiner: "Color the speaker's attitude.",
						},
					],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: unusedJev,
							luna: hallucinatingLuna.ask,
						}),
					),
				);

			expect(stripped).toEqual({
				kind: "Explained",
				headline: "Modal nuance",
				body: "Softens the request.",
			});
		}),
);

testEffect("explain.usage dies on missing <target> span", () =>
	Effect.gen(function* () {
		const luna = fakeLuna({});
		const exit = yield* operations.explain
			.usage({
				language: "de",
				markedPassage: "Es gibt Kaffee.",
				into: "en",
			})
			.pipe(
				Effect.provide(liveOver({ jev: unusedJev, luna: luna.ask })),
				Effect.exit,
			);
		expect(Exit.isFailure(exit)).toBe(true);
		if (Exit.isFailure(exit)) {
			expect(Cause.hasDies(exit.cause)).toBe(true);
		}
		expect(luna.sent).toHaveLength(0);
	}),
);
