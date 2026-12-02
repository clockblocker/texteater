import { type Infer, v } from "convex/values";
import {
	checkIfGrundform,
	dutchFusions,
	germanFusions,
} from "dumcorpus/inventories";
import { attestationValencyMembers } from "../../server/attestationValencyMembers";
import { parseUnitAs } from "../../server/operationalParsing";
import {
	attestationMemberValidator,
	familyValidator,
	fusionValidator,
	grundformValidator,
	kindValidator,
	languageValidator,
	realizationCoverageValidator,
	surfaceSpellingValidator,
} from "./validators";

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

export const presentedAttestationValidator = v.object({
	members: v.array(attestationMemberValidator),
	/** Members realizing a valency marker, such as a governed preposition. */
	valencyMembers: v.array(v.number()),
	realizationCoverage: realizationCoverageValidator,
	surface: presentedSurfaceValidator,
	fusions: v.array(presentedFusionValidator),
});

export function presentLemma(
	value: unknown,
): Infer<typeof presentedLemmaValidator> {
	const lemma = parseUnitAs(value, "Lemma");
	const { language, family, kind, canonicalForm, coreFeatures } = lemma;
	return {
		language,
		family,
		kind,
		canonicalForm,
		coreFeatures: coreFeatures ?? {},
	};
}
export function presentSurface(
	value: unknown,
): Infer<typeof presentedSurfaceValidator> {
	const surface = parseUnitAs(value, "Surface");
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
		lemma: presentLemma(surface.lemma),
	};
}
export function presentAttestation(
	value: unknown,
): Infer<typeof presentedAttestationValidator> {
	const attestation = parseUnitAs(value, "Attestation");
	return {
		members: attestation.members.map((member) =>
			member.orthography === "Fused"
				? {
						attested: member.attested,
						orthography: member.orthography,
						fusion: cloneFusion(member.fusion),
						component: member.component,
					}
				: {
						attested: member.attested,
						orthography: member.orthography,
					},
		),
		valencyMembers: attestationValencyMembers(attestation),
		realizationCoverage: attestation.realizationCoverage,
		surface: presentSurface(attestation.surface),
		fusions: reachedFusions(attestation),
	};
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

/** dumcorpus's closed German fusions (im, zum, aufs), keyed by form. */
const closedGermanFusions = new Map(
	germanFusions.map((entry) => [entry.form, entry] as const),
);

/**
 * The one-liner a German Fusion Block shows. A closed fusion (im, zum) shows
 * dumcorpus's reviewed line, which also names the case. A clitic fusion
 * (geht's, auf'm) shows the fused spelling and the words this Sentence
 * reads it as, „geht's“ ist „geht es“, since the reviewed clitic lines hedge
 * between readings.
 */
export function germanFusionOneLiner(fusion: Fusion): string {
	const closed = closedGermanFusions.get(
		fusion.spelling.toLocaleLowerCase("de"),
	);
	if (
		closed &&
		closed.components.length === fusion.components.length &&
		closed.components.every(
			({ surface }, index) =>
				fusion.components[index]?.surface === surface,
		)
	)
		return closed.oneLiner;
	return `„${fusion.spelling}“ ist „${fusion.components
		.map(({ surface }) => surface)
		.join(" ")}“.`;
}

/** The one-liner a Dutch Fusion Block shows (nl/ADR-0010). */
function dutchFusionOneLiner(fusion: Fusion): string {
	const key = fusion.spelling
		.toLocaleLowerCase("nl")
		.replace(/[’‘´`]/gu, "'");
	const entry = Object.hasOwn(dutchFusions, key)
		? dutchFusions[key]
		: undefined;
	if (
		entry &&
		entry.components.length === fusion.components.length &&
		entry.components.every(
			({ surface }, index) =>
				fusion.components[index]?.surface === surface,
		)
	)
		return entry.explanation;
	return `‘${fusion.spelling}’ is ‘${fusion.components
		.map(({ surface }) => surface)
		.join(" ")}’.`;
}

/** Language-dispatched Fusion Block one-liners; languages without one show null. */
function fusionOneLinerFor(language: string, fusion: Fusion): string | null {
	switch (language) {
		case "de":
			return germanFusionOneLiner(fusion);
		case "nl":
			return dutchFusionOneLiner(fusion);
		default:
			return null;
	}
}

/**
 * Every Fusion an Attestation reaches: through its `Fused` members, or
 * through a hidden article component (Hebrew `בבית`), in member order.
 */
function reachedFusions(attestation: {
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
}): Infer<typeof presentedFusionValidator>[] {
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
	const reached = new Map<string, Infer<typeof presentedFusionValidator>>();
	for (const { fusion, component } of pieces) {
		const key = JSON.stringify(fusion);
		const known = reached.get(key);
		if (known) {
			if (!known.realized.includes(component))
				known.realized.push(component);
			continue;
		}
		reached.set(key, {
			...cloneFusion(fusion),
			realized: [component],
			oneLiner: fusionOneLinerFor(attestation.surface.language, fusion),
		});
	}
	return [...reached.values()];
}
