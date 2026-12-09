/**
 * Luna's one call per open-route click (#862, #639): it writes the
 * unit's Canonical Form and each member's spelling, in lexical casing,
 * with the stored Lemma candidates as hints. jev has already judged the
 * route's features and which members are Typos; Luna only writes text.
 * Luna's letters are taken only for a member judged Typo or Shorthand and
 * for a suspended fragment; a Standard member keeps its own letters, in
 * the casing Luna gave it when Luna wrote the same word, so a member Luna
 * dropped or wrote as its headword never loses the click (#876). No code
 * lowercases by position. Where `resolve.reading` may ask Luna for an
 * Emoji Description, the same call drafts it before the headword, so the
 * click needs no second Luna call.
 */
import { isRecord } from "common-utils";
import { foldCase } from "dumling";
import { InvalidModelOutput } from "../../errors.js";
import type { LunaDraft } from "../../luna.js";
import type { LemmaCandidate } from "../types.js";
import type { MemberOrthography } from "./member-spelling.js";
import { canonicalForm, routeGuidance } from "./prompts.js";
import {
	germanDraftPrompt as draftPrompt,
	germanEmojiDescriptionSchema as emojiDescriptionSchema,
	markGermanTarget as markedSentence,
} from "./reading.js";
import { fixedSpelling, type Target, targetState } from "./target.js";

/** The stage of Luna's Canonical Form call, as its trace and a host's stored answers name it. */
export const canonicalStage = "canonical";

/** What grammar fixed before Luna writes: the judged features and what stays out of the headword. */
export type Judged = {
	readonly orthographies: readonly MemberOrthography[];
	/**
	 * The judged Core Features and Surface features Luna's headword must
	 * fit; absent while jev is still judging them, for a request sent
	 * before its answer.
	 */
	readonly features?: Readonly<Record<string, unknown>>;
	/** Members that are no part of the headword: an owned article, a governed preposition. */
	readonly outsideHeadword: ReadonlySet<number>;
	/**
	 * A verbal unit's members judged auxiliaries: part of its Surface, never
	 * of its headword (Rule de/auxiliary-joins-the-verb-it-serves).
	 */
	readonly auxiliaries?: ReadonlySet<number>;
	/** The word each ambiguous fused piece or shorthand stands for, by Segment. */
	readonly readings: ReadonlyMap<number, string>;
};

/** What Luna wrote: the Canonical Form and every member's spelling, aligned. */
export type Written = {
	readonly canonicalForm: string;
	readonly members: readonly string[];
	/** A NOUN's definite article in the nominative singular, or none (#876). */
	readonly article?: "der" | "die" | "das" | "none";
	/** The Emoji Description Luna drafted before the headword, unchecked. */
	readonly drafted?: string;
};

/** Whether Luna writes the unit's article beside its headword: a common NOUN Lexeme. */
const writesArticle = (target: Target) =>
	target.route.family === "Lexeme" && target.route.kind === "NOUN";

const nounArticles = ["der", "die", "das", "none"] as const;

/**
 * The most tokens the Canonical Form call may write: a draft, a headword
 * and a word per member came to at most 213 tokens over 12,350 cached
 * answers, a Saying's with 14 members among them.
 */
export const canonicalOutputLimit = 512;

const discontinuous = new Set([
	"Lexeme/ADP",
	"Lexeme/CCONJ",
	"Lexeme/SCONJ",
	"Locution/ADP",
	"Locution/CCONJ",
	"Locution/SCONJ",
]);

/** A fragment ending in a hyphen, which a coordinated compound completes. */
const suspendedFragment = /^(.+)[-‐‑]$/u;

/**
 * The system prompt: the task, the casing and member lines, the route's
 * line, and the Emoji Description's guidance when the call drafts one.
 */
