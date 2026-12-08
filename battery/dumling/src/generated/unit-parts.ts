// Generated from canonical Zod unit schemas. Run bun run generate.
export type UnitKind = "Lemma" | "Surface" | "Reading" | "Attestation";
type FusionComponent = { span: string; surface: string };
type AttestationFusion = {
	spelling: string;
	components: [FusionComponent, FusionComponent, ...Array<FusionComponent>];
};
export type VariantTag = "Licensed" | "Historical" | "Regional" | "Expressive";
export type SurfaceSpelling =
	| { kind: "Canonical" }
	| { kind: "Variant"; variantTags: [VariantTag, ...Array<VariantTag>] };
export type SurfaceFeatures = { historicalStatus: "Archaic" | null } | null;
export type AttestationMember =
	| { attested: string; orthography: "Standard" | "Typo" | "Shorthand" }
	| {
			attested: string;
			orthography: "Fused";
			fusion: AttestationFusion;
			component: number;
	  };
export type ArticleEvidence =
	| { kind: "Owned"; member: number }
	| { kind: "Shared"; article: AttestationMember }
	| { kind: "Hidden"; fusion: AttestationFusion; component: number };
export interface NoKind {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	Circumfix: never;
	DET: never;
	Duplifix: never;
	Ending: never;
	Foreign: never;
	INTJ: never;
	Infix: never;
	Interfix: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: never;
	PROPN: never;
	PUNCT: never;
	Prefix: never;
	Root: never;
	SCONJ: never;
	SYM: never;
	Saying: never;
	Suffix: never;
	Suffixoid: never;
	Transfix: never;
	VERB: never;
}
export interface NonForeignKinds {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	Circumfix: never;
	DET: never;
	Duplifix: never;
	Ending: never;
	INTJ: never;
	Infix: never;
	Interfix: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: never;
	PROPN: never;
	PUNCT: never;
	Prefix: never;
	Root: never;
	SCONJ: never;
	SYM: never;
	Saying: never;
	Suffix: never;
	Suffixoid: never;
	Transfix: never;
	VERB: never;
}
export interface NonLexemeKinds {
	Circumfix: never;
	Duplifix: never;
	Ending: never;
	Foreign: never;
	Infix: never;
	Interfix: never;
	Prefix: never;
	Root: never;
	Saying: never;
	Suffix: never;
	Suffixoid: never;
	Transfix: never;
}
export interface NonLocutionKinds {
	AUX: never;
	Circumfix: never;
	Duplifix: never;
	Ending: never;
	Foreign: never;
	Infix: never;
	Interfix: never;
	PART: never;
	PROPN: never;
	PUNCT: never;
	Prefix: never;
	Root: never;
	SYM: never;
	Saying: never;
	Suffix: never;
	Suffixoid: never;
	Transfix: never;
}
export interface NonMorphemeKinds {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	DET: never;
	Foreign: never;
	INTJ: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: never;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	Saying: never;
	VERB: never;
}
export interface NonSayingKinds {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	Circumfix: never;
	DET: never;
	Duplifix: never;
	Ending: never;
	Foreign: never;
	INTJ: never;
	Infix: never;
	Interfix: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: never;
	PROPN: never;
	PUNCT: never;
	Prefix: never;
	Root: never;
	SCONJ: never;
	SYM: never;
	Suffix: never;
	Suffixoid: never;
	Transfix: never;
	VERB: never;
}
export interface NoFamilyGrid {
	Foreign: NoKind;
	Lexeme: NoKind;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
