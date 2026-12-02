import { cellKeyOf, foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	Cells,
	type LanguageInflectionPack,
	type PackDerivedTable,
	type PackDeriveInput,
} from "../types.js";
import {
	closedDutchVerbOf,
	type DutchClosedVerbParadigm,
} from "./closed-paradigms.js";
import {
	type DutchDisplayRun,
	type DutchForm,
	displayDutchForm,
	dutchFormKey,
	dutchFormOfSurface,
	dutchNounArticle,
} from "./forms.js";
import { dutchLabels } from "./labels.js";
import {
	addDutchT,
	compareDutchWord,
	dutchVerbStem,
	regularDutchPastParticiple,
	regularDutchPreterite,
	splitDutchSeparable,
} from "./orthography.js";
import { DUTCH_PERSON_ROWS, dutchSchemas } from "./schemas.js";

export type DutchInflectionPack = LanguageInflectionPack<
	"nl",
	DutchForm,
	DutchDisplayRun
>;

function schemaFor(
	lemma: Dumling.Lemma<"nl">,
): Dumling.TableSchema | undefined {
	if (lemma.family !== "Lexeme") return undefined;
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	switch (lemma.kind) {
		case "NOUN":
		case "VERB":
			return dutchSchemas[lemma.kind];
		case "AUX":
			return closedDutchVerbOf(lemma) ? dutchSchemas.AUX : undefined;
		case "ADJ":
		case "ADV":
			return core.comparable === "Yes"
				? dutchSchemas[lemma.kind]
				: undefined;
		default:
			return undefined;
	}
}

function deriveNoun(input: PackDeriveInput<"nl">): PackDerivedTable<DutchForm> {
	const { lemma, selection, schema } = input;
	const cells = new Cells<DutchForm>();
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	const gender = core.gender;
	const singKey = cellKeyOf({ number: "Sing" }, schema.keyFeatures);
	const plurKey = cellKeyOf({ number: "Plur" }, schema.keyFeatures);
	const plurals = selection.plural ?? [];
	const pluralOnly = plurals.some(
		(variant) => variant.value === "PluralOnly",
	);
	const noPlural = plurals.some((variant) => variant.value === "NoPlural");

	if (pluralOnly) {
		cells.absent(singKey);
		cells.add(plurKey, {
			form: { kind: "Word", word: lemma.canonicalForm, article: "de" },
			provenance: "Rule",
		});
		return cells.table;
	}
	const singArticle = dutchNounArticle(gender, "Sing");
	// A genderless noun with no licensed plural/PluralOnly stays Unknown (ADR 0049).
	if (singArticle === undefined && plurals.length === 0) return cells.table;
	cells.add(singKey, {
		form: {
			kind: "Word",
			word: lemma.canonicalForm,
			...(singArticle === undefined ? {} : { article: singArticle }),
		},
		provenance: "Rule",
	});
	if (noPlural) {
		cells.absent(plurKey);
		return cells.table;
	}
	for (const variant of plurals) {
		if (variant.value === "NoPlural" || variant.value === "PluralOnly")
			continue;
		cells.add(plurKey, {
			form: { kind: "Word", word: variant.value, article: "de" },
			provenance: "Variant",
			variant: { dimension: "plural", id: variant.id },
		});
	}
	return cells.table;
}

const verbPronouns = ["ik", "jij", "hij", "wij", "jullie", "zij"] as const;

function splitWordAndParticle(
	value: string,
	particle: string | undefined,
): { readonly finite: string; readonly particle?: string } {
	const parts = value.split(" ");
	if (parts.length === 2 && particle !== undefined)
		return { finite: parts[0] ?? value, particle: parts[1] };
	return {
		finite: value,
		...(particle === undefined ? {} : { particle }),
	};
}

function addPresentCells(
	cells: Cells<DutchForm>,
	schema: Dumling.TableSchema,
	presentFour: readonly [string, string, string, string],
	particle: string | undefined,
	provenance: "Authored" | "Rule",
): void {
	const forms = [
		presentFour[0],
		presentFour[1],
		presentFour[2],
		presentFour[3],
		presentFour[3],
		presentFour[3],
	];
	for (const [index, coord] of DUTCH_PERSON_ROWS.entries()) {
		const finite = forms[index];
		if (!finite) continue;
		cells.add(
			cellKeyOf(
				{ verbForm: "Fin", mood: "Ind", tense: "Pres", ...coord },
				schema.keyFeatures,
			),
			{
				form: {
					kind: "Verb",
					pronoun: verbPronouns[index],
					finite,
					...(particle === undefined ? {} : { particle }),
				},
				provenance,
			},
		);
	}
}

