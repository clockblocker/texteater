import type { AuthoredGuide } from "../types.js";
import { germanIdiomsAndReflexiveGuides } from "./idioms-and-reflexive.js";
import { germanImpersonalGuides } from "./impersonal.js";
import { germanMoodGuides } from "./mood.js";
import { germanOrthographyGuides } from "./orthography.js";
import { germanPassiveGuides } from "./passive.js";
import { germanPeriphrasticGuides } from "./periphrastic.js";
import { germanPrepositionsAndParticlesGuides } from "./prepositions-and-particles.js";

/** Complete seed catalog of 18 German Authored Guides (ADR 0058, #1416). */
export const germanGuides: readonly AuthoredGuide<"de">[] = [
	...germanImpersonalGuides,
	...germanIdiomsAndReflexiveGuides,
	...germanPassiveGuides,
	...germanMoodGuides,
	...germanPeriphrasticGuides,
	...germanPrepositionsAndParticlesGuides,
	...germanOrthographyGuides,
];
