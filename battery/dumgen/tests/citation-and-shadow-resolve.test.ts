import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import {
	DumgenLive,
	JevTransport,
	LunaTransport,
	operations,
} from "../src/index.js";

function makeFakeDumgen(input: {
	readonly luna?: (stage: string, req: unknown) => unknown;
	readonly jev?: (stage: string, req: unknown) => Record<string, unknown>;
}) {
	return DumgenLive({
		jev: JevTransport.fromAsk(async (req) => {
			const stage = String(
				(req as { state?: { stage?: string } }).state?.stage ?? "",
			);
			const usage = { input_tokens: 10, output_tokens: 10 };
			const model = req.model;
			if (input.jev)
				return { model, answers: input.jev(stage, req), usage };
			return { model, answers: {}, usage };
		}),
		luna: LunaTransport.fromAsk(async (req) => {
			const parsed = req as { input?: { aspect?: string } };
			const stage = parsed.input?.aspect ?? "";
			const value = input.luna ? input.luna(stage, req) : {};
			return {
				output: value,
				metadata: { usage: { input_tokens: 10, output_tokens: 10 } },
			};
		}),
	});
}

describe("Ticket #1465: Citation-mode knowledge.produce, resolve.dictionaryLookup & resolve.morphemeRoot", () => {
	test("knowledge.produce in Citation mode rejects valency without an Attestation and succeeds on definition without an Attestation", async () => {
		const meteoritReading: Dumling.Reading<"de", "Lexeme", "NOUN"> = {
			unitKind: "Reading",
			lemma: {
				unitKind: "Lemma",
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Meteorit",
				coreFeatures: { gender: "Masc" },
			},
			emojiDescription: "☄",
		};

		const layer = makeFakeDumgen({
			luna: () =>
				"Ein Gesteinsbrocken aus dem Weltall, der auf die Erde fällt.",
		});

		// Requesting `valency` without an Attestation must fail as a Defect (ADR 0034).
		const verbReading: Dumling.Reading<"de", "Lexeme", "VERB"> = {
			unitKind: "Reading",
			lemma: {
				unitKind: "Lemma",
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "singen",
				coreFeatures: { hasSepPrefix: null },
			},
			emojiDescription: "🎤",
		};
		await expect(
			Effect.runPromise(
				operations.knowledge
					.produce({
						language: "de",
						reading: verbReading,
						origin: "New",
						contextHint: "Dictionary lookup",
						request: { valency: null },
					})
					.pipe(Effect.provide(layer)),
			),
		).rejects.toThrow(
			"Citation-mode knowledge production cannot produce valency",
		);

		// Requesting `definition` without an Attestation succeeds cleanly!
		const produced = await Effect.runPromise(
			operations.knowledge
				.produce({
					language: "de",
					reading: meteoritReading,
					origin: "New",
					contextHint: "constituent of Meteoritenhagel",
					request: { definition: null },
				})
				.pipe(Effect.provide(layer)),
		);
		expect(produced.failures).toEqual([]);
		expect(produced.changes).toHaveLength(1);
		expect(produced.changes[0]?.aspect).toBe("definition");
	});

	test("resolve.dictionaryLookup validates Lemma coreFeatures, reuses matching stored sense via jev, and honors forceNewReading", async () => {
		const layer = makeFakeDumgen({
			luna: (_stage, req) => {
				const body = req as {
					input?: {
						canonicalForm?: string;
						forceNewReading?: boolean;
					};
				};
				if (
					body.input?.canonicalForm === "See" &&
					body.input?.forceNewReading
				) {
					return {
						resolvable: true,
						canonicalForm: "See",
						coreFeatures: { gender: "Fem" },
						emojiDescription: "🌊",
						senseHint: "open sea or ocean",
					};
				}
				return {
					resolvable: true,
					canonicalForm: "Meteorit",
					coreFeatures: { gender: "Masc" },
					emojiDescription: "🪨",
					senseHint: "space rock reaching Earth",
				};
			},
			jev: () => ({
				match: {
					type: "choice",
					choice: "r0",
					confidence: 0.92,
					probabilities: { r0: 0.92, New: 0.08 },
				},
			}),
		});

		const fresh = await Effect.runPromise(
			operations.resolve
				.dictionaryLookup({
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "Meteorit",
					contextHint: "constituent of Meteoritenhagel",
				})
				.pipe(Effect.provide(layer)),
		);
		expect(fresh._tag).toBe("New");
		if (fresh._tag === "New") {
			expect(fresh.lemma.canonicalForm).toBe("Meteorit");
			expect(fresh.lemma.coreFeatures).toEqual({ gender: "Masc" });
			expect(fresh.emojiDescription).toBe("🪨");
		}

		// When an existing Reading is already stored, jev decides Reuse.
		const reused = await Effect.runPromise(
			operations.resolve
				.dictionaryLookup({
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "Meteorit",
					existingCandidates: [
						{
							lemma: {
								unitKind: "Lemma",
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "Meteorit",
								coreFeatures: { gender: "Masc" },
							},
							readings: [
								{ emojiDescription: "☄", gloss: "meteorite" },
							],
						},
					],
				})
				.pipe(Effect.provide(layer)),
		);
		expect(reused).toEqual({
			_tag: "Reuse",
			lemma: {
				unitKind: "Lemma",
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Meteorit",
				coreFeatures: { gender: "Masc" },
			},
			emojiDescription: "☄",
		});

		// With `forceNewReading: true`, homograph `die See` mints a distinct New Lemma/Reading.
		const forced = await Effect.runPromise(
			operations.resolve
				.dictionaryLookup({
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "See",
					contextHint: "constituent of Seefahrt",
					forceNewReading: true,
					existingCandidates: [
						{
							lemma: {
								unitKind: "Lemma",
								language: "de",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "See",
								coreFeatures: { gender: "Masc" },
							},
							readings: [
								{ emojiDescription: "🏞", gloss: "lake" },
							],
						},
					],
				})
				.pipe(Effect.provide(layer)),
		);
		expect(forced._tag).toBe("New");
		if (forced._tag === "New") {
			expect(forced.lemma.coreFeatures).toEqual({ gender: "Fem" });
			expect(forced.emojiDescription).toBe("🌊");
		}
	});

	test("resolve.morphemeRoot returns a validated Morpheme/Root Lemma with definition and EN/RU glosses", async () => {
		const layer = makeFakeDumgen({
			luna: () => ({
				resolvable: true,
				emojiDescription: "🧠",
				definition:
					"Bound Germanic verbal root historically meaning 'get/hold', surviving in German vergessen ('lose hold of, forget').",
				en: ["get", "hold (bound root)"],
				ru: ["получать", "удерживать (связанный корень)"],
			}),
		});

		const result = await Effect.runPromise(
			operations.resolve
				.morphemeRoot({
					language: "de",
					canonicalForm: "gess",
					exampleWords: ["vergessen"],
				})
				.pipe(Effect.provide(layer)),
		);
		expect(result._tag).toBe("New");
		if (result._tag === "New") {
			expect(result.lemma).toEqual({
				unitKind: "Lemma",
				language: "de",
				family: "Morpheme",
				kind: "Root",
				canonicalForm: "gess",
				coreFeatures: {},
			});
			expect(result.emojiDescription).toBe("🧠");
			expect(result.translations.en).toContain("get");
			expect(result.translations.ru).toContain("получать");
		}
	});
});
