import { type Infer, v } from "convex/values";
import { checkIfGrundform } from "dumcorpus/runtime";
import type * as Dumling from "dumling/types";
import { attestationValencyMembers } from "../../server/attestationValencyMembers";
import { parseUnitAs } from "../../server/operationalParsing";
import type { AuthoredCatalogPort } from "./authoredCatalog";
import {
	attestationMemberValidator,
	familyValidator,
	fusionValidator,
	grundformValidator,
	kindValidator,
	languageValidator,
	realizationCoverageValidator,
	surfaceSpellingValidator,
} from "./coreValidators";

/** One value, a set of values, or a noun's `mixed` gender (der oder das Balg). */
const presentedFeatureValueValidator = v.union(
	v.null(),
	v.string(),
	v.array(v.string()),
	v.object({ mixed: v.array(v.string()) }),
);

/** Convex records support bracketed Dumling feature names; objects do not. */
export const presentedFeatureSetValidator = v.record(
	v.string(),
	presentedFeatureValueValidator,
);

export const presentedLemmaValidator = v.object({
	language: languageValidator,
	canonicalForm: v.string(),
	family: familyValidator,
	kind: kindValidator,
	coreFeatures: presentedFeatureSetValidator,
});

export const presentedSurfaceValidator = v.object({
	language: languageValidator,
	normalizedSurface: v.string(),
	spelling: surfaceSpellingValidator,
	grundform: grundformValidator,
	surfaceFeatures: v.object({
		historicalStatus: v.union(v.null(), v.literal("Archaic")),
	}),
	lemma: presentedLemmaValidator,
	inflectionalFeatures: presentedFeatureSetValidator,
});

/**
 * A Fusion one Attestation reaches (ADR 0035): the fused word, the
 * components this Attestation realizes, and the authored one-liner, if any.
 */
const presentedFusionValidator = v.object({
	...fusionValidator.fields,
	realized: v.array(v.number()),
	oneLiner: v.union(v.null(), v.string()),
});

const presentedShorthandValidator = v.object({
	kind: v.union(v.literal("Clitic"), v.literal("Abbreviation")),
	form: v.string(),
	expansions: v.array(v.string()),
	formula: v.string(),
});

const presentedAuxiliaryEvidenceValidator = v.object({
	canonicalForm: v.string(),
	emojiDescription: v.string(),
});

export const presentedAttestationValidator = v.object({
	members: v.array(attestationMemberValidator),
	/** Members realizing a valency marker, such as a governed preposition. */
	valencyMembers: v.array(v.number()),
	realizationCoverage: realizationCoverageValidator,
	surface: presentedSurfaceValidator,
	fusions: v.array(presentedFusionValidator),
	/** Attested subject expletive member (`es` / `'s`), when present on the occurrence. */
	expletiveEvidence: v.optional(attestationMemberValidator),
	/** Realized German auxiliary Reading evidence (`werden 💭`, `haben 📌`, etc., #1415). */
	auxiliaryEvidence: v.optional(v.array(presentedAuxiliaryEvidenceValidator)),
	/** Structural expansions of any `Shorthand` members (`'ne = eine`, `z.B. = zum Beispiel`). */
	shorthands: v.optional(v.array(presentedShorthandValidator)),
});

function presentParsedLemma(
	lemma: Dumling.Lemma,
): Infer<typeof presentedLemmaValidator> {
	const { language, family, kind, canonicalForm, coreFeatures } = lemma;
	return {
		language,
		family,
		kind,
		canonicalForm,
		coreFeatures: coreFeatures ?? {},
	};
}

export function presentLemma(
	value: unknown,
): Infer<typeof presentedLemmaValidator> {
	return presentParsedLemma(parseUnitAs(value, "Lemma"));
}

function presentParsedSurface(
	surface: Dumling.Surface,
): Infer<typeof presentedSurfaceValidator> {
	const assessment = checkIfGrundform(surface);
	return {
		language: surface.language,
		normalizedSurface: surface.normalizedSurface,
		spelling: surface.spelling,
		grundform: assessment.success ? assessment.value : null,
		surfaceFeatures: {
			historicalStatus: surface.surfaceFeatures?.historicalStatus ?? null,
		},
		inflectionalFeatures:
			"inflectionalFeatures" in surface
				? (surface.inflectionalFeatures ?? {})
				: {},
		lemma: presentParsedLemma(surface.lemma),
	};
}

export function presentSurface(
	value: unknown,
): Infer<typeof presentedSurfaceValidator> {
	return presentParsedSurface(parseUnitAs(value, "Surface"));
}

type PresentedAttestationCatalogPort = Pick<
	AuthoredCatalogPort,
	"fusionOneLiner"
> &
	Partial<Pick<AuthoredCatalogPort, "shorthandExpansion">>;

function cloneAttestationMember(
	member: Dumling.Attestation["members"][number],
): Infer<typeof attestationMemberValidator> {
	return member.orthography === "Fused"
		? {
				attested: member.attested,
				orthography: member.orthography,
				fusion: cloneFusion(member.fusion),
				component: member.component,
			}
		: {
				attested: member.attested,
				orthography: member.orthography,
			};
}

