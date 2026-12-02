/**
 * German binding for the language-neutral licence judge (`../licence-judge.js`).
 */
import type * as Dumrel from "dumrel/types";
import type * as Effect from "effect/Effect";
import type { AspectContext, AspectError } from "../context.js";
import {
	judgeLicencesWith,
	type LicenceJudgeConfig,
	type LicenceOffer,
	type LicenceVerdict,
	type OfferedForm,
} from "../licence-judge.js";
import {
	dimensionParts,
	licencePolicy,
	licenceQuestion,
	markerForms,
} from "./licence-prompts.js";

export type { LicenceOffer, OfferedForm };

const germanLicenceJudgeConfig: LicenceJudgeConfig = {
	markerForms,
	dimensionParts,
	licencePolicy,
	licenceQuestion,
};

export const judgeLicences = (
	context: AspectContext<"de">,
	offers: readonly LicenceOffer[],
): Effect.Effect<
	{
		readonly verdicts: readonly LicenceVerdict[];
		readonly refused: ReadonlyMap<Dumrel.DimensionId, AspectError>;
	},
	AspectError
> => judgeLicencesWith(germanLicenceJudgeConfig, context, offers);
