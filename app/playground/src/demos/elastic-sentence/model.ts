import type { NoteTitleTone } from "lego";

export type SurfaceMode = "compare" | "reflow" | "page";

export type PenMarkTiming = "interim-only" | "subtle-on-reading";

export type CardKind = "attestation" | "surface" | "lemma" | "reading";

export type ProseToken =
	| {
			readonly kind: "word";
			readonly id: string;
			readonly text: string;
			readonly caseId?: string;
			readonly slot?: string;
			readonly genderTone?: NoteTitleTone;
	  }
	| { readonly kind: "gap"; readonly text: string };

export type ProseParagraph = {
	readonly id: string;
	readonly tokens: readonly ProseToken[];
};

export type SyntaxArcSpec = {
	readonly id: string;
	readonly fromSlot: string;
	readonly toSlot: string;
	readonly placement: "above" | "below";
	readonly style: "solid" | "dashed";
	readonly label: string;
	readonly roleText: string;
};

export type FusionSpec = {
	readonly slot: string;
	readonly fused: string;
	readonly parts: readonly [string, string];
	readonly note: string;
};

export type TelescopeSpec = {
	readonly memberSlots: readonly string[];
	readonly interveningSlots: readonly string[];
	readonly collapsedTokens: readonly string[];
	readonly caption: string;
};

export type ElasticCase = {
	readonly id: string;
	readonly label: string;
	readonly genderTone?: NoteTitleTone;
	readonly reading: {
		readonly emoji: string;
		readonly title: string;
		readonly article?: string;
		readonly ipa: string;
		readonly gloss: string;
		readonly definition: string;
		readonly quote: string;
		readonly quoteMarks: readonly string[];
		readonly tags: readonly string[];
	};
	readonly attestation: {
		readonly title: string;
		readonly caption: string;
		readonly surfaceLine: string;
		readonly arcs: readonly SyntaxArcSpec[];
		readonly fusion?: FusionSpec;
		readonly telescope?: TelescopeSpec;
		readonly contrast?: readonly {
			readonly phrase: string;
			readonly gloss: string;
			readonly current?: boolean;
		}[];
		readonly roles: readonly {
			readonly slot: string;
			readonly label: string;
			readonly detail: string;
		}[];
	};
	readonly surface: {
		readonly title: string;
		readonly caption: string;
		readonly nextTitle: string;
		readonly morphemes: readonly {
			readonly text: string;
			readonly tag?: string;
			readonly accent?: boolean;
			readonly zero?: boolean;
		}[];
		readonly ruleChip: string;
		readonly note: string;
	};
	readonly lemma: {
		readonly title: string;
		readonly caption: string;
		readonly principalParts: readonly string[];
		readonly summary: string;
	};
};
