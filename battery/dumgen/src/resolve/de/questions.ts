/**
 * German grammar questionnaire bound to German's policy paragraphs and
 * Unresolved criterion; the generic DSL lives in `../questions.js`.
 */
import { Questionnaire as BaseQuestionnaire } from "../questions.js";
import { type PolicyName, policy, question } from "./prompts.js";

export {
	Answered,
	answerReader,
	type Choice,
	type ChoiceOf,
	optionsOf,
	type ReaderBody,
	Unresolved,
	unresolved,
} from "../questions.js";

export class Questionnaire extends BaseQuestionnaire<PolicyName> {
	constructor() {
		super({
			policy,
			unresolved: question.unresolved,
			defaultPolicies: ["unit"],
		});
	}
}