export async function presentParsedAttestation(
	attestation: Dumling.Attestation,
	catalog: PresentedAttestationCatalogPort,
): Promise<Infer<typeof presentedAttestationValidator>> {
	const rawExpletive =
		"expletiveEvidence" in attestation
			? attestation.expletiveEvidence
			: null;
	const expletiveEvidence =
		rawExpletive !== null && rawExpletive !== undefined
			? cloneAttestationMember(rawExpletive)
			: undefined;
	const rawAuxiliaries =
		"auxiliaryEvidence" in attestation &&
		Array.isArray(attestation.auxiliaryEvidence)
			? (attestation.auxiliaryEvidence as readonly {
					readonly canonicalForm: string;
					readonly emojiDescription: string;
				}[])
			: [];
	const auxiliaryEvidence = rawAuxiliaries.map(
		({ canonicalForm, emojiDescription }) => ({
			canonicalForm,
			emojiDescription,
		}),
	);
	const [fusions, shorthands] = await Promise.all([
		reachedFusions(attestation, catalog),
		reachedShorthands(attestation, catalog),
	]);
	return {
		members: attestation.members.map(cloneAttestationMember),
		valencyMembers: attestationValencyMembers(attestation),
		realizationCoverage: attestation.realizationCoverage,
		surface: presentParsedSurface(attestation.surface),
		fusions,
		...(expletiveEvidence !== undefined ? { expletiveEvidence } : {}),
		...(auxiliaryEvidence.length > 0 ? { auxiliaryEvidence } : {}),
		...(shorthands.length > 0 ? { shorthands } : {}),
	};
}

export async function presentAttestation(
	value: unknown,
	catalog: PresentedAttestationCatalogPort,
): Promise<Infer<typeof presentedAttestationValidator>> {
	return presentParsedAttestation(parseUnitAs(value, "Attestation"), catalog);
}

async function reachedShorthands(
	attestation: {
		readonly members: readonly {
			readonly attested: string;
			readonly orthography: string;
		}[];
		readonly surface: { readonly language: string };
	},
	catalog: PresentedAttestationCatalogPort,
): Promise<Infer<typeof presentedShorthandValidator>[]> {
	if (!catalog.shorthandExpansion) return [];
	const seen = new Set<string>();
	const shorthandTexts: string[] = [];
	for (const member of attestation.members) {
		if (member.orthography !== "Shorthand") continue;
		if (seen.has(member.attested)) continue;
		seen.add(member.attested);
		shorthandTexts.push(member.attested);
	}
	if (shorthandTexts.length === 0) return [];
	const resolved = await Promise.all(
		shorthandTexts.map((text) =>
			catalog.shorthandExpansion?.(attestation.surface.language, text),
		),
	);
	return resolved.flatMap((entry) =>
		entry
			? [
					{
						kind: entry.kind,
						form: entry.form,
						expansions: [...entry.expansions],
						formula: entry.formula,
					},
				]
			: [],
	);
}

type Fusion = Infer<typeof fusionValidator>;

function cloneFusion(fusion: {
	readonly spelling: string;
	readonly components: readonly { span: string; surface: string }[];
}): Fusion {
	return {
		spelling: fusion.spelling,
		components: fusion.components.map(({ span, surface }) => ({
			span,
			surface,
		})),
	};
}

/**
 * Every Fusion an Attestation reaches: through its `Fused` members, or
 * through a hidden article component (Hebrew `בבית`), in member order.
 */
async function reachedFusions(
	attestation: {
		readonly members: readonly (
			| { readonly orthography: "Standard" | "Typo" | "Shorthand" }
			| {
					readonly orthography: "Fused";
					readonly fusion: Fusion;
					readonly component: number;
			  }
		)[];
		readonly articleEvidence?: unknown;
		readonly surface: { readonly language: string };
	},
	catalog: PresentedAttestationCatalogPort,
): Promise<Infer<typeof presentedFusionValidator>[]> {
	const evidence = attestation.articleEvidence as
		| { kind: "Hidden"; fusion: Fusion; component: number }
		| { kind: "Owned" | "Shared" }
		| null
		| undefined;
	const pieces = [
		...attestation.members.flatMap((member) =>
			member.orthography === "Fused" ? [member] : [],
		),
		...(evidence?.kind === "Hidden" ? [evidence] : []),
	];
	const reached = new Map<
		string,
		{ readonly fusion: Fusion; readonly realized: number[] }
	>();
	for (const { fusion, component } of pieces) {
		const key = JSON.stringify(fusion);
		const known = reached.get(key);
		if (known) {
			if (!known.realized.includes(component))
				known.realized.push(component);
			continue;
		}
		reached.set(key, {
			fusion: cloneFusion(fusion),
			realized: [component],
		});
	}
	return Promise.all(
		[...reached.values()].map(async ({ fusion, realized }) => ({
			...fusion,
			realized,
			oneLiner: await catalog.fusionOneLiner(
				attestation.surface.language,
				fusion,
			),
		})),
	);
}
