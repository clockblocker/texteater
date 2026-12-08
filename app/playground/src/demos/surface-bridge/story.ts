import { type FixtureText, textFromParagraphs } from "@/fixtures";
import { bridgeEntriesPart1 } from "./entries-part1";
import { bridgeEntriesPart2 } from "./entries-part2";
import { bridgeEntriesPart3 } from "./entries-part3";
import type { BridgeEntry } from "./model";

export const bridgeStory: FixtureText = textFromParagraphs(
	"surface-bridge-de",
	"de",
	"Am Bahnhof",
	[
		"Am frühen Morgen {ging|ging} Lena an den alten {Häusern|haeusern} vorbei zum Bahnhof. Auf dem Platz standen zwei hölzerne {Bänke|baenke} vor den großen Banken.",
		"Jeden Tag {geht|geht} sie denselben Weg. Neben dem Eingang saß {der|hund} {Hund|hund} ruhig im Schatten, und ein Mann hatte sich kurz {abgewandt|abgewandt}.",
		"„Wann {fängt|anfangen} das Konzert heute Abend {an|anfangen}?“, fragte eine Reisende. Hinter dem Gleis verlor sich der Pfad {im|im-wald} stillen {Wald|im-wald}.",
		"Später {ist|gegangen} Lena allein weiter {gegangen|gegangen}. Sie genoss ihre neue {Unabhängigkeit|unabhaengigkeit}.",
	],
);

export const bridgeEntries: readonly BridgeEntry[] = [
	...bridgeEntriesPart1,
	...bridgeEntriesPart2,
	...bridgeEntriesPart3,
];

export const defaultUnitId = "haeusern";

export function entryByUnit(
	unitId: string | null | undefined,
): BridgeEntry | null {
	if (!unitId) return null;
	return bridgeEntries.find((entry) => entry.unitId === unitId) ?? null;
}
