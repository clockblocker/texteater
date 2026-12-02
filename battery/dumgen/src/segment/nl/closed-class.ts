/**
 * Dutch closed-class spelling catalog (`DET`, `PRON`, `PART`) derived from
 * `dutchInventory.members` plus productive inflected determiner/pronoun forms
 * with strict Dumling 5-key inflectional feature bags (nl/ADR-0005, nl/ADR-0008).
 */
import { type AuthoredMember, dutchInventory } from "dumcorpus/inventories";
import { foldCase, isSyncreticUnit } from "dumling";
import type * as Dumling from "dumling/types";
import type { ClosedClassIdentity } from "../segmented-sentence.js";
import { normalizeDutchApostrophe } from "./normalize.js";

export type DutchClosedRealization = {
	readonly member: AuthoredMember<"nl">;
	readonly spelled: string;
	/** Canonical normalized surface form (`"haar"` for `'r`/`d'r`, `"onze"` for stem `ons`). */
	readonly normalizedSurface: string;
	/** Full strict Dumling Surface inflectional bag, or `null` when unmarked. */
	readonly surfaceFeatures: Readonly<Record<string, string | null>> | null;
	readonly spellingKind: "Canonical";
};

type StemInflection = {
	readonly form: string;
	readonly cell: Readonly<Record<string, string | null>> | null;
};

const detCell = (
	overrides: Partial<
		Record<
			"degree" | "gender" | "number" | "gender[psor]" | "number[psor]",
			string | null
		>
	>,
): Readonly<Record<string, string | null>> => ({
	degree: null,
	gender: null,
	number: null,
	"gender[psor]": null,
	"number[psor]": null,
	...overrides,
});

const pronCell = (
	overrides: Partial<
		Record<
			"case" | "gender" | "number" | "gender[psor]" | "number[psor]",
			string | null
		>
	>,
): Readonly<Record<string, string | null>> => ({
	case: null,
	gender: null,
	number: null,
	"gender[psor]": null,
	"number[psor]": null,
	...overrides,
});

/** Inflected forms of Dutch stem determiners (`DET`) with full strict 5-key Surface bags. */
const detStemInflections: Readonly<Record<string, readonly StemInflection[]>> =
	{
		ons: [
			{ form: "ons", cell: detCell({ gender: "Neut", number: "Sing" }) },
			{ form: "onze", cell: detCell({ gender: "Com", number: "Sing" }) },
			{ form: "onze", cell: detCell({ number: "Plur" }) },
		],
		welk: [
			{ form: "welk", cell: detCell({ gender: "Neut", number: "Sing" }) },
			{ form: "welke", cell: detCell({ gender: "Com", number: "Sing" }) },
			{ form: "welke", cell: detCell({ number: "Plur" }) },
		],
		elk: [
			{ form: "elk", cell: detCell({ gender: "Neut", number: "Sing" }) },
			{ form: "elke", cell: detCell({ gender: "Com", number: "Sing" }) },
		],
		ieder: [
			{
				form: "ieder",
				cell: detCell({ gender: "Neut", number: "Sing" }),
			},
			{
				form: "iedere",
				cell: detCell({ gender: "Com", number: "Sing" }),
			},
		],
		al: [
			{ form: "al", cell: null },
			{ form: "alle", cell: detCell({ number: "Plur" }) },
		],
		sommig: [{ form: "sommige", cell: detCell({ number: "Plur" }) }],
		enig: [
			{ form: "enig", cell: detCell({ gender: "Neut", number: "Sing" }) },
			{ form: "enige", cell: detCell({ gender: "Com", number: "Sing" }) },
			{ form: "enige", cell: detCell({ number: "Plur" }) },
		],
		enkel: [
			{
				form: "enkel",
				cell: detCell({ gender: "Neut", number: "Sing" }),
			},
			{ form: "enkele", cell: detCell({ number: "Plur" }) },
			{
				form: "enkele",
				cell: detCell({ gender: "Com", number: "Sing" }),
			},
		],
		menig: [
			{
				form: "menig",
				cell: detCell({ gender: "Neut", number: "Sing" }),
			},
			{
				form: "menige",
				cell: detCell({ gender: "Com", number: "Sing" }),
			},
		],
		veel: [{ form: "veel", cell: detCell({ degree: "Pos" }) }],
		weinig: [{ form: "weinig", cell: detCell({ degree: "Pos" }) }],
		beide: [{ form: "beide", cell: detCell({ number: "Plur" }) }],
	};