function addPreteriteRowSet(
	cells: Cells<DutchForm>,
	schema: Dumling.TableSchema,
	number: "Sing" | "Plur",
	parts: { readonly finite: string; readonly particle?: string },
	provenance: "Authored" | "Variant" | "Rule",
	variant?: {
		readonly dimension: Dumrel.DimensionId;
		readonly id: Dumrel.VariantId;
	},
): void {
	for (const [index, coord] of DUTCH_PERSON_ROWS.entries()) {
		if (coord.number !== number) continue;
		cells.add(
			cellKeyOf(
				{ verbForm: "Fin", mood: "Ind", tense: "Past", ...coord },
				schema.keyFeatures,
			),
			{
				form: {
					kind: "Verb",
					pronoun: verbPronouns[index],
					...parts,
				},
				provenance,
				...(variant === undefined ? {} : { variant }),
			},
		);
	}
}

function addStoredPreteriteCells(
	cells: Cells<DutchForm>,
	schema: Dumling.TableSchema,
	storedPrets: readonly Dumrel.ParadigmVariant[],
	storedPretPlurs: readonly Dumrel.ParadigmVariant[],
	particle: string | undefined,
): void {
	for (const variant of storedPrets) {
		const parts = splitWordAndParticle(variant.value, particle);
		addPreteriteRowSet(cells, schema, "Sing", parts, "Variant", {
			dimension: "preterite",
			id: variant.id,
		});
		// Only derive plural preterite automatically from weak `-te`/`-de` forms;
		// strong verbs with vowel/consonant changes require `preteritePlur` (ADR 0049).
		if (
			storedPretPlurs.length === 0 &&
			(parts.finite.endsWith("te") || parts.finite.endsWith("de"))
		) {
			addPreteriteRowSet(
				cells,
				schema,
				"Plur",
				{
					finite: `${parts.finite}n`,
					...(parts.particle === undefined
						? {}
						: { particle: parts.particle }),
				},
				"Rule",
			);
		}
	}
	for (const variant of storedPretPlurs) {
		const parts = splitWordAndParticle(variant.value, particle);
		addPreteriteRowSet(cells, schema, "Plur", parts, "Variant", {
			dimension: "preteritePlur",
			id: variant.id,
		});
	}
}

function addPreteriteCells(
	cells: Cells<DutchForm>,
	input: PackDeriveInput<"nl">,
	closed: DutchClosedVerbParadigm | undefined,
	particle: string | undefined,
): void {
	const { selection, schema } = input;
	const storedPrets = selection.preterite ?? [];
	const storedPretPlurs = selection.preteritePlur ?? [];
	if (closed && storedPrets.length === 0) {
		addPreteriteRowSet(
			cells,
			schema,
			"Sing",
			{
				finite: closed.preterite[0],
				...(particle === undefined ? {} : { particle }),
			},
			"Authored",
		);
		addPreteriteRowSet(
			cells,
			schema,
			"Plur",
			{
				finite: closed.preterite[1],
				...(particle === undefined ? {} : { particle }),
			},
			"Authored",
		);
		return;
	}
	if (storedPrets.length > 0) {
		addStoredPreteriteCells(
			cells,
			schema,
			storedPrets,
			storedPretPlurs,
			particle,
		);
	}
	// When an open verb has no stored `preterite`, leave preterite Unknown
	// rather than fabricating weak forms for strong/irregular verbs (ADR 0049).
}

