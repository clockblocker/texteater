import { describe, expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import { writtenGermanSegments } from "../../src/segment/de/segments.js";
import { segmentGermanUnits } from "../../src/segment/de/units.js";
import { writtenDutchSegments } from "../../src/segment/nl/segments.js";
import { segmentDutchUnits } from "../../src/segment/nl/units.js";
import {
	makeAsk,
	picked,
	prob,
	staticPropose,
	unitTexts,
} from "./engine-support.js";

describe("Unified segmentation engine — German (de)", () => {
	test("hard exclusions: vetoes modal+inf, copula+adj, bare zu, bare nicht, and non-coreferent personal pronouns", async () => {
		// Pieces: 1:Tut 2:mir 3:leid 4:er 5:ist 6:müde 7:und 8:will 9:nicht 10:zu 11:gehen
		const cut = writtenGermanSegments(
			"Tut mir leid, er ist müde und will nicht zu gehen.",
		);
		const propose = staticPropose({
			clauses: [
				{ start: 1, end: 3 },
				{ start: 4, end: 11 },
			],
			proposals: [
				// Should strip non-coreferent `mir` (no `ich` in clause) -> `[Tut, leid]`
				{
					members: [1, 2, 3],
					relation: "locution",
					head: 1,
					dependent: null,
					verbSubkind: null,
					subMembers: [[1], [2], [3]],
				},
				// Should veto copula `ist` + non-participial `müde`
				{
					members: [5, 6],
					relation: "verbal-complex",
					head: 6,
					dependent: 5,
					verbSubkind: "auxiliary",
					subMembers: null,
				},
				// Should veto modal `will` + `gehen`
				{
					members: [8, 11],
					relation: "verbal-complex",
					head: 11,
					dependent: 8,
					verbSubkind: "auxiliary",
					subMembers: null,
				},
				// Should veto bare negation `nicht` + `gehen`
				{
					members: [9, 11],
					relation: "verbal-complex",
					head: 11,
					dependent: 9,
					verbSubkind: "auxiliary",
					subMembers: null,
				},
				// Should veto bare infinitive `zu` + `gehen`
				{
					members: [10, 11],
					relation: "verbal-complex",
					head: 11,
					dependent: 10,
					verbSubkind: "auxiliary",
					subMembers: null,
				},
			],
			borderline: [],
		});
		const { ask } = makeAsk({
			a_loc_0_m_1: picked("fixed"),
			a_loc_0_m_3: picked("fixed"),
			r_1_3: picked("Locution/INTJ"),
			r_5: picked("Lexeme/VERB"),
			r_6: picked("Lexeme/ADJ"),
			r_11: picked("Lexeme/VERB"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(cut, ask, propose),
		);
		expect(unitTexts(cut.segments, res.units)).toEqual([
			["Tut", "leid"],
			["mir"],
			["er"],
			["ist"],
			["müde"],
			["und"],
			["will"],
			["nicht"],
			["zu"],
			["gehen"],
		]);
		expect(res.units[0]?.route).toEqual({
			language: "de",
			family: "Locution",
			kind: "INTJ",
		});
	});

	test("expands saying endpoints, trims circumposition to outer 2 anchors, and forces suspended-compound completion", async () => {
		// Saying endpoint shorthand `[1, 5]` -> `[1, 2, 3, 4, 5]` (writtenGermanSegments keeps `im` whole)
		const sayingCut = writtenGermanSegments(
			"Morgenstund hat Gold im Mund.",
		);
		const sayingAsk = makeAsk({
			a_say_1_2_3_4_5: picked("whole"),
		});
		const sayingRes = await Effect.runPromise(
			segmentGermanUnits(
				sayingCut,
				sayingAsk.ask,
				staticPropose({
					clauses: [{ start: 1, end: 5 }],
					proposals: [
						{
							members: [1, 5],
							relation: "saying",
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
		expect(sayingRes.units).toHaveLength(1);
		expect(sayingRes.units[0]?.route).toEqual({
			language: "de",
			family: "Saying",
			kind: "Saying",
		});

		// Circumposition 2-anchor trim + suspended-compound `[die, Kurz-]`
		// Pieces: 1:die 2:Kurz- 3:oder 4:Langweiligkeit 5:um 6:der 7:Geschichte 8:willen
		const cut = writtenGermanSegments(
			"die Kurz- oder Langweiligkeit um der Geschichte willen",
		);
		const { ask } = makeAsk({
			a_noul_circumposition_5_8: prob(0.95),
			r_4: picked("Lexeme/NOUN"),
			r_6_7: picked("Lexeme/NOUN"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(
				cut,
				ask,
				staticPropose({
					clauses: [{ start: 1, end: 8 }],
					proposals: [
						{
							members: [5, 6, 7, 8],
							relation: "circumposition",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [6, 7],
							relation: "article-head",
							head: 7,
							dependent: 6,
							verbSubkind: null,
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(cut.segments, res.units)).toEqual([
			["die", "Kurz-"],
			["oder"],
			["Langweiligkeit"],
			["um", "willen"],
			["der", "Geschichte"],
		]);
		expect(res.units[0]?.route).toEqual({
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
		});
		expect(res.units[3]?.route).toEqual({
			language: "de",
			family: "Locution",
			kind: "ADP",
		});
	});

	test("locution literal check, free member eviction preserving article-head, and rescued prep strict audit", async () => {
		// `Er nimmt die Kosten in Kauf.` -> `die Kosten` evicted as free, preserving `[die, Kosten]`!
		// Pieces: 1:Er 2:nimmt 3:die 4:Kosten 5:in 6:Kauf
		const cut = writtenGermanSegments("Er nimmt die Kosten in Kauf.");
		const { ask } = makeAsk({
			a_lit_0: picked("idiom"),
			a_loc_0_m_2: picked("fixed"),
			a_loc_0_m_3_4: picked("free"),
			a_loc_0_m_5_6: picked("fixed"),
			r_2_5_6: picked("Locution/VERB"),
			r_3_4: picked("Lexeme/NOUN"),
			id_1: picked("c0"),
			r_1: picked("Lexeme/PRON"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(
				cut,
				ask,
				staticPropose({
					clauses: [{ start: 1, end: 6 }],
					proposals: [
						{
							members: [2, 3, 4, 5, 6],
							relation: "locution",
							head: null, // tests verb-head inference for LITERAL_IDIOM_CRITERIA!
							dependent: null,
							verbSubkind: null,
							subMembers: [[2], [3], [4], [5, 6]], // [3],[4] should coalesce to [3,4]!
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(cut.segments, res.units)).toEqual([
			["Er"],
			["nimmt", "in", "Kauf"],
			["die", "Kosten"],
		]);
		expect(res.units[1]?.route).toEqual({
			language: "de",
			family: "Locution",
			kind: "VERB",
		});
		expect(res.units[2]?.route).toEqual({
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
		});

		// Rescued governed preposition must pass strict `audit-rescued` (`gov >= 0.75 && free < 0.25`)
		// Pieces: 1:Sie 2:wartet 3:auf 4:ihn
		const rescueCut = writtenGermanSegments("Sie wartet auf ihn.");
		const rescueMock = makeAsk({
			rs_prep_3: picked("p2", { p2: 0.85, none: 0.15 }),
			ra_gov_3_2: picked("governed", { governed: 0.85, adjunct: 0.1 }),
			r_1: picked("Lexeme/PRON"),
			r_2_3: picked("Lexeme/VERB"),
			r_4: picked("Lexeme/PRON"),
		});
		const rescueRes = await Effect.runPromise(
			segmentGermanUnits(
				rescueCut,
				rescueMock.ask,
				staticPropose({ clauses: [], proposals: [], borderline: [] }),
			),
		);
		expect(rescueMock.stages).toContain("audit-rescued");
		expect(unitTexts(rescueCut.segments, rescueRes.units)).toEqual([
			["Sie"],
			["wartet", "auf"],
			["ihn"],
		]);

		// Adjunct answer on `audit-rescued` blocks over-merge!
		const blockedMock = makeAsk({
			rs_prep_3: picked("p2", { p2: 0.85, none: 0.15 }),
			ra_gov_3_2: picked("adjunct", { governed: 0.3, adjunct: 0.65 }),
			r_1: picked("Lexeme/PRON"),
			r_2: picked("Lexeme/VERB"),
			r_3: picked("Lexeme/ADP"),
			r_4: picked("Lexeme/PRON"),
		});
		const blockedRes = await Effect.runPromise(
			segmentGermanUnits(
				rescueCut,
				blockedMock.ask,
				staticPropose({ clauses: [], proposals: [], borderline: [] }),
			),
		);
		expect(unitTexts(rescueCut.segments, blockedRes.units)).toEqual([
			["Sie"],
			["wartet"],
			["auf"],
			["ihn"],
		]);
	});

	test("enforces shared-auxiliary-in-coordination, nearest particle tie-breaker, and answer-apart INTJ", async () => {
		// Pieces: 1:Er 2:hat 3:gelesen 4:und 5:geschrieben
		const coordCut = writtenGermanSegments(
			"Er hat gelesen und geschrieben.",
		);
		const coordAsk = makeAsk({
			a_state_2_3: picked("perfect"),
			a_state_2_5: picked("perfect"),
			r_1: picked("Lexeme/PRON"),
			r_5: picked("Lexeme/VERB"),
		});
		const coordRes = await Effect.runPromise(
			segmentGermanUnits(
				coordCut,
				coordAsk.ask,
				staticPropose({
					clauses: [{ start: 1, end: 5 }],
					proposals: [
						{
							members: [2, 3],
							relation: "verbal-complex",
							head: 3,
							dependent: 2,
							verbSubkind: "state-ambiguous",
							subMembers: null,
						},
						{
							members: [2, 5],
							relation: "verbal-complex",
							head: 5,
							dependent: 2,
							verbSubkind: "state-ambiguous",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(coordCut.segments, coordRes.units)).toEqual([
			["Er"],
			["hat", "gelesen"],
			["und"],
			["geschrieben"],
		]);

		// `Ja danke` stays apart (`answerBeforeFormula`), whereas `Ach herrje` merges as `Locution/INTJ`
		const jaCut = writtenGermanSegments("Ja danke.");
		const jaAsk = makeAsk({
			cc_1: picked("answer"),
			r_2: picked("Lexeme/INTJ"),
		});
		const jaRes = await Effect.runPromise(
			segmentGermanUnits(
				jaCut,
				jaAsk.ask,
				staticPropose({ clauses: [], proposals: [], borderline: [] }),
			),
		);
		expect(unitTexts(jaCut.segments, jaRes.units)).toEqual([
			["Ja"],
			["danke"],
		]);

		const achCut = writtenGermanSegments("Ach herrje.");
		const achAsk = makeAsk({
			r_1: picked("Lexeme/INTJ"),
			r_2: picked("Lexeme/INTJ"),
		});
		const achRes = await Effect.runPromise(
			segmentGermanUnits(
				achCut,
				achAsk.ask,
				staticPropose({ clauses: [], proposals: [], borderline: [] }),
			),
		);
		expect(unitTexts(achCut.segments, achRes.units)).toEqual([
			["Ach", "herrje"],
		]);
		expect(achRes.units[0]?.route).toEqual({
			language: "de",
			family: "Locution",
			kind: "INTJ",
		});
	});

	test("borderline candidate does not suppress clause-scoped rescue for its trigger piece", async () => {
		// Pieces: 1:Er 2:gibt 3:auf — borderline proposal on `auf` should still allow `rs_part_3` rescue
		const cut = writtenGermanSegments("Er gibt auf.");
		const mock = makeAsk({
			a_noul_vc_3_2: prob(0.2),
			rs_part_3: picked("p2", { p2: 0.9, none: 0.1 }),
			id_1: picked("c0"),
			r_1: picked("Lexeme/PRON"),
		});
		const res = await Effect.runPromise(
			segmentGermanUnits(
				cut,
				mock.ask,
				staticPropose({
					clauses: [{ start: 1, end: 3 }],
					proposals: [],
					borderline: [
						{
							members: [2, 3],
							relation: "verbal-complex",
							head: 2,
							dependent: 3,
							subMembers: null,
						},
					],
				}),
			),
		);
		expect(mock.ids).toContain("rs_part_3");
		expect(unitTexts(cut.segments, res.units)).toEqual([
			["Er"],
			["gibt", "auf"],
		]);
		expect(res.units[1]?.route).toEqual({
			language: "de",
			family: "Lexeme",
			kind: "VERB",
		});
	});
});

describe("Unified segmentation engine — Dutch (nl)", () => {
	test("vetoes om...te and bare te, forces 's morgens and zo'n, and keeps split adverb er...aan", async () => {
		// Pieces: 1:'s 2:morgens 3:om 4:zo 5:'n 6:hondje 7:uit 8:te 9:laten
		const cut = writtenDutchSegments(
			"'s morgens om zo'n hondje uit te laten.",
		);
		const { ask } = makeAsk({
			r_3: picked("Lexeme/SCONJ"),
			r_4: picked("Lexeme/ADV"),
			r_5_6: picked("Lexeme/NOUN"),
			r_8: picked("Lexeme/PART"),
		});
		const res = await Effect.runPromise(
			segmentDutchUnits(
				cut,
				ask,
				staticPropose({
					clauses: [{ start: 1, end: 9 }],
					proposals: [
						// Must be vetoed by Dutch `om ... te` hard rule!
						{
							members: [3, 8],
							relation: "correlator",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: null,
						},
						// Must be vetoed by Dutch `zo'n` forbidden pair!
						{
							members: [4, 5],
							relation: "locution",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: null,
						},
						// Must be vetoed by Dutch bare `te` hard rule!
						{
							members: [8, 9],
							relation: "verbal-complex",
							head: 9,
							dependent: 8,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						{
							members: [5, 6],
							relation: "article-head",
							head: 6,
							dependent: 5,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [7, 9],
							relation: "verbal-complex",
							head: 9,
							dependent: 7,
							verbSubkind: "separable-particle",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(cut.segments, res.units)).toEqual([
			["'s", "morgens"],
			["om"],
			["zo"],
			["'n", "hondje"],
			["uit", "laten"],
			["te"],
		]);
		expect(res.units[0]?.route).toEqual({
			language: "nl",
			family: "Locution",
			kind: "ADV",
		});
		expect(res.units[3]?.route).toEqual({
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
		});
		expect(res.units[4]?.route).toEqual({
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
		});
	});

	test("Dutch stative zijn splits, IPP keeps modal+aux, and inverted weather het rescues as expletive", async () => {
		// Stative `zijn`: `De deur is gesloten.` -> `[De, deur]`, `[is]`, `[gesloten]`
		const stateCut = writtenDutchSegments("De deur is gesloten.");
		const stateAsk = makeAsk({
			a_state_3_4: picked("state"),
			a_paux_3_4: picked("hebben"),
			r_1_2: picked("Lexeme/NOUN"),
			r_3: picked("Lexeme/VERB"),
			r_4: picked("Lexeme/ADJ"),
		});
		const stateRes = await Effect.runPromise(
			segmentDutchUnits(
				stateCut,
				stateAsk.ask,
				staticPropose({
					clauses: [{ start: 1, end: 4 }],
					proposals: [
						{
							members: [1, 2],
							relation: "article-head",
							head: 2,
							dependent: 1,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [3, 4],
							relation: "verbal-complex",
							head: 4,
							dependent: 3,
							verbSubkind: "state-ambiguous",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(stateCut.segments, stateRes.units)).toEqual([
			["De", "deur"],
			["is"],
			["gesloten"],
		]);

		// Inverted weather expletive `Regent het?` rescues via `rs_expl_2` -> `audit-rescued` (`ra_expl_2_1`)
		const weatherCut = writtenDutchSegments("Regent het?");
		const weatherAsk = makeAsk({
			rs_expl_2: picked("p1", { p1: 0.9, none: 0.1 }),
			ra_expl_2_1: picked("selected", {
				selected: 0.9,
				referential: 0.05,
			}),
		});
		const weatherRes = await Effect.runPromise(
			segmentDutchUnits(
				weatherCut,
				weatherAsk.ask,
				staticPropose({ clauses: [], proposals: [], borderline: [] }),
			),
		);
		expect(weatherAsk.stages).toContain("audit-rescued");
		expect(unitTexts(weatherCut.segments, weatherRes.units)).toEqual([
			["Regent", "het"],
		]);
		expect(weatherRes.units[0]?.route).toEqual({
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
		});

		// SVO weather expletive `Het regent vandaag.` also routes through `rs_expl_1` + `audit-rescued`,
		// and a `referential` audit answer blocks over-merging.
		const svoCut = writtenDutchSegments("Het regent vandaag.");
		const svoAsk = makeAsk({
			rs_art_1: picked("none", { none: 0.95, p2: 0.05 }),
			rs_expl_1: picked("p2", { p2: 0.9, none: 0.1 }),
			ra_expl_1_2: picked("selected", {
				selected: 0.9,
				referential: 0.05,
			}),
			r_3: picked("Lexeme/ADV"),
		});
		const svoRes = await Effect.runPromise(
			segmentDutchUnits(
				svoCut,
				svoAsk.ask,
				staticPropose({ clauses: [], proposals: [], borderline: [] }),
			),
		);
		expect(svoAsk.stages).toContain("audit-rescued");
		expect(unitTexts(svoCut.segments, svoRes.units)).toEqual([
			["Het", "regent"],
			["vandaag"],
		]);
		expect(svoRes.units[0]?.route).toEqual({
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
		});

		const referentialAsk = makeAsk({
			rs_art_1: picked("none", { none: 0.95, p2: 0.05 }),
			rs_expl_1: picked("p2", { p2: 0.9, none: 0.1 }),
			ra_expl_1_2: picked("referential", {
				selected: 0.1,
				referential: 0.85,
			}),
			r_1: picked("Lexeme/PRON"),
			r_2: picked("Lexeme/VERB"),
			r_3: picked("Lexeme/ADV"),
		});
		const referentialRes = await Effect.runPromise(
			segmentDutchUnits(
				svoCut,
				referentialAsk.ask,
				staticPropose({ clauses: [], proposals: [], borderline: [] }),
			),
		);
		expect(unitTexts(svoCut.segments, referentialRes.units)).toEqual([
			["Het"],
			["regent"],
			["vandaag"],
		]);
	});
});
