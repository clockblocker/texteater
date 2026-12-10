import type {
	ModalClauseType,
	ModalPragmaticTone,
} from "../../../../member.js";

/**
 * Prose-free typed clause-type and pragmatic-tone coordinates for every German
 * modal particle sense powering the Modalpartikeln Faceted Lens (ADR 0059).
 */
export const modalParticleFacets: Readonly<
	Record<
		string,
		{
			readonly clauseTypes: readonly ModalClauseType[];
			readonly pragmaticTone: ModalPragmaticTone;
		}
	>
> = {
	"aber/😲": { clauseTypes: ["Exclamation"], pragmaticTone: "Surprise" },
	"auch/😤": {
		clauseTypes: ["Exclamation", "Question", "Declarative"],
		pragmaticTone: "Irritation",
	},
	"auch/✅": { clauseTypes: ["Declarative"], pragmaticTone: "Confirmation" },
	"auch/🤔": { clauseTypes: ["Question"], pragmaticTone: "Doubt" },
	"bloß/⚠": { clauseTypes: ["Imperative"], pragmaticTone: "Warning" },
	"bloß/😟": {
		clauseTypes: ["RhetoricalQuestion", "Question"],
		pragmaticTone: "Doubt",
	},
	"bloß/🙏": { clauseTypes: ["Optative"], pragmaticTone: "Hope" },
	"denn/❓": { clauseTypes: ["Question"], pragmaticTone: "Casual" },
	"denn/➡": { clauseTypes: ["Declarative"], pragmaticTone: "Emphasis" },
	"denn/🙄": {
		clauseTypes: ["RhetoricalQuestion"],
		pragmaticTone: "Irritation",
	},
	"doch/👉": {
		clauseTypes: ["Imperative", "Optative"],
		pragmaticTone: "Emphasis",
	},
	"doch/💡": {
		clauseTypes: ["Declarative"],
		pragmaticTone: "SharedKnowledge",
	},
	"doch/😠": { clauseTypes: ["Exclamation"], pragmaticTone: "Irritation" },
	"doch/🤞": { clauseTypes: ["Question"], pragmaticTone: "Hope" },
	"doch/🤔": { clauseTypes: ["Question"], pragmaticTone: "Doubt" },
	"eben/🤷": { clauseTypes: ["Declarative"], pragmaticTone: "Resignation" },
	"eigentlich/🧐": { clauseTypes: ["Question"], pragmaticTone: "Emphasis" },
	"eigentlich/💭": { clauseTypes: ["Question"], pragmaticTone: "Casual" },
	"einfach/🤷": {
		clauseTypes: ["Declarative"],
		pragmaticTone: "Resignation",
	},
	"einfach/👍": {
		clauseTypes: ["Imperative", "Question"],
		pragmaticTone: "Softening",
	},
	"einfach/😳": { clauseTypes: ["Declarative"], pragmaticTone: "Surprise" },
	"einfach/🤩": { clauseTypes: ["Exclamation"], pragmaticTone: "Emphasis" },
	"einmal/🫴": {
		clauseTypes: ["Imperative", "Declarative", "Question"],
		pragmaticTone: "Softening",
	},
	"etwa/😨": { clauseTypes: ["Question"], pragmaticTone: "Surprise" },
	"etwa/😒": {
		clauseTypes: ["RhetoricalQuestion", "Question"],
		pragmaticTone: "Irritation",
	},
	"etwa/🎲": { clauseTypes: ["Declarative"], pragmaticTone: "Doubt" },
	"etwa/🙅": { clauseTypes: ["Declarative"], pragmaticTone: "Confirmation" },
	"halt/🤷": { clauseTypes: ["Declarative"], pragmaticTone: "Resignation" },
	"halt/🤝": {
		clauseTypes: ["Declarative"],
		pragmaticTone: "SharedKnowledge",
	},
	"halt/🤷👉": { clauseTypes: ["Imperative"], pragmaticTone: "Resignation" },
	"halt/❗": { clauseTypes: ["Declarative"], pragmaticTone: "Emphasis" },
	"ja/🤝": {
		clauseTypes: ["Declarative"],
		pragmaticTone: "SharedKnowledge",
	},
	"ja/😮": {
		clauseTypes: ["Declarative", "Exclamation"],
		pragmaticTone: "Surprise",
	},
	"ja/⚖": { clauseTypes: ["Declarative"], pragmaticTone: "Confirmation" },
	"ja/⚠": { clauseTypes: ["Imperative"], pragmaticTone: "Warning" },
	"nur/😟": {
		clauseTypes: ["Question", "RhetoricalQuestion"],
		pragmaticTone: "Doubt",
	},
	"nur/👍": {
		clauseTypes: ["Imperative", "Declarative"],
		pragmaticTone: "Softening",
	},
	"nur/🙏": {
		clauseTypes: ["Optative", "Exclamation"],
		pragmaticTone: "Hope",
	},
	"ruhig/🤷": { clauseTypes: ["Declarative"], pragmaticTone: "Resignation" },
	"ruhig/👌": { clauseTypes: ["Imperative"], pragmaticTone: "Softening" },
	"ruhig/😌": { clauseTypes: ["Declarative"], pragmaticTone: "Softening" },
	"schon/❗": {
		clauseTypes: ["Declarative", "Exclamation"],
		pragmaticTone: "Emphasis",
	},
	"schon/😤": { clauseTypes: ["Imperative"], pragmaticTone: "Irritation" },
	"schon/➡": { clauseTypes: ["Declarative"], pragmaticTone: "Confirmation" },
	"schon/😌": { clauseTypes: ["Declarative"], pragmaticTone: "Hope" },
	"schon/🙄": {
		clauseTypes: ["RhetoricalQuestion"],
		pragmaticTone: "Irritation",
	},
	"vielleicht/🤯": {
		clauseTypes: ["Exclamation"],
		pragmaticTone: "Surprise",
	},
	"vielleicht/😒": {
		clauseTypes: ["RhetoricalQuestion", "Question"],
		pragmaticTone: "Irritation",
	},
	"wohl/🤔": {
		clauseTypes: ["Declarative", "RhetoricalQuestion"],
		pragmaticTone: "Assumption",
	},
	"wohl/❗": {
		clauseTypes: ["Declarative", "Imperative"],
		pragmaticTone: "Emphasis",
	},
};