/** Shorthand clitic spellings mapped to canonical Dutch closed-class lemmas. */
const closedCliticAliases: Readonly<Record<string, readonly string[]>> = {
	"'t": ["het"],
	"'n": ["een"],
	"'m": ["hem"],
	"'r": ["haar"],
	"d'r": ["haar"],
	"'k": ["ik"],
	"m'n": ["mijn"],
	"z'n": ["zijn"],
	"'ns": ["eens"],
	"'s": ["eens"],
	"-ie": ["ie"],
	je: ["jouw"],
};

/** Inflected forms of Dutch `wie` (`wiens`, `wier`) and `beide` (`beiden`, Core already marks Plur). */
const pronStemInflections: Readonly<Record<string, readonly StemInflection[]>> =
	{
		wie: [
			{ form: "wie", cell: null },
			{
				form: "wiens",
				cell: pronCell({ case: "Gen", gender: "Masc", number: "Sing" }),
			},
			{
				form: "wier",
				cell: pronCell({ case: "Gen", gender: "Fem", number: "Sing" }),
			},
			{
				form: "wier",
				cell: pronCell({ case: "Gen", number: "Plur" }),
			},
		],
		beide: [
			{ form: "beide", cell: null },
			{ form: "beiden", cell: null },
		],
	};

let cachedIndex: ReadonlyMap<string, DutchClosedRealization[]> | undefined;

function indexMember(
	member: AuthoredMember<"nl">,
	add: (spelling: string, entry: DutchClosedRealization) => void,
): void {
	const { kind, canonicalForm } = member.lemma;
	const folded = foldCase(canonicalForm, "nl");
	const stemForms =
		kind === "DET"
			? detStemInflections[folded]
			: kind === "PRON"
				? pronStemInflections[folded]
				: undefined;
	if (stemForms) {
		for (const { form, cell } of stemForms) {
			add(form, {
				member,
				spelled: form,
				normalizedSurface: foldCase(form, "nl"),
				surfaceFeatures: cell,
				spellingKind: "Canonical",
			});
		}
	} else {
		add(canonicalForm, {
			member,
			spelled: canonicalForm,
			normalizedSurface: folded,
			surfaceFeatures: null,
			spellingKind: "Canonical",
		});
	}
	for (const [alias, targets] of Object.entries(closedCliticAliases)) {
		if (!targets.includes(folded)) continue;
		if (alias === "je" && kind !== "DET") continue;
		add(alias, {
			member,
			spelled: alias,
			normalizedSurface: folded,
			surfaceFeatures: null,
			spellingKind: "Canonical",
		});
	}
}

function buildIndex(): ReadonlyMap<string, DutchClosedRealization[]> {
	const index = new Map<string, DutchClosedRealization[]>();
	const add = (spelling: string, entry: DutchClosedRealization) => {
		const key = foldCase(normalizeDutchApostrophe(spelling), "nl");
		const list = index.get(key);
		if (list) list.push(entry);
		else index.set(key, [entry]);
	};

	for (const member of dutchInventory.members) {
		if (isSyncreticUnit(member.lemma)) continue;
		const { kind } = member.lemma;
		if (kind !== "DET" && kind !== "PRON" && kind !== "PART") continue;
		indexMember(member, add);
	}
	return index;
}

export function dutchClosedRealizationsFor(
	spelling: string,
	kind?: "DET" | "PRON" | "PART",
): readonly DutchClosedRealization[] {
	cachedIndex ??= buildIndex();
	const key = foldCase(normalizeDutchApostrophe(spelling), "nl");
	const entries = cachedIndex.get(key) ?? [];
	return kind === undefined
		? entries
		: entries.filter(({ member }) => member.lemma.kind === kind);
}

/** Extracts `ClosedClassIdentity` for a Dutch `DET` or `PRON` member. */
export function dutchClosedIdentityOf(
	lemma: Dumling.Lemma<"nl">,
): ClosedClassIdentity | undefined {
	if (
		lemma.family !== "Lexeme" ||
		(lemma.kind !== "DET" && lemma.kind !== "PRON")
	)
		return undefined;
	const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
	return {
		kind: lemma.kind,
		canonicalForm: lemma.canonicalForm,
		pronType: typeof core.pronType === "string" ? core.pronType : null,
		...(core.poss === "Yes" ? { poss: "Yes" as const } : {}),
	};
}
