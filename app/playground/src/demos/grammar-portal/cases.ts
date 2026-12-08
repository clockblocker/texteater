import { type FixtureText, textFromParagraphs } from "@/fixtures";
import { grammarCasesPart1 } from "./cases-part1";
import { grammarCasesPart2 } from "./cases-part2";
import { grammarCasesPart3 } from "./cases-part3";
import type { GrammarCase } from "./model";

export const portalStory: FixtureText = textFromParagraphs(
	"grammar-portal-de",
	"de",
	"Am Bahnhof",
	[
		"Jeden Morgen ging Lena an den alten {Häusern|haeusern} vorbei. Auf dem Platz standen zwei hölzerne {Bänke|baenke} vor den großen Banken.",
		"Dort las sie eine {detaillierte|detaillierte} Karte der Stadt. Ein älterer Herr hilft {der|der-frau} {Frau|der-frau} mit dem schweren Koffer.",
		"Am Bahnsteig lachten {die|maedchen} {Mädchen|maedchen} über einen kleinen Hund. Leise {sprach|sprach} er über seine Jugend in Leipzig.",
		"Das {hatte|hatte-zu-tun} wohl etwas {damit|hatte-zu-tun} {zu|hatte-zu-tun} {tun|hatte-zu-tun}, dass der Zug ausfiel.",
	],
);

export const grammarCases: readonly GrammarCase[] = [
	...grammarCasesPart1,
	...grammarCasesPart2,
	...grammarCasesPart3,
];

export const defaultCaseUnitId = "haeusern";

export function caseByUnit(
	unitId: string | null | undefined,
): GrammarCase | null {
	if (!unitId) return null;
	return grammarCases.find((item) => item.unitId === unitId) ?? null;
}
