import { defineGeneratedDocPage } from "../../../../lib/docs/source-mirrored-doc-pages.ts";

const document = defineGeneratedDocPage({
	description: "Dutch language pack notes.",
	order: 140,
	title: "Dutch",
	body: `
Dutch units use \`language: "nl"\`. Validate them with \`parseUnit\`
and import concrete schemas from \`dumling/schema/nl/<family>/<kind-name>\`.

## Public Classification Tree

The Dutch route and feature pages live under [/nl/](/nl/).

Start with:

- [/nl/entity/](/nl/entity/) for \`Lemma\`, \`Surface\`, and \`Attestation\`
- [/nl/entity/lemma/](/nl/entity/lemma/) for the five Lemma branches
- [/nl/entity/lemma/lexeme/](/nl/entity/lemma/lexeme/), [/nl/entity/lemma/locution/](/nl/entity/lemma/locution/), [/nl/entity/lemma/saying/](/nl/entity/lemma/saying/), [/nl/entity/lemma/foreign/](/nl/entity/lemma/foreign/), and [/nl/entity/lemma/morpheme/](/nl/entity/lemma/morpheme/) for concrete inventories
- [/nl/feature/](/nl/feature/) and [/nl/feature/attestation/](/nl/feature/attestation/) for feature pages
- [/nl/rules/](/nl/rules/) for the Dutch classification Rules

## Supported Lemma Families

| \`family\` | \`kind\` values |
| --- | --- |
| \`Lexeme\` | \`ADJ\`, \`ADP\`, \`ADV\`, \`AUX\`, \`CCONJ\`, \`DET\`, \`INTJ\`, \`NOUN\`, \`NUM\`, \`PART\`, \`PRON\`, \`PROPN\`, \`PUNCT\`, \`SCONJ\`, \`SYM\`, \`VERB\` |
| \`Morpheme\` | \`Circumfix\`, \`Duplifix\`, \`Ending\`, \`Infix\`, \`Interfix\`, \`Prefix\`, \`Root\`, \`Suffix\`, \`Suffixoid\` |
| \`Locution\` | \`ADJ\`, \`ADP\`, \`ADV\`, \`CCONJ\`, \`DET\`, \`INTJ\`, \`NOUN\`, \`NUM\`, \`PRON\`, \`SCONJ\`, \`VERB\` |
| \`Saying\` | \`Saying\` |
| \`Foreign\` | \`Foreign\` |

## Grammar Highlights

- **Two-gender nominal system.** Dutch nouns carry Core \`gender: "Com"\` (\`de\`), \`"Neut"\` (\`het\`), \`{ mixed: ["Com", "Neut"] }\` for free dual-gender nouns (\`de/het matras\`, \`de/het aanrecht\`), or \`null\` for pluralia tantum. Nouns, articles, and adjectives carry no productive grammatical case.
- **Articles and contractions.** Noun-phrase Heads own \`de\`, \`het\`, and \`een\` (including \`Shorthand\` \`'t\`/\`'n\` and \`Fused\` \`'n\` inside \`zo'n\`). Multi-word contractions (\`zo'n\`, \`da's\`, \`wat's\`, enclitic \`-ie\`) are \`Fused\` members; standalone apostrophe clitics (\`'t\`, \`'m\`, \`'r\`, \`d'r\`, \`'k\`, \`'s\`, \`m'n\`, \`z'n\`) are \`Shorthand\` members.
- **Compositional verbal Surfaces.** Finite auxiliaries (\`hebben\`, \`zijn\`, \`worden\`, \`zullen\`, recipient-passive \`krijgen\`, causative \`laten\`) fold into the main verb's Surface; modals (\`kunnen\`, \`moeten\`, \`mogen\`, \`willen\`, \`hoeven\`) and \`gaan\` remain \`VERB\`. Infinitive \`te\` is a separate \`PART\` token.
- **Caseless valency.** Dutch governors record \`Subject\`, \`DirectObject\`, \`IndirectObject\`, caseless \`Preposition\`, and caseless \`Reflexive\` (\`zich\`), with pronominal adverbs (\`erop\`, \`daarmee\`, \`waarover\`, split \`er ... aan\`) satisfying \`Preposition\` evidence.
- **Ligature folding.** Canonical Form normalization folds Unicode digraph ligatures \`Ĳ\`/\`ĳ\` to \`ij\`.

## Schema access

\`\`\`ts
import { lemmaSchema } from "dumling/schema/nl/lexeme/noun";

const formSchema = lemmaSchema.shape.canonicalForm;
\`\`\`
`,
});

export default document;