function addParticipleCells(
	cells: Cells<DutchForm>,
	input: PackDeriveInput<"nl">,
	closed: DutchClosedVerbParadigm | undefined,
	hasSepPrefix: string | null,
): void {
	const { lemma, selection, schema } = input;
	const partKey = cellKeyOf(
		{ verbForm: "Part", participleForm: "Past" },
		schema.keyFeatures,
	);
	const storedParts = selection.pastParticiple ?? [];
	if (storedParts.length > 0) {
		for (const variant of storedParts) {
			cells.add(partKey, {
				form: { kind: "Verb", nonFinite: variant.value },
				provenance: "Variant",
				variant: { dimension: "pastParticiple", id: variant.id },
			});
		}
		return;
	}
	if (closed) {
		if (closed.pastParticiple === "") cells.absent(partKey);
		else
			cells.add(partKey, {
				form: { kind: "Verb", nonFinite: closed.pastParticiple },
				provenance: "Authored",
			});
		return;
	}
	// Derive a regular weak participle only when a licensed preterite confirms
	// the verb is Weak; otherwise leave Unknown (ADR 0049).
	const regularPret = regularDutchPreterite(
		lemma.canonicalForm,
		hasSepPrefix,
	).sing;
	const hasWeakPret = (selection.preterite ?? []).some(
		(variant) => foldCase(variant.value, "nl") === regularPret,
	);
	if (hasWeakPret) {
		cells.add(partKey, {
			form: {
				kind: "Verb",
				nonFinite: regularDutchPastParticiple(
					lemma.canonicalForm,
					hasSepPrefix,
				),
			},
			provenance: "Rule",
		});
	}
}

function deriveVerb(input: PackDeriveInput<"nl">): PackDerivedTable<DutchForm> {
	const { lemma, schema } = input;
	const cells = new Cells<DutchForm>();
	const closed = closedDutchVerbOf(lemma);
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	const hasSepPrefix =
		typeof core.hasSepPrefix === "string" ? core.hasSepPrefix : null;
	const { base, particle } = splitDutchSeparable(
		lemma.canonicalForm,
		hasSepPrefix,
	);
	const stem = dutchVerbStem(base);
	const presentFour: readonly [string, string, string, string] =
		closed?.present ?? [stem, addDutchT(stem), addDutchT(stem), base];
	addPresentCells(
		cells,
		schema,
		presentFour,
		particle,
		closed ? "Authored" : "Rule",
	);
	addPreteriteCells(cells, input, closed, particle);
	addParticipleCells(cells, input, closed, hasSepPrefix);

	const impForm = closed ? closed.imperative : stem;
	const impKey = cellKeyOf(
		{ verbForm: "Fin", mood: "Imp", person: "2", number: "Sing" },
		schema.keyFeatures,
	);
	if (impForm === "") cells.absent(impKey);
	else
		cells.add(impKey, {
			form: {
				kind: "Verb",
				finite: impForm,
				...(particle === undefined ? {} : { particle }),
			},
			provenance: closed ? "Authored" : "Rule",
		});

	return cells.table;
}

function deriveComparison(
	input: PackDeriveInput<"nl">,
): PackDerivedTable<DutchForm> {
	const { lemma, schema } = input;
	const cells = new Cells<DutchForm>();
	const { cmp, sup, suppletive } = compareDutchWord(lemma.canonicalForm);
	const provenance = suppletive ? "Authored" : "Rule";
	cells.add(cellKeyOf({ degree: "Pos" }, schema.keyFeatures), {
		form: { kind: "Word", word: lemma.canonicalForm },
		provenance: "Rule",
	});
	cells.add(cellKeyOf({ degree: "Cmp" }, schema.keyFeatures), {
		form: { kind: "Word", word: cmp },
		provenance,
	});
	cells.add(cellKeyOf({ degree: "Sup" }, schema.keyFeatures), {
		form: { kind: "Word", word: sup },
		provenance,
	});
	return cells.table;
}

function derive(input: PackDeriveInput<"nl">): PackDerivedTable<DutchForm> {
	switch (input.lemma.kind) {
		case "NOUN":
			return deriveNoun(input);
		case "VERB":
		case "AUX":
			return deriveVerb(input);
		case "ADJ":
		case "ADV":
			return deriveComparison(input);
		default:
			return {};
	}
}

/** The Dutch Inflection Pack (nl/ADR-0004, ADR 0049). */
export const dutchInflectionPack: DutchInflectionPack = {
	language: "nl",
	version: "1",
	schemaFor,
	derive,
	formOfSurface: dutchFormOfSurface,
	codec: { key: dutchFormKey },
	display: displayDutchForm,
	labels: dutchLabels,
};
