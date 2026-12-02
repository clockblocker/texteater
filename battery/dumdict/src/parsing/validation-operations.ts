import type { ValidationOperations } from "common-utils/validation";
import { validationOperations } from "dumling/validation";
import { dumdictLanguages } from "../generated/languages.js";
import {
	dumdictNamedValidationErrors,
	dumdictNamedValidationNames,
	dumdictNamedValidationPredicates,
} from "../validation-semantics.js";

export const dumdictValidationOperations: ValidationOperations = {
	...validationOperations,
	...Object.fromEntries(
		dumdictNamedValidationNames.map((name) => {
			const predicate = dumdictNamedValidationPredicates[name];
			return [
				name,
				(value: unknown) => ({
					value,
					issues: predicate(value)
						? []
						: [
								{
									code: "custom",
									path: [],
									message:
										dumdictNamedValidationErrors[name](),
								},
							],
				}),
			];
		}),
	),
	...Object.fromEntries(
		[
			...dumdictLanguages.map(
				(language) => `dumdict.pending-entry-id.${language}`,
			),
			"dumdict.retain-commit-request",
			"dumdict.retain-plan",
		].map((name) => [name, (value: unknown) => ({ value })]),
	),
};