function systemPrompt(target: Target, drafts: boolean): string {
	const key = `${target.route.family}/${target.route.kind}`;
	const guidance =
		routeGuidance[key] ??
		(target.route.family === "Locution"
			? routeGuidance.Locution
			: undefined);
	return [
		canonicalForm.task,
		canonicalForm.headword,
		canonicalForm.members,
		...(target.members.some(({ text }) => suspendedFragment.test(text))
			? [canonicalForm.suspended]
			: []),
		...(discontinuous.has(key) || target.route.family === "Locution"
			? [canonicalForm.slot]
			: []),
		...(guidance ? [guidance] : []),
		...(writesArticle(target) ? [routeGuidance.nounArticle] : []),
		...(drafts ? [draftPrompt] : []),
	].join("\n");
}

/**
 * The stored Lemmas that may name the unit: found under one of its
 * members' words, compared without case, on its own route; with
 * `outside`, under a member the headword holds (#1339), so a Lemma found
 * only under an auxiliary (wird), a reflexive or an article is none.
 */
export function hintsFor(
	target: Target,
	candidates: readonly LemmaCandidate[],
	outside: ReadonlySet<number> = new Set(),
): readonly LemmaCandidate[] {
	const words = new Set(
		target.members.flatMap((member) => {
			if (outside.has(member.position)) return [];
			const fixed = fixedSpelling(member);
			return [member.text, ...(fixed ? [fixed] : [])].map((text) =>
				foldCase(text, "de"),
			);
		}),
	);
	return candidates.filter(
		({ lemma, foundUnder }) =>
			lemma.family === target.route.family &&
			lemma.kind === target.route.kind &&
			foundUnder.some((text) =>
				text
					.split(/\s+/u)
					.some((word) => words.has(foldCase(word, "de"))),
			),
	);
}

/**
 * The Canonical Form request, without its configuration. With `drafts`,
 * Luna writes the Emoji Description too, from the unit marked as
 * `resolve.reading` marks it, in `emojiDescriptionInput`, and the headword
 * alone. The draft's input block and its field come first, so Luna writes
 * the description with the marked Sentence in front of it: written after
 * the headword, it took the headword's most common sense, «Bank» 🏦 for a
 * bench (#1165). No stored Reading reaches the request: the hints are
 * Lemmas, their Canonical Form and Core Features only, and only those
 * found under the members `judged` leaves in the headword (`hintsFor`).
 */
export function canonicalFormRequest(
	target: Target,
	judged: Judged,
	hints: readonly LemmaCandidate[],
	drafts = false,
): LunaDraft {
	const state = targetState(target);
	const offered = hintsFor(
		target,
		hints,
		new Set([...judged.outsideHeadword, ...(judged.auxiliaries ?? [])]),
	);
	const fixedMembers = Object.fromEntries(
		target.members.flatMap((member) => {
			const fixed = fixedSpelling(member, judged.readings);
			return fixed === undefined ? [] : [[`m${member.position}`, fixed]];
		}),
	);
	return {
		systemPrompt: systemPrompt(target, drafts),
		maxOutputTokens: canonicalOutputLimit,
		input: {
			// The draft's one input, in its own block and first: the rest is
			// the Canonical Form's, and the prompt tells Luna to ignore it there.
			...(drafts
				? {
						emojiDescriptionInput: {
							markedSentence: markedSentence(
								target.segments,
								target.members.map(({ segment }) => segment),
							),
						},
					}
				: {}),
			route: state.route,
			sentence: state.sentence,
			marked: state.marked,
			members: target.members.map((member) => ({
				member: `m${member.position}`,
				text: member.text,
				orthography: judged.orthographies[member.position],
			})),
			...(Object.keys(fixedMembers).length ? { fixedMembers } : {}),
			...(judged.features ? { judged: judged.features } : {}),
			...(judged.outsideHeadword.size
				? {
						outsideHeadword: [...judged.outsideHeadword].map(
							(position) => `m${position}`,
						),
					}
				: {}),
			...(judged.auxiliaries?.size
				? {
						auxiliaries: [...judged.auxiliaries].map(
							(position) => `m${position}`,
						),
					}
				: {}),
			...(offered.length
				? {
						lemmaCandidates: offered.map(({ lemma }) => ({
							canonicalForm: lemma.canonicalForm,
							coreFeatures: lemma.coreFeatures,
						})),
					}
				: {}),
		},
		outputSchema: {
			type: "object",
			properties: {
				...(drafts ? { emojiDescription: emojiDescriptionSchema } : {}),
				canonicalForm: { type: "string", minLength: 1 },
				members: {
					type: "array",
					items: { type: "string", minLength: 1 },
					minItems: target.members.length,
					maxItems: target.members.length,
				},
				...(writesArticle(target)
					? { article: { type: "string", enum: [...nounArticles] } }
					: {}),
			},
			required: [
				...(drafts ? ["emojiDescription"] : []),
				"canonicalForm",
				"members",
				...(writesArticle(target) ? ["article"] : []),
			],
			additionalProperties: false,
		},
	};
}

