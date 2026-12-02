import { describe, expect, test } from "bun:test";
import { formFeatures } from "../../../shared/click-story";
import { citationFor, registeredBlockMap } from "../renderer-registry";
import { citationText } from "../universal/blocks/citation";
import { phraseOpenersFor } from "../universal/blocks/renderers/common/phrase-openers";
import { surfaceCaption } from "../universal/caption/caption";
import { captionLanguages } from "../universal/caption/heading-caption";
import { formatLemmaMetadata } from "../universal/caption/metadata";
import { captionText } from "../universal/caption/wording";
import { dutchCitation } from "./citation";
import { dutchSurfaceLine } from "./surface-line";
import { dutchValencyPatternLine, valencyLineText } from "./valency-line";

describe("Dutch tf-demo Notes, Citations, Valency & Helpers", () => {
	test("dutchCitation formats caseless zich in initial, post-het and post-preposition slots", () => {
		expect(citationFor("nl")).toBe(dutchCitation);
		expect(
			citationText(
				dutchCitation({
					lemma: { canonicalForm: "herinneren" },
					emojiDescription: "🪞🧠",
					reflexive: null,
				}),
			),
		).toBe("zich herinneren");
		expect(
			citationText(
				dutchCitation({
					lemma: { canonicalForm: "vervelen" },
					reflexive: {
						status: "Optional",
						governedCase: null,
						preposition: null,
					},
				}),
			),
		).toBe("(zich) vervelen");
		expect(
			citationText(
				dutchCitation({
					lemma: { canonicalForm: "op nemen" },
					reflexive: {
						status: "Required",
						governedCase: null,
						preposition: "op",
					},
				}),
			),
		).toBe("op zich nemen");
		expect(
			citationText(
				dutchCitation({
					lemma: { canonicalForm: "het gemakkelijk maken" },
					reflexive: {
						status: "Required",
						governedCase: null,
						preposition: null,
					},
				}),
			),
		).toBe("het zich gemakkelijk maken");
	});

	test("dutchValencyPatternLine prints caseless Dutch patterns and er- correlates", () => {
		const wachten = {
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "wachten",
			coreFeatures: { hasSepPrefix: null },
		};
		const wachtLine = dutchValencyPatternLine(wachten, [
			{ kind: "Subject" },
			{
				kind: "Preposition",
				preposition: { canonicalForm: "op" },
			},
		]);
		expect(wachtLine && valencyLineText(wachtLine)).toBe("op iets wachten");

		const geven = {
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "geven",
			coreFeatures: { hasSepPrefix: null },
		};
		const geefLine = dutchValencyPatternLine(geven, [
			{ kind: "Subject" },
			{ kind: "IndirectObject" },
			{ kind: "DirectObject" },
		]);
		expect(geefLine && valencyLineText(geefLine)).toBe("iemand iets geven");

		const herinneren = {
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "herinneren",
			coreFeatures: { hasSepPrefix: null },
		};
		const herLine = dutchValencyPatternLine(
			herinneren,
			[
				{ kind: "Subject" },
				{ kind: "Reflexive" },
				{ kind: "DirectObject" },
			],
			"🪞🧠",
		);
		expect(herLine && valencyLineText(herLine)).toBe(
			"zich iets herinneren",
		);

		const letten = {
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "letten",
			coreFeatures: { hasSepPrefix: null },
		};
		const letLine = dutchValencyPatternLine(letten, [
			{ kind: "Subject" },
			{
				kind: "Clause",
				form: "Dat",
				preposition: { canonicalForm: "op" },
			},
		]);
		expect(letLine && valencyLineText(letLine)).toBe("erop, dat … letten");

		const trots = {
			family: "Lexeme",
			kind: "ADJ",
			canonicalForm: "trots",
			coreFeatures: { comparable: "Yes" },
		};
		const trotsLine = dutchValencyPatternLine(trots, [
			{
				kind: "Preposition",
				preposition: { canonicalForm: "op" },
			},
		]);
		expect(trotsLine && valencyLineText(trotsLine)).toBe("trots op iets");
	});

	test("dutchSurfaceLine marks separable prefix bar, imperative split, and caseless zich", () => {
		const opbellen = {
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "opbellen",
			coreFeatures: { hasSepPrefix: "op" },
		};
		const indParts = dutchSurfaceLine({
			normalizedSurface: "opbel",
			inflectionalFeatures: { mood: "Ind" },
			lemma: opbellen,
		});
		expect(indParts).toEqual([
			{ part: "Head", text: "opbel", prefix: "op" },
		]);

		const impParts = dutchSurfaceLine({
			normalizedSurface: "bel op",
			inflectionalFeatures: { mood: "Imp" },
			lemma: opbellen,
		});
		expect(valencyLineText(impParts)).toBe("bel op");

		const reflParts = dutchSurfaceLine(
			{
				normalizedSurface: "herinnert",
				inflectionalFeatures: { mood: "Ind" },
				lemma: {
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "herinneren",
					coreFeatures: { hasSepPrefix: null },
				},
			},
			{ emojiDescription: "🪞🧠" },
		);
		expect(valencyLineText(reflParts)).toBe("zich herinnert");

		// Red-order auxiliary-first verbal complexes keep the separable bar on the lexical verb.
		const redPerfect = dutchSurfaceLine({
			normalizedSurface: "heeft opgebeld",
			inflectionalFeatures: { verbForm: "Fin", perfect: "Yes" },
			lemma: opbellen,
		});
		expect(redPerfect).toEqual([
			{ part: "Fixed", text: "heeft" },
			{ part: "Head", text: "opgebeld", prefix: "op" },
		]);

		const redFuturePassive = dutchSurfaceLine({
			normalizedSurface: "zal worden opgebeld",
			inflectionalFeatures: {
				verbForm: "Fin",
				future: "Yes",
				voice: "Pass",
			},
			lemma: opbellen,
		});
		expect(redFuturePassive).toEqual([
			{ part: "Fixed", text: "zal worden" },
			{ part: "Head", text: "opgebeld", prefix: "op" },
		]);

		const redRefl = dutchSurfaceLine(
			{
				normalizedSurface: "heeft aangemeld",
				inflectionalFeatures: { verbForm: "Fin", perfect: "Yes" },
				lemma: {
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "aanmelden",
					coreFeatures: { hasSepPrefix: "aan" },
				},
			},
			{ emojiDescription: "🪞📝" },
		);
		expect(redRefl).toEqual([
			{ part: "Reflexive", text: "zich", case: null },
			{ part: "Fixed", text: "heeft" },
			{ part: "Head", text: "aangemeld", prefix: "aan" },
		]);

		// Expletive `het` on a lexically reflexive Lexeme/VERB stays ahead of `zich` (`het zich voor|doet`).
		const voordoen = {
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "voordoen",
			coreFeatures: { hasSepPrefix: "voor" },
		};
		const expletiveRefl = dutchSurfaceLine(
			{
				normalizedSurface: "het voordoet",
				inflectionalFeatures: {
					verbForm: "Fin",
					expletive: "Subject",
				},
				lemma: voordoen,
			},
			{ emojiDescription: "🪞✨" },
		);
		expect(expletiveRefl).toEqual([
			{ part: "Fixed", text: "het" },
			{ part: "Reflexive", text: "zich", case: null },
			{ part: "Head", text: "voordoet", prefix: "voor" },
		]);
		expect(valencyLineText(expletiveRefl)).toBe("het zich voordoet");

		// Verbal Locution with Dutch trema infinitive splits its fixed words cleanly.
		const tremaLocution = {
			family: "Locution",
			kind: "VERB",
			canonicalForm: "een einde beëindigen",
			coreFeatures: { hasSepPrefix: null },
		};
		const tremaPattern = dutchValencyPatternLine(tremaLocution, [
			{ kind: "Subject" },
			{ kind: "Preposition", preposition: { canonicalForm: "aan" } },
		]);
		expect(tremaPattern && valencyLineText(tremaPattern)).toBe(
			"aan iets een einde beëindigen",
		);
	});

	test("Dutch registry, wording, partitive adjectives, expletives, and phrase openers", () => {
		expect(captionLanguages("nl")).toEqual({ ui: "en", target: "nl" });
		expect(
			registeredBlockMap({
				language: "nl",
				noteKind: "Reading",
				family: "Lexeme",
				kind: "NOUN",
			}),
		).not.toBeNull();
		expect(
			formatLemmaMetadata({
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
				coreFeatures: { gender: { mixed: ["Com", "Neut"] } },
			}),
		).toEqual(["Noun", "common/neuter (de/het)"]);

		// Partitive -s adjective (`iets moois`, nl/ADR-0008).
		const partitiveSurface = {
			language: "nl",
			grundform: false,
			normalizedSurface: "moois",
			spelling: { kind: "Canonical" as const },
			inflectionalFeatures: {
				case: "Par",
				degree: "Pos",
				definite: null,
				gender: null,
				number: null,
			},
			lemma: {
				language: "nl",
				family: "Lexeme",
				kind: "ADJ",
				canonicalForm: "mooi",
				coreFeatures: {},
			},
		};
		expect(formFeatures(partitiveSurface)).toEqual({ case: ["Par"] });
		const partitiveCaption = surfaceCaption(partitiveSurface, "mooi", {
			ui: "en",
			target: "nl",
		});
		expect(partitiveCaption && captionText(partitiveCaption.sheet)).toBe(
			"partitive of mooi",
		);

		const weatherFeatures = formFeatures({
			language: "nl",
			grundform: false,
			normalizedSurface: "het regent",
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "3",
				number: "Sing",
				expletive: "Subject",
			},
			lemma: {
				language: "nl",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "regenen",
				coreFeatures: { hasSepPrefix: null },
			},
		});
		expect(weatherFeatures.person).toEqual({ kind: "Expletive" });

		const openers = phraseOpenersFor("nl");
		expect(openers.determiners.has("de")).toBe(true);
		expect(openers.determiners.has("het")).toBe(true);
		expect(openers.determiners.has("onze")).toBe(true);
		expect(openers.determiners.has("je")).toBe(true);
		expect(openers.determiners.has("zo'n")).toBe(true);
		expect(openers.determiners.has("’t")).toBe(true);
		expect(openers.prepositions.has("op")).toBe(true);
	});
});
