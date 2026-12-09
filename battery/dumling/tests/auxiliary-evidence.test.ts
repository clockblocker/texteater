import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { loadRoutes } from "../codegen/routes.js";
import { parseUnit } from "../src/index.js";
import { unitFixtures } from "./unit-fixtures.js";

const routes = await loadRoutes();
const verbalRouteKeys = [
	"de/Lexeme/VERB",
	"de/Locution/VERB",
	"de/Lexeme/AUX",
] as const;

const allGermanAuxUses = [
	{ canonicalForm: "haben", emojiDescription: "🏁" },
	{ canonicalForm: "haben", emojiDescription: "📌" },
	{ canonicalForm: "sein", emojiDescription: "🏁" },
	{ canonicalForm: "sein", emojiDescription: "📋" },
	{ canonicalForm: "sein", emojiDescription: "⏳" },
	{ canonicalForm: "werden", emojiDescription: "🔮" },
	{ canonicalForm: "werden", emojiDescription: "🔄" },
	{ canonicalForm: "werden", emojiDescription: "💭" },
	{ canonicalForm: "bekommen", emojiDescription: "🎁" },
	{ canonicalForm: "lassen", emojiDescription: "🗣👉" },
] as const;

describe("German verbal Attestation auxiliaryEvidence", () => {
	test("remains optional and accepts all 10 authored AUX Readings and composed pairs", () => {
		for (const key of verbalRouteKeys) {
			const route = routes.find((candidate) => candidate.key === key);
			if (!route) throw Error(`Missing route ${key}`);
			const { Attestation } = unitFixtures(route, z);

			// Omitted auxiliaryEvidence stays valid for backward compatibility.
			expect(parseUnit(Attestation).success, key).toBe(true);
			expect(
				route.schemas.Attestation.safeParse(Attestation).success,
				key,
			).toBe(true);

			// Empty array is accepted.
			expect(
				parseUnit({ ...Attestation, auxiliaryEvidence: [] }).success,
				key,
			).toBe(true);

			// Every authored German AUX Reading parses cleanly.
			for (const entry of allGermanAuxUses) {
				const input = { ...Attestation, auxiliaryEvidence: [entry] };
				const parsed = parseUnit(input);
				expect(parsed.success, `${key} ${entry.canonicalForm}`).toBe(
					true,
				);
				expect(
					route.schemas.Attestation.safeParse(input).success,
					`${key} ${entry.canonicalForm}`,
				).toBe(true);
			}

			// Distinct Readings of the same or different lemmas compose.
			for (const composed of [
				[
					{ canonicalForm: "werden", emojiDescription: "💭" },
					{ canonicalForm: "werden", emojiDescription: "🔄" },
				],
				[
					{ canonicalForm: "haben", emojiDescription: "🏁" },
					{ canonicalForm: "lassen", emojiDescription: "🗣👉" },
				],
			] as const) {
				const input = { ...Attestation, auxiliaryEvidence: composed };
				expect(parseUnit(input).success, key).toBe(true);
				expect(
					route.schemas.Attestation.safeParse(input).success,
					key,
				).toBe(true);
			}
		}
	});

	test("normalizes emoji variation selectors and rejects invalid or duplicate entries", () => {
		const route = routes.find(
			(candidate) => candidate.key === "de/Lexeme/VERB",
		);
		if (!route) throw Error("Missing de/Lexeme/VERB route");
		const { Attestation } = unitFixtures(route, z);

		const normalized = parseUnit({
			...Attestation,
			auxiliaryEvidence: [
				{ canonicalForm: "lassen", emojiDescription: "🗣👉\uFE0F" },
			],
		});
		expect(normalized.success).toBe(true);
		if (
			normalized.success &&
			normalized.chain.unitKind === "Attestation" &&
			"auxiliaryEvidence" in normalized.chain.value
		) {
			expect(normalized.chain.value.auxiliaryEvidence).toEqual([
				{ canonicalForm: "lassen", emojiDescription: "🗣👉" },
			]);
		}

		for (const bad of [
			// Duplicate entries (exact and post-normalization).
			[
				{ canonicalForm: "haben", emojiDescription: "🏁" },
				{ canonicalForm: "haben", emojiDescription: "🏁" },
			],
			[
				{ canonicalForm: "lassen", emojiDescription: "🗣👉" },
				{ canonicalForm: "lassen", emojiDescription: "🗣👉\uFE0F" },
			],
			// Unknown auxiliary canonicalForm.
			[{ canonicalForm: "gehen", emojiDescription: "🏁" }],
			// Non-emoji or empty emojiDescription.
			[{ canonicalForm: "werden", emojiDescription: "would" }],
			[{ canonicalForm: "werden", emojiDescription: "" }],
			// Extra unknown property (strictObject).
			[{ canonicalForm: "werden", emojiDescription: "💭", extra: true }],
		]) {
			const input = { ...Attestation, auxiliaryEvidence: bad };
			expect(parseUnit(input).success, JSON.stringify(bad)).toBe(false);
			expect(
				route.schemas.Attestation.safeParse(input).success,
				JSON.stringify(bad),
			).toBe(false);
		}
	});

	test("rejects auxiliaryEvidence on non-verbal routes", () => {
		const nounRoute = routes.find(
			(candidate) => candidate.key === "de/Lexeme/NOUN",
		);
		if (!nounRoute) throw Error("Missing de/Lexeme/NOUN route");
		const { Attestation } = unitFixtures(nounRoute, z);
		const input = {
			...Attestation,
			auxiliaryEvidence: [
				{ canonicalForm: "werden", emojiDescription: "💭" },
			],
		};
		expect(parseUnit(input).success).toBe(false);
		expect(nounRoute.schemas.Attestation.safeParse(input).success).toBe(
			false,
		);
	});
});