/** ASCII `...` and a bare … become … with a space on each side (#705). */
const normalizedSlots = (form: string) =>
	form
		.replace(/\s*(?:\.\.\.|…)\s*/gu, " … ")
		.replace(/\s+/gu, " ")
		.trim();

/**
 * Luna's spellings matched to the members. One per member is read by
 * position. Otherwise each member that keeps its letters finds its own
 * word, compared without case, in order, and the words left over go in
 * order to the members Luna writes; undefined when they do not fit.
 */
function alignedWritten(
	target: Target,
	written: readonly unknown[],
	keeps: (member: Target["members"][number]) => string | undefined,
): readonly unknown[] | undefined {
	if (written.length === target.members.length) return written;
	const aligned: unknown[] = target.members.map(() => undefined);
	const leftOver: unknown[] = [];
	const writing: number[] = [];
	let next = 0;
	for (const member of target.members) {
		const own = keeps(member);
		if (own === undefined) {
			writing.push(member.position);
			continue;
		}
		const found = written.findIndex(
			(word, index) =>
				index >= next &&
				typeof word === "string" &&
				foldCase(word.trim(), "de") === foldCase(own, "de"),
		);
		if (found < 0) continue;
		leftOver.push(...written.slice(next, found));
		aligned[member.position] = written[found];
		next = found + 1;
	}
	leftOver.push(...written.slice(next));
	if (writing.length === 0) return aligned;
	if (leftOver.length !== writing.length) return undefined;
	for (const [index, position] of writing.entries())
		aligned[position] = leftOver[index];
	return aligned;
}

/**
 * When a Standard member's attested letters differ from Luna's spelling (e.g.
 * an expressive or licensed variant like «Neeee» for «nee» or «Wehe» for «weh»,
 * or «Naja» split as «na ja») and the member only carries a sentence-initial
 * capital while Luna starts the word lowercase, drop only that initial capital.
 */
function initialLowercaseMatch(
	own: string,
	written: string,
): string | undefined {
	const [initial, ...rest] = Array.from(own);
	const writtenInitial = Array.from(written)[0];
	if (initial === undefined || writtenInitial === undefined) return undefined;
	const lowerInitial = initial.toLocaleLowerCase("de");
	if (initial === lowerInitial) return undefined;
	const tail = rest.join("");
	if (tail !== foldCase(tail, "de")) return undefined;
	if (
		writtenInitial !== writtenInitial.toLocaleLowerCase("de") ||
		writtenInitial === writtenInitial.toLocaleUpperCase("de")
	)
		return undefined;
	return `${lowerInitial}${tail}`;
}

