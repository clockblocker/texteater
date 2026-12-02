/**
 * Language-neutral questionnaire DSL for grammar stages: a questionnaire
 * collects one request's Choices and the policy paragraphs they cite, and
 * a reading of its answers stops the click at the first deciding question
 * jev left Unresolved (ADR 0023: nothing is asked again). A speculative
 * question, asked in the same request in case it applies, is read only
 * where it does.
 */
import type { EntryType, Questions } from "@typesafe-ai/sdk";
import * as Data from "effect/Data";
import * as Result from "effect/Result";
import { type Answers, choice, choiceOf } from "../segment/ask.js";

declare const options: unique symbol;

/**
 * A Choice the questionnaire asked: its id, typed by the options jev may
 * answer, Unresolved aside.
 */
export type Choice<Option extends string = string> = {
	readonly id: string;
	readonly [options]?: Option;
};

/** The handle of a Choice that offers a table's options. */
export type ChoiceOf<Table> = Choice<keyof Table & string>;

/** The options `keys` names, labelled from `labels`, in `keys`' order. */
export function optionsOf<Option extends string>(
	keys: readonly Option[],
	labels: Readonly<Record<Option, string>>,
): Partial<Record<Option, string>> {
	const chosen: Partial<Record<Option, string>> = {};
	for (const key of keys) chosen[key] = labels[key];
	return chosen;
}

const idOf = (asked: Choice | string) =>
	typeof asked === "string" ? asked : asked.id;

/**
 * Why a click came back Unresolved: a value, carried back to where the
 * click's outcome is decided.
 */
export class Unresolved extends Data.TaggedClass("Unresolved")<{
	readonly reason: string;
}> {}

/** A reading that stops the click as Unresolved, for `reason`. */
export const unresolved = (reason: string): Result.Result<never, Unresolved> =>
	Result.fail(new Unresolved({ reason }));

/** What an `answerReader` body yields and returns. */
export type ReaderBody<Value> = Generator<
	Result.Result<unknown, Unresolved>,
	Value,
	never
>;

/**
 * A reader of answers written as a generator, as `Effect.fn` writes an
 * Effect: `yield*` of a pick reads its answer, and an Unresolved one
 * stops the reading there.
 */
export const answerReader =
	<Args extends readonly unknown[], Value>(
		body: (...args: Args) => ReaderBody<Value>,
	) =>
	(...args: Args): Result.Result<Value, Unresolved> =>
		Result.gen(() => body(...args));

export class Questionnaire<PolicyName extends string = string> {
	readonly questions: Questions = {};
	readonly #policies = new Set<PolicyName>();
	readonly #policyTable: Readonly<Record<PolicyName, EntryType>>;
	readonly #unresolvedText: string;
	readonly #defaultPolicies: readonly PolicyName[];

	constructor(config: {
		readonly policy: Readonly<Record<PolicyName, EntryType>>;
		readonly unresolved: string;
		readonly defaultPolicies?: readonly NoInfer<PolicyName>[];
	}) {
		this.#policyTable = config.policy;
		this.#unresolvedText = config.unresolved;
		this.#defaultPolicies = config.defaultPolicies ?? [];
	}

	/**
	 * Adds a Choice with its options and Unresolved, citing `policies`, and
	 * returns its handle, which reads the answer as one of those options.
	 */
	choice<const Criteria extends Readonly<Record<string, string | null>>>(
		id: string,
		instructions: string,
		criteria: Criteria,
		policies: readonly PolicyName[] = [],
	): Choice<keyof Criteria & string> {
		this.questions[id] = choice(instructions, {
			...criteria,
			Unresolved: this.#unresolvedText,
		});
		for (const name of policies) this.#policies.add(name);
		return { id };
	}

	cite(...policies: readonly PolicyName[]): void {
		for (const name of policies) this.#policies.add(name);
	}

	get empty(): boolean {
		return Object.keys(this.questions).length === 0;
	}

	/** The policy block: any default policy paragraphs and every paragraph a question cites. */
	policyBlock(): Record<string, EntryType> {
		const names = new Set<PolicyName>([
			...this.#defaultPolicies,
			...this.#policies,
		]);
		return Object.fromEntries(
			[...names].map((name) => [name, this.#policyTable[name]]),
		);
	}
}

/** One request's answers, read question by question. */
export class Answered {
	readonly answers: Answers;
	constructor(answers: Answers) {
		this.answers = answers;
	}

	/** A deciding answer: Unresolved stops the click. */
	pick<Option extends string>(
		asked: Choice<Option>,
	): Result.Result<Option, Unresolved>;
	pick(id: string): Result.Result<string, Unresolved>;
	pick(asked: Choice | string): Result.Result<string, Unresolved> {
		const id = idOf(asked);
		const { choice: answer } = choiceOf(this.answers, id);
		return answer === "Unresolved"
			? unresolved(`Unresolved ${id}`)
			: Result.succeed(answer);
	}

	/**
	 * A deciding answer's other options jev gave some weight, most likely
	 * first, its own and Unresolved left out: code holding hard evidence
	 * against the answer reads on to the likeliest option the evidence
	 * allows, instead of asking again (ADR 0023).
	 */
	alternatives<Option extends string>(
		asked: Choice<Option>,
		floor?: number,
	): readonly Option[];
	alternatives(id: string, floor?: number): readonly string[];
	alternatives(asked: Choice | string, floor = 0.05): readonly string[] {
		const { choice: answer, probabilities } = choiceOf(
			this.answers,
			idOf(asked),
		);
		return Object.entries(probabilities)
			.filter(
				([option, probability]) =>
					option !== answer &&
					option !== "Unresolved" &&
					probability >= floor,
			)
			.sort(([, left], [, right]) => right - left)
			.map(([option]) => option);
	}

	/** The weight jev gave each option of a Choice, Unresolved included. */
	weights(asked: Choice | string): Readonly<Record<string, number>> {
		return choiceOf(this.answers, idOf(asked)).probabilities;
	}

	/** A speculative answer, undefined when it was not asked or came back Unresolved. */
	peek<Option extends string>(asked: Choice<Option>): Option | undefined;
	peek(id: string): string | undefined;
	peek(asked: Choice | string): string | undefined {
		const id = idOf(asked);
		if (!(id in this.answers)) return undefined;
		const { choice: answer } = choiceOf(this.answers, id);
		return answer === "Unresolved" ? undefined : answer;
	}
}
