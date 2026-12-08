import type { NoteTitleTone } from "lego";

export type PortalApproach = "compare" | "bloom" | "echo";

export type HistoryMode = "chapter-5" | "day-1";

export type CardKind = "attestation" | "surface" | "lemma" | "reading";

export type Sighting = {
	readonly id: string;
	readonly source: string;
	readonly quote: string;
	readonly marks: readonly string[];
	/** True when the learner has already met this sighting by Chapter 5. */
	readonly metInChapter5: boolean;
	/** True when already met on Day 1 (cold start). */
	readonly metOnDay1: boolean;
};

export type GridCell = {
	readonly id: string;
	readonly row: string;
	readonly col: string;
	readonly article?: string;
	readonly form: string;
	readonly active?: boolean;
	readonly syncreticTwin?: boolean;
	readonly twinNote?: string;
	readonly zeroMarked?: boolean;
	readonly genderTone?: NoteTitleTone;
	readonly sighting?: Sighting;
};

export type LicenceReading = {
	readonly id: string;
	readonly emoji: string;
	readonly gloss: string;
	readonly singular: string;
	readonly plural: string;
	readonly pattern: string;
	readonly active: boolean;
	readonly sighting?: Sighting;
};

export type BloomSpec =
	| {
			readonly kind: "article-square";
			readonly coordinate: string;
			readonly trigger: string;
			readonly cols: readonly string[];
			readonly rows: readonly string[];
			readonly cells: readonly GridCell[];
			readonly takeaway: string;
	  }
	| {
			readonly kind: "declension-grid";
			readonly coordinate: string;
			readonly lockHint: string;
			readonly cols: readonly string[];
			readonly rows: readonly string[];
			readonly cells: readonly GridCell[];
	  }
	| {
			readonly kind: "noun-grid";
			readonly coordinate: string;
			readonly zeroTrapNote?: string;
			readonly cols: readonly string[];
			readonly rows: readonly string[];
			readonly cells: readonly GridCell[];
	  }
	| {
			readonly kind: "licence-doublet";
			readonly coordinate: string;
			readonly lemmaTitle: string;
			readonly groups: readonly LicenceReading[];
			readonly takeaway: string;
	  }
	| {
			readonly kind: "verb-ablaut";
			readonly coordinate: string;
			readonly vowelArc: readonly [string, string, string];
			readonly patternLabel: string;
			readonly cols: readonly string[];
			readonly rows: readonly string[];
			readonly cells: readonly GridCell[];
	  }
	| {
			readonly kind: "locution-frame";
			readonly coordinate: string;
			readonly reason: string;
			readonly slots: readonly {
				readonly id: string;
				readonly text: string;
				readonly role: "fixed" | "slot" | "verb";
				readonly tag: string;
			}[];
			readonly verbNote: string;
	  };

export type SpineLine = {
	readonly id: string;
	readonly before: string;
	readonly spine: string;
	readonly after: string;
	readonly lemmaHint: string;
	readonly current?: boolean;
	readonly sighting: Sighting;
};

type EchoStamp = {
	readonly id: string;
	readonly label: string;
	readonly role: "stem" | "marker" | "context";
	readonly constellationTitle: string;
	readonly lines: readonly SpineLine[];
	readonly contrastNote?: string;
};

type EchoSpec = {
	readonly defaultStampId: string;
	readonly stamps: readonly EchoStamp[];
};

export type GrammarCase = {
	readonly unitId: string;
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
	readonly attestation?: {
		readonly title: string;
		readonly caption: string;
		readonly rawTokens: readonly string[];
		readonly surfaceLine: string;
		readonly note: string;
	};
	readonly surface: {
		readonly title: string;
		readonly caption: string;
		readonly nextTitle: string;
		readonly bloom: BloomSpec;
		readonly echo: EchoSpec;
	};
	readonly lemma: {
		readonly title: string;
		readonly caption: string;
		readonly principalParts: readonly string[];
		readonly summary: string;
		readonly metForms: readonly {
			readonly form: string;
			readonly role: string;
			readonly source: string;
		}[];
	};
};