/**
 * How a Standard member's kept letters are cased. The Canonical Form is in
 * the dictionary's casing, never the position's, so the same occurrence
 * of the word in it cases the member (Andere Länder, andere Sitten), and
 * Luna's spelling of the member only when the Canonical Form lacks it.
 * For a single-member unit whose attested form differs in letters from the
 * headword (e.g. an expressive or licensed variant, or a split spelling),
 * the headword's lowercase start still clears a sentence-initial capital
 * even when Luna kept the sentence-initial capital on `members[0]`.
 */
function keptCasing(
	form: string,
	singleMember: boolean,
): (own: string, written: string) => string {
	const formWords = form.split(/[\s…]+/u);
	/** How often each kept word, folded, came before. */
	const seen = new Map<string, number>();
	return (own, written) => {
		const folded = foldCase(own, "de");
		const occurrence = seen.get(folded) ?? 0;
		seen.set(folded, occurrence + 1);
		const inForm = formWords.filter(
			(candidate) => foldCase(candidate, "de") === folded,
		)[occurrence];
		if (inForm !== undefined) return inForm;
		if (foldCase(written, "de") === folded) return written;
		return initialLowercaseMatch(own, singleMember ? form : written) ?? own;
	};
}

/**
 * Luna's answer, when it is one Canonical Form and a spelling for each
 * member it writes: a Typo, a Shorthand the table leaves open, a
 * suspended fragment. A member the table spells keeps the table's
 * spelling; a Standard member keeps its letters, cased as the Canonical
 * Form writes the same word (a sentence-initial «Ach» of «ach» is ach),
 * else as Luna wrote it.
 */
export function checkWritten(
	target: Target,
	judged: Judged,
	output: unknown,
): Written | InvalidModelOutput {
	const unusable = (message: string) =>
		new InvalidModelOutput({ stage: "canonical", message });
	if (
		!isRecord(output) ||
		typeof output.canonicalForm !== "string" ||
		!Array.isArray(output.members)
	)
		return unusable("Luna answered without a Canonical Form and members");
	const form = normalizedSlots(output.canonicalForm);
	if (!form || /\n/u.test(output.canonicalForm))
		return unusable("Luna answered no single-line Canonical Form");
	const keeps = (member: Target["members"][number]) => {
		const fixed = fixedSpelling(member, judged.readings);
		if (fixed !== undefined) return fixed;
		return judged.orthographies[member.position] === "Standard" &&
			!suspendedFragment.test(member.text)
			? member.text
			: undefined;
	};
	const aligned = alignedWritten(target, output.members, keeps);
	if (!aligned)
		return unusable(
			`Luna spelled ${output.members.length} members, not ${target.members.length}`,
		);
	const members: string[] = [];
	const caseKept = keptCasing(form, target.members.length === 1);
	for (const member of target.members) {
		const written = aligned[member.position];
		const word = typeof written === "string" ? written.trim() : "";
		const fixed = fixedSpelling(member, judged.readings);
		if (fixed !== undefined) {
			members.push(fixed);
			continue;
		}
		const own = keeps(member);
		if (own !== undefined) {
			members.push(caseKept(own, word));
			continue;
		}
		const orthography = judged.orthographies[member.position];
		if (!word || (orthography !== "Shorthand" && /\s/u.test(word)))
			return unusable(`Luna spelled m${member.position} as no one word`);
		// A suspended fragment is completed from its compound (Ein- is Eingang).
		const fragment = suspendedFragment.exec(member.text)?.[1];
		if (
			orthography === "Standard" &&
			fragment !== undefined &&
			!foldCase(word, "de").startsWith(foldCase(fragment, "de"))
		)
			return unusable(
				`Luna changed the letters of the Standard member m${member.position}`,
			);
		members.push(word);
	}
	const { article: written, emojiDescription } = output;
	const article = nounArticles.find((known) => known === written);
	return {
		canonicalForm: form,
		members,
		...(writesArticle(target) && article !== undefined ? { article } : {}),
		// A draft is checked against the Lemma once there is one.
		...(typeof emojiDescription === "string"
			? { drafted: emojiDescription.trim() }
			: {}),
	};
}
