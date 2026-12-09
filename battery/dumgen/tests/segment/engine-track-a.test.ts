import { describe, expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import { writtenGermanSegments } from "../../src/segment/de/segments.js";
import { segmentGermanUnits } from "../../src/segment/de/units.js";
import type { Propose, SyntacticProposal } from "../../src/segment/proposer.js";
import type { Segment } from "../../src/segment/segmented-sentence.js";
import {
	makeAsk,
	picked,
	prob,
	staticPropose,
	unitTexts,
} from "./engine-support.js";

describe("Unified segmentation engine — Track A guards & rescue gating", () => {
	test("trims German um/ohne ... zu correlators to 2 anchors and vetoes nominative pronouns, capitalized nouns, non-open governed-prep heads, and immediate-determiner jumps", async () => {
		// Pieces: 1:Er 2:hat 3:Oma 4:den 5:Brief 6:gelesen 7:um 8:Zeit 9:zu 10:sparen
		const cut = writtenGermanSegments(
			"Er hat Oma den Brief gelesen, um Zeit zu sparen.",
		);
		const mock = makeAsk({
			a_state_2_6: picked("event"),
			a_noul_correlator_7_9: prob(0.95),
			r_1: picked("Lexeme/PRON"),
			r_3: picked("Lexeme/NOUN"),
			r_4_5: picked("Lexeme/NOUN"),
			r_8: picked("Lexeme/NOUN"),
			r_10: picked("Lexeme/VERB"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(
				cut,
				mock.ask,
				staticPropose({
					clauses: [
						{ start: 1, end: 6 },
						{ start: 7, end: 10 },
					],
					proposals: [
						// Sentence-initial nominative pronoun `Er` in verbal-complex must be vetoed!
						{
							members: [1, 2],
							relation: "verbal-complex",
							head: 2,
							dependent: 1,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						// Mid-sentence capitalized noun `Oma` in verbal-complex must be vetoed!
						{
							members: [2, 3],
							relation: "verbal-complex",
							head: 3,
							dependent: 2,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						{
							members: [2, 6],
							relation: "verbal-complex",
							head: 6,
							dependent: 2,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						{
							members: [4, 5],
							relation: "article-head",
							head: 5,
							dependent: 4,
							verbSubkind: null,
							subMembers: null,
						},
						// 3-piece `um ... zu sparen` must be trimmed to 2-anchor `[um, zu]`!
						{
							members: [7, 9, 10],
							relation: "correlator",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(cut.segments, res.units)).toEqual([
			["Er"],
			["hat", "gelesen"],
			["Oma"],
			["den", "Brief"],
			["um", "zu"],
			["Zeit"],
			["sparen"],
		]);

		// Non-open governed-prep head (`an + der`) and article jumping over immediate determiner (`über den der Ausschuss`)
		// Pieces: 1:Der 2:Antrag 3:über 4:den 5:der 6:Ausschuss 7:beraten 8:hat
		const relCut = writtenGermanSegments(
			"Der Antrag, über den der Ausschuss beraten hat.",
		);
		const relMock = makeAsk({
			a_state_8_7: picked("event"),
			a_paux_8_7: picked("haben"),
			rs_art_5: picked("p6", { p6: 0.95, none: 0.05 }),
			rs_prep_3: picked("p7", { p7: 0.9, none: 0.1 }),
			ra_gov_3_7: picked("governed", {
				governed: 0.92,
				adjunct: 0.08,
			}),
			r_1_2: picked("Lexeme/NOUN"),
			r_4: picked("Lexeme/PRON"),
			r_5_6: picked("Lexeme/NOUN"),
		});
		const relRes = await Effect.runPromise(
			segmentGermanUnits(
				relCut,
				relMock.ask,
				staticPropose({
					clauses: [
						{ start: 1, end: 2 },
						{ start: 3, end: 8 },
					],
					proposals: [
						{
							members: [1, 2],
							relation: "article-head",
							head: 2,
							dependent: 1,
							verbSubkind: null,
							subMembers: null,
						},
						// Invalid governed-prep targeting relative pronoun `den` (4): must be vetoed
						{
							members: [3, 4],
							relation: "governed-prep",
							head: 4,
							dependent: 3,
							verbSubkind: null,
							subMembers: null,
						},
						// Invalid article-head `den` -> `Ausschuss` jumping over immediate article `der` (5): must be vetoed
						{
							members: [4, 6],
							relation: "article-head",
							head: 6,
							dependent: 4,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [7, 8],
							relation: "verbal-complex",
							head: 7,
							dependent: 8,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(relCut.segments, relRes.units)).toEqual([
			["Der", "Antrag"],
			["über", "beraten", "hat"],
			["den"],
			["der", "Ausschuss"],
		]);
	});

	test("separates German IPP auxiliary chains cleanly (hat ... müssen + geschrieben werden; wird ... müssen + geschrieben haben)", async () => {
		// Pieces: 1:Der 2:Brief 3:hat 4:geschrieben 5:werden 6:müssen
		const cut1 = writtenGermanSegments(
			"Der Brief hat geschrieben werden müssen.",
		);
		const mock1 = makeAsk({
			rs_aux_3: picked("p6", { p6: 0.95, none: 0.05 }),
			r_1_2: picked("Lexeme/NOUN"),
		});
		const res1 = await Effect.runPromise(
			segmentGermanUnits(
				cut1,
				mock1.ask,
				staticPropose({
					clauses: [{ start: 1, end: 6 }],
					proposals: [
						{
							members: [1, 2],
							relation: "article-head",
							head: 2,
							dependent: 1,
							verbSubkind: null,
							subMembers: null,
						},
						// Wrong outer finite aux -> participle must be vetoed
						{
							members: [3, 4],
							relation: "verbal-complex",
							head: 4,
							dependent: 3,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						// Inner passive aux -> participle must be KEPT
						{
							members: [4, 5],
							relation: "verbal-complex",
							head: 4,
							dependent: 5,
							verbSubkind: "passive",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(cut1.segments, res1.units)).toEqual([
			["Der", "Brief"],
			["hat", "müssen"],
			["geschrieben", "werden"],
		]);

		// Pieces: 1:Er 2:wird 3:den 4:Brief 5:geschrieben 6:haben 7:müssen
		const cut2 = writtenGermanSegments(
			"Er wird den Brief geschrieben haben müssen.",
		);
		const mock2 = makeAsk({
			rs_aux_6: picked("p5", { p5: 0.95, none: 0.05 }),
			r_1: picked("Lexeme/PRON"),
			r_3_4: picked("Lexeme/NOUN"),
		});
		const res2 = await Effect.runPromise(
			segmentGermanUnits(
				cut2,
				mock2.ask,
				staticPropose({
					clauses: [{ start: 1, end: 7 }],
					proposals: [
						{
							members: [2, 7],
							relation: "verbal-complex",
							head: 7,
							dependent: 2,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						{
							members: [3, 4],
							relation: "article-head",
							head: 4,
							dependent: 3,
							verbSubkind: null,
							subMembers: null,
						},
						// Wrong inner `haben` -> `müssen` must be vetoed so `haben` rescues onto `geschrieben`
						{
							members: [6, 7],
							relation: "verbal-complex",
							head: 7,
							dependent: 6,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(cut2.segments, res2.units)).toEqual([
			["Er"],
			["wird", "müssen"],
			["den", "Brief"],
			["geschrieben", "haben"],
		]);
	});

	test("vetoes possessed complex-prep locutions, single-fused-word locutions, and audits 1-chunk locutions via fallback noul", async () => {
		// Pieces: 1:In 2:ihrer 3:Eigenschaft 4:als 5:Zeugin 6:zu 7:m 8:Frühstück (fused `zum`)
		const segments: Segment[] = [
			{ kind: "ResolvableText", text: "In" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "ihrer" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "Eigenschaft" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "als" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "Zeugin" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "zu", surface: "zu" },
			{ kind: "ResolvableText", text: "m", surface: "dem" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "Frühstück" },
			{ kind: "Punctuation", text: "." },
		];
		const mock = makeAsk({
			a_loc_0_m_6: picked("literal"),
			a_loc_0_m_7: picked("literal"),
			a_loc_0_m_8: picked("literal"),
			rs_art_7: picked("p8", { p8: 0.95, none: 0.05 }),
			r_1: picked("Lexeme/ADP"),
			r_2: picked("Lexeme/DET"),
			r_3: picked("Lexeme/NOUN"),
			r_4: picked("Lexeme/ADP"),
			r_5: picked("Lexeme/NOUN"),
			r_6: picked("Lexeme/ADP"),
			r_7_8: picked("Lexeme/NOUN"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(
				{
					segments,
				},
				mock.ask,
				staticPropose({
					clauses: [{ start: 1, end: 8 }],
					proposals: [
						// Possessed complex-prep distractor `[In, Eigenschaft, als]` must be vetoed
						{
							members: [1, 3, 4],
							relation: "locution",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: [[1], [3], [4]],
						},
						// Single fused word `[zu, m]` as a locution must be vetoed
						{
							members: [6, 7],
							relation: "locution",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: [[6, 7]],
						},
						// Literal `[zu, m, Frühstück]` must be audited and rejected (splitting into `zu` + `m Frühstück`)
						{
							members: [6, 7, 8],
							relation: "locution",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: [[6, 7, 8]],
						},
					],
					borderline: [],
				}),
			),
		);
		expect(mock.ids).not.toContain("a_loc_0_m_1");
		expect(mock.ids).toContain("a_loc_0_m_6");
		expect(unitTexts(segments, res.units)).toEqual([
			["In"],
			["ihrer"],
			["Eigenschaft"],
			["als"],
			["Zeugin"],
			["zu"],
			["m", "Frühstück"],
		]);
	});

	test("breaks auxiliary ties by proximity within score band, gates rs_prep on reasoningEnabled, and rescues particle before und", async () => {
		// Pieces: 1:Sie 2:hatte 3:den 4:Hut 5:aufgesetzt 6:und 7:den 8:Schirm 9:aufgespannt
		const cut = writtenGermanSegments(
			"Sie hatte den Hut aufgesetzt und den Schirm aufgespannt.",
		);
		const mock = makeAsk({
			// Distant `aufgespannt` (p9) scores slightly higher (0.92 vs 0.88), within 0.25 band -> nearer `aufgesetzt` (p5) wins!
			rs_aux_2: picked("p9", { p9: 0.92, p5: 0.05, none: 0.03 }),
			a_state_2_5: picked("event"),
			r_1: picked("Lexeme/PRON"),
			r_3_4: picked("Lexeme/NOUN"),
			r_6: picked("Lexeme/CCONJ"),
			r_7_8: picked("Lexeme/NOUN"),
			r_9: picked("Lexeme/VERB"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(
				cut,
				mock.ask,
				staticPropose({
					clauses: [{ start: 1, end: 9 }],
					proposals: [
						{
							members: [3, 4],
							relation: "article-head",
							head: 4,
							dependent: 3,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [7, 8],
							relation: "article-head",
							head: 8,
							dependent: 7,
							verbSubkind: null,
							subMembers: null,
						},
						// Nearer proposed aux link (score 0.95) vs distant proposed/rescued link
						{
							members: [2, 5],
							relation: "verbal-complex",
							head: 5,
							dependent: 2,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						{
							members: [2, 9],
							relation: "verbal-complex",
							head: 9,
							dependent: 2,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(cut.segments, res.units)).toEqual([
			["Sie"],
			["hatte", "aufgesetzt"],
			["den", "Hut"],
			["und"],
			["den", "Schirm"],
			["aufgespannt"],
		]);

		// `skipGovPrepRescue` gates `rs_prep_*` OFF when `reasoningEnabled: true`, ON when `false`,
		// and `rescueDeParticle` fires on `entlang` before `und`.
		// Pieces: 1:Sie 2:gingen 3:den 4:Weg 5:entlang 6:und 7:lachten 8:über 9:den 10:Witz
		const gateCut = writtenGermanSegments(
			"Sie gingen den Weg entlang und lachten über den Witz.",
		);
		const emptyProposal: SyntacticProposal = {
			clauses: [
				{ start: 1, end: 5 },
				{ start: 7, end: 10 },
			],
			proposals: [
				{
					members: [3, 4],
					relation: "article-head",
					head: 4,
					dependent: 3,
					verbSubkind: null,
					subMembers: null,
				},
				{
					members: [9, 10],
					relation: "article-head",
					head: 10,
					dependent: 9,
					verbSubkind: null,
					subMembers: null,
				},
			],
			borderline: [],
		};
		const withReasoning = makeAsk({
			rs_part_5: picked("p2", { p2: 0.9, none: 0.1 }),
		});
		const proposeReasoning: Propose = Object.assign(
			staticPropose(emptyProposal),
			{ reasoningEnabled: true },
		);
		await Effect.runPromise(
			segmentGermanUnits(gateCut, withReasoning.ask, proposeReasoning),
		);
		expect(withReasoning.ids).toContain("rs_part_5");
		expect(withReasoning.ids.some((id) => id.startsWith("rs_prep_"))).toBe(
			false,
		);

		const withoutReasoning = makeAsk({});
		const proposeNoReasoning: Propose = Object.assign(
			staticPropose(emptyProposal),
			{ reasoningEnabled: false },
		);
		await Effect.runPromise(
			segmentGermanUnits(
				gateCut,
				withoutReasoning.ask,
				proposeNoReasoning,
			),
		);
		expect(
			withoutReasoning.ids.some((id) => id.startsWith("rs_prep_")),
		).toBe(true);
	});

	test("keeps standalone German relative/demonstrative articles as PRON without tm_ override and never routes article-head groups to Lexeme/PRON", async () => {
		// Pieces: 1:Es 2:gab 3:sehr 4:viele 5:Könige 6:die 7:die 8:unterschiedlichen 9:Formen 10:unseres 11:Landes 12:regiert 13:haben
		const cut = writtenGermanSegments(
			"Es gab sehr viele Könige, die die unterschiedlichen Formen unseres Landes regiert haben.",
		);
		const mock = makeAsk({
			rs_art_6: picked("none", { p7: 0.01, p9: 0, none: 0.99 }),
			id_6: picked("c2", { c0: 0.02, c1: 0, c2: 0.97, Other: 0.01 }),
			tm_6: prob(0.68),
			r_6: picked("Lexeme/PRON", { "Lexeme/PRON": 0.99 }),
			r_7_9: picked("Lexeme/PRON", {
				"Lexeme/PRON": 0.62,
				"Lexeme/NOUN": 0.36,
				"Lexeme/PROPN": 0.01,
				"Lexeme/ADJ": 0.01,
			}),
			r_5: picked("Lexeme/NOUN"),
			r_8: picked("Lexeme/ADJ"),
			r_11: picked("Lexeme/NOUN"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(
				cut,
				mock.ask,
				staticPropose({
					clauses: [
						{ start: 1, end: 5 },
						{ start: 6, end: 13 },
					],
					proposals: [
						{
							members: [1, 2],
							relation: "expletive",
							head: 2,
							dependent: 1,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [7, 9],
							relation: "article-head",
							head: 9,
							dependent: 7,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [12, 13],
							relation: "verbal-complex",
							head: 12,
							dependent: 13,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);

		// Articles must not ask `tm_*`, and `article-head` route questions must not offer `Lexeme/PRON`.
		expect(mock.ids).not.toContain("tm_6");
		expect(mock.ids).not.toContain("tm_7");
		const artHeadQ = mock.askedQuestions.r_7_9;
		expect(artHeadQ?.type).toBe("choice");
		if (artHeadQ?.type === "choice") {
			expect(Object.keys(artHeadQ.criteria)).not.toContain("Lexeme/PRON");
		}

		// Relative `die` (segment 11) stays PRON (Rel), and `die Formen` (segments 13, 17) routes to NOUN.
		const relDie = res.units.find(
			(u) => u.segments.length === 1 && u.segments[0] === 11,
		);
		expect(relDie?.route).toEqual({
			language: "de",
			family: "Lexeme",
			kind: "PRON",
		});
		expect(relDie?.identity).toMatchObject({
			kind: "PRON",
			canonicalForm: "die",
			pronType: "Rel",
		});
		const dieFormen = res.units.find(
			(u) =>
				u.segments.length === 2 &&
				u.segments[0] === 13 &&
				u.segments[1] === 17,
		);
		expect(dieFormen?.route).toEqual({
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
		});

		// Standalone `den` whose `id_*` splits PRON (Dem+Rel) below DET (Art) still routes to PRON.
		// Pieces: 1:Karl 2:den 3:hat 4:man 5:genannt
		const denCut = writtenGermanSegments("Karl, den hat man genannt.");
		const denMock = makeAsk({
			rs_art_2: picked("none", { p3: 0.01, none: 0.99 }),
			id_2: picked("c0", { c0: 0.49, c1: 0.12, c2: 0.36, Other: 0.03 }),
			r_2: picked("Lexeme/PRON", {
				"Lexeme/PRON": 0.9,
				"Lexeme/DET": 0.09,
			}),
			r_1: picked("Lexeme/PROPN"),
			r_4: picked("Lexeme/PRON"),
		});
		const denRes = await Effect.runPromise(
			segmentGermanUnits(
				denCut,
				denMock.ask,
				staticPropose({
					clauses: [{ start: 1, end: 5 }],
					proposals: [
						{
							members: [3, 5],
							relation: "verbal-complex",
							head: 5,
							dependent: 3,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		const denUnit = denRes.units.find(
			(u) =>
				u.segments.length === 1 &&
				cutText(denCut.segments, u.segments[0]) === "den",
		);
		expect(denUnit?.route).toEqual({
			language: "de",
			family: "Lexeme",
			kind: "PRON",
		});
		expect(denUnit?.identity?.kind).toBe("PRON");

		// Non-article determiner/pronoun homographs (`Dieser`) still ask and apply `tm_*`.
		const dieserCut = writtenGermanSegments("Dieser Mann kommt.");
		const dieserMock = makeAsk({
			id_1: picked("c1", { c0: 0.4, c1: 0.6, Other: 0 }),
			tm_1: prob(0.95),
			r_1: picked("Lexeme/PRON"),
			r_2: picked("Lexeme/NOUN"),
			r_3: picked("Lexeme/VERB"),
		});
		const dieserRes = await Effect.runPromise(
			segmentGermanUnits(
				dieserCut,
				dieserMock.ask,
				staticPropose({
					clauses: [{ start: 1, end: 3 }],
					proposals: [],
					borderline: [],
				}),
			),
		);
		expect(dieserMock.ids).toContain("tm_1");
		expect(dieserRes.units[0]?.route).toEqual({
			language: "de",
			family: "Lexeme",
			kind: "DET",
		});
	});
});

function cutText(
	segments: readonly Segment[],
	index: number | undefined,
): string {
	return index === undefined ? "" : (segments[index]?.text ?? "");
}
