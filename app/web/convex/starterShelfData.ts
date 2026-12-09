import { SHELF_SUBMISSION_KEY_PREFIX } from "../shared/shelf-prefix";
import type { SupportedTargetLanguage } from "../shared/supported-target-language";

/**
 * Curated worldwide public-domain starter Shelf corpus (#1378).
 *
 * Every author died before 1955 (worldwide public domain: life + 70 years):
 * Franz Kafka (1883–1924), Jacob & Wilhelm Grimm (1785–1863 / 1786–1859),
 * Multatuli (1820–1887), and Frederik van Eeden (1860–1932).
 *
 * Paragraphs are pre-split into Intake's canonical Sentences so the Convex V8
 * isolate seeds without Dumgen/Effect/parser weight; `tests/starter-shelf.test.ts`
 * verifies exact parity with `extractTextFile` + `splitScroll`.
 */

/** Namespace shared with `convex/library.ts` for all curated Shelf entries. */
export { SHELF_SUBMISSION_KEY_PREFIX };
export const STARTER_SHELF_KEY_PREFIX =
	`${SHELF_SUBMISSION_KEY_PREFIX}v1:` as const;

export type StarterShelfScroll = {
	readonly heading?: string;
	readonly paragraphs: readonly (readonly string[])[];
};

export type StarterShelfItem = {
	readonly submissionKey: `${typeof STARTER_SHELF_KEY_PREFIX}${string}`;
	readonly language: SupportedTargetLanguage;
	readonly title: string;
	readonly author: string;
	readonly scrolls: readonly [StarterShelfScroll, ...StarterShelfScroll[]];
};

const KAFKA_PARAGRAPHS: readonly (readonly string[])[] = [
	[
		"Vor dem Gesetz steht ein Türhüter.",
		"Zu diesem Türhüter kommt ein Mann vom Lande und bittet um Eintritt in das Gesetz.",
		"Aber der Türhüter sagt, dass er ihm jetzt den Eintritt nicht gewähren könne.",
		"Der Mann überlegt und fragt dann, ob er also später werde eintreten dürfen.",
		"„Es ist möglich“, sagt der Türhüter, „jetzt aber nicht.“",
		"Da das Tor zum Gesetz offen steht wie immer und der Türhüter beiseite tritt, bückt sich der Mann, um durch das Tor in das Innere zu sehen.",
		"Als der Türhüter das merkt, lacht er und sagt: „Wenn es dich so lockt, versuche es doch trotz meines Verbotes hineinzugehen.",
		"Merke aber: Ich bin mächtig.",
		"Und ich bin nur der unterste Türhüter.",
		"Von Saal zu Saal stehen aber Türhüter, einer mächtiger als der andere.",
		"Schon den Anblick des Dritten kann nicht einmal ich mehr ertragen.“",
		"Solche Schwierigkeiten hat der Mann vom Lande nicht erwartet; das Gesetz soll doch jedem und immer zugänglich sein, denkt er, aber als er jetzt den Türhüter in seinem Pelzmantel genauer ansieht, seine große Spitznase, den langen, dünnen, schwarzen tartarischen Bart, entschließt er sich doch lieber zu warten, bis er die Erlaubnis zum Eintritt bekommt.",
		"Der Türhüter gibt ihm einen Schemel und lässt ihn seitwärts von der Tür sich niedersetzen.",
	],
	[
		"Dort sitzt er Tage und Jahre.",
		"Er macht viele Versuche, eingelassen zu werden, und ermüdet den Türhüter durch seine Bitten.",
		"Der Türhüter stellt öfters kleine Verhöre mit ihm an, fragt ihn über seine Heimat aus und nach vielem andern, es sind aber teilnahmslose Fragen, wie sie große Herren stellen, und zum Schlusse sagt er ihm immer wieder, dass er ihn noch nicht einlassen könne.",
		"Der Mann, der sich für seine Reise mit vielem ausgerüstet hat, verwendet alles, und sei es noch so wertvoll, um den Türhüter zu bestechen.",
		"Dieser nimmt zwar alles an, aber sagt dabei: „Ich nehme es nur an, damit du nicht glaubst, etwas versäumt zu haben.“",
		"Während der vielen Jahre beobachtet der Mann den Türhüter fast ununterbrochen.",
		"Er vergisst die andern Türhüter und dieser erste scheint ihm das einzige Hindernis für den Eintritt in das Gesetz.",
		"Er verflucht den unglücklichen Zufall, in den ersten Jahren rücksichtslos und laut, später, als er alt wird, brummt er nur noch vor sich hin.",
		"Er wird kindisch, und da er in dem jahrelangen Studium des Türhüters auch die Flöhe in seinem Pelzkragen erkannt hat, bittet er auch die Flöhe, ihm zu helfen und den Türhüter umzustimmen.",
	],
	[
		"Schließlich wird sein Augenlicht schwach, und er weiß nicht, ob es um ihn wirklich dunkler wird oder ob ihn nur seine Augen täuschen.",
		"Wohl aber erkennt er jetzt im Dunkel einen Glanz, der unverlöschlich aus der Türe des Gesetzes bricht.",
		"Nun lebt er nicht mehr lange.",
		"Vor seinem Tode sammeln sich in seinem Kopfe alle Erfahrungen der ganzen Zeit zu einer Frage, die er bisher an den Türhüter noch nicht gestellt hat.",
		"Er winkt ihm zu, da er seinen erstarrenden Körper nicht mehr aufrichten kann.",
		"Der Türhüter muss sich tief zu ihm hinunterneigen, denn der Größenunterschied hat sich sehr zuungunsten des Mannes verändert.",
		"„Was willst du denn jetzt noch wissen?“, fragt der Türhüter, „du bist unersättlich.“",
		"„Alle streben doch nach dem Gesetz“, sagt der Mann, „wieso kommt es, dass in den vielen Jahren niemand außer mir Einlass verlangt hat?“",
		"Der Türhüter erkennt, dass der Mann schon an seinem Ende ist, und um sein vergehendes Gehör noch zu erreichen, brüllt er ihn an: „Hier konnte niemand sonst Einlass erhalten, denn dieser Eingang war nur für dich bestimmt.",
		"Ich gehe jetzt und schließe ihn.“",
	],
];

const GRIMM_PARAGRAPHS: readonly (readonly string[])[] = [
	[
		"Es hatte ein Mann einen Esel, der schon lange Jahre die Säcke unverdrossen zur Mühle getragen hatte, dessen Kräfte aber nun zu Ende gingen, sodass er zur Arbeit immer untauglicher ward.",
		"Da dachte der Herr daran, ihn aus dem Futter zu schaffen, aber der Esel merkte, dass kein guter Wind wehte, lief fort und machte sich auf den Weg nach Bremen: dort, meinte er, könnte er ja Stadtmusikant werden.",
		"Als er ein Weilchen fortgegangen war, fand er einen Jagdhund auf dem Wege liegen, der jappte wie einer, der sich müde gelaufen hat.",
		"„Nun, was jappst du so, Packan?“, fragte der Esel.",
		"„Ach“, sagte der Hund, „weil ich alt bin und jeden Tag schwächer werde, auch auf der Jagd nicht mehr fort kann, hat mich mein Herr wollen totschlagen, da hab ich Reißaus genommen; aber womit soll ich nun mein Brot verdienen?“",
		"„Weißt du was“, sprach der Esel, „ich gehe nach Bremen und werde dort Stadtmusikant, geh mit und lass dich auch bei der Musik annehmen.",
		"Ich spiele die Laute, und du schlägst die Pauken.“",
		"Der Hund war’s zufrieden, und sie gingen weiter.",
	],
	[
		"Es dauerte nicht lange, so saß da eine Katze an dem Weg und machte ein Gesicht wie drei Tage Regenwetter.",
		"„Nun, was ist dir in die Quere gekommen, alter Bartputzer?“, sprach der Esel.",
		"„Wer kann da lustig sein, wenn’s einem an den Kragen geht“, antwortete die Katze, „weil ich nun zu Jahren komme, meine Zähne stumpf werden, und ich lieber hinter dem Ofen sitze und spinne, als nach Mäusen herumjage, hat mich meine Frau ersäufen wollen; ich habe mich zwar noch fortgemacht, aber nun ist guter Rat teuer: wo soll ich hin?“",
		"„Geh mit uns nach Bremen, du verstehst dich doch auf die Nachtmusik, da kannst du ein Stadtmusikant werden.“",
		"Die Katze hielt das für gut und ging mit.",
	],
	[
		"Darauf kamen die drei Landesflüchtigen an einem Hof vorbei, da saß auf dem Tor der Haushahn und schrie aus Leibeskräften.",
		"„Du schreist einem durch Mark und Bein“, sprach der Esel, „was hast du vor?“",
		"„Da hab ich gut Wetter prophezeit“, sprach der Hahn, „weil unserer lieben Frauen Tag ist, wo sie dem Christkindlein die Hemdchen gewaschen hat und sie trocknen will; aber weil morgen zum Sonntag Gäste kommen, so hat die Hausfrau doch kein Erbarmen und hat der Köchin gesagt, sie wollte mich morgen in der Suppe essen, und da soll ich mir heut Abend den Kopf abschneiden lassen.",
		"Nun schrei ich aus vollem Hals, so lang ich noch kann.“",
		"„Ei was, du Rotkopf“, sagte der Esel, „zieh lieber mit uns fort, wir gehen nach Bremen, etwas Besseres als den Tod findest du überall; du hast eine gute Stimme, und wenn wir zusammen musizieren, so muss es eine Art haben.“",
		"Der Hahn ließ sich den Vorschlag gefallen, und sie gingen alle viere zusammen fort.",
	],
];

const MULTATULI_PARAGRAPHS: readonly (readonly string[])[] = [
	[
		"Saïdjahs vader had een buffel, waarmee hij zijn veld bewerkte.",
		"Toen deze buffel hem was afgenomen door het districtshoofd van Parang-Koedjang, was hij zeer bedroefd, en sprak geen woord, vele dagen lang.",
		"Want de tijd van ploegen was nabij, en het was te vrezen, als men de sawah niet tijdig bewerkte, dat ook de tijd van zaaien zou voorbijgaan, en eindelijk dat er geen padie zou te snijden zijn, om die te bergen in de lombong van het huis.",
	],
	[
		"Ik moet hierbij voor lezers, die wel Java doch niet Bantam kennen, de opmerking maken dat in deze residentie persoonlijk grondeigendom bestaat, wat elders niet het geval is.",
	],
	[
		"Saïdjahs vader nu was zeer bekommerd.",
		"Hij vreesde dat zijn vrouw behoefte zou hebben aan rijst, en ook Saïdjah die nog een kind was, en de broertjes en zusjes van Saïdjah.",
		"Ook zou het districtshoofd hem aanklagen bij de assistent-resident, als hij achterlijk was in de betaling van zijn landrenten.",
		"Want daarop staat straf bij de wet.",
	],
	[
		"Toen nam Saïdjahs vader een kris die poesaka was van zijn vader.",
		"De kris was niet zeer schoon, maar er waren zilveren banden om de schede, en ook op de punt der schede was een plaatje zilver.",
		"Hij verkocht deze kris aan een Chinees die op de hoofdplaats woonde, en kwam thuis met vierentwintig gulden, voor welk geld hij een andere buffel kocht.",
	],
	[
		"Saïdjah, die toen omstreeks zeven jaar oud was, had met de nieuwe buffel spoedig vriendschap gesloten.",
		"Ik zeg niet zonder doel: vriendschap, want het is inderdaad treffend te zien hoe de Javaanse kerbo zich hecht aan de kleine jongen die hem bewaakt en verzorgt.",
		"Het sterke dier buigt gewillig de zware kop rechts of links of omlaag naar de vingerdruk van het kind, dat hij kent, dat hij verstaat, waarmee hij is opgegroeid.",
	],
	[
		"Zulke vriendschap dan had ook de kleine Saïdjah spoedig weten in te boezemen aan de nieuwe gast, en Saïdjahs aanmoedigende kinderstem scheen meer kracht nog te geven aan de krachtvolle schoften van het sterke dier, als het de zware kleigrond opscheurde en zijn weg tekende in diepe scherpe voren.",
		"De buffel keerde gewillig om als hij aan het eind was van de akker, en verloor geen duimbreed gronds bij het terugploegen van de nieuwe voor, die altijd naast de oude lag als ware de sawah een tuingrond geweest, geharkt door een reus.",
	],
	[
		"Daarnaast lagen de sawahs van Adinda’s vader, de vader van het kind dat met Saïdjah huwen zou.",
		"En als Adinda’s broertjes aankwamen aan de tussenliggende grens, juist als ook Saïdjah daar was met zijn ploeg, dan riepen zij elkander vrolijk toe, en roemden om strijd de kracht en de gehoorzaamheid hunner buffels.",
		"Maar ik geloof dat die van Saïdjah de beste was, misschien wel omdat deze hem beter dan de anderen wist toe te spreken.",
		"Want buffels zijn zeer gevoelig voor goede toespraak.",
	],
	[
		"Saïdjah was negen jaar oud geworden, en Adinda reeds zes jaren, voor deze buffel aan Saïdjahs vader werd afgenomen door het districtshoofd van Parang-Koedjang.",
		"Saïdjahs vader, die zeer arm was, verkocht nu aan een Chinees twee zilveren klamboehaken, poesaka van de ouders zijner vrouw, voor achttien gulden.",
		"En voor dat geld kocht hij een nieuwe buffel.",
	],
	[
		"Maar Saïdjah was bedroefd.",
		"Want hij wist van Adinda’s broertjes, dat de vorige buffel was heengedreven naar de hoofdplaats, en hij had zijn vader gevraagd of deze dat dier niet gezien had toen hij daar was om de klamboehaken te verkopen.",
		"Op welke vraag Saïdjahs vader niet had willen antwoorden.",
		"Daarom vreesde hij dat zijn buffel geslacht was, zoals de andere buffels die het districtshoofd afnam aan de bevolking.",
		"En Saïdjah schreide veel als hij dacht aan de arme buffel waarmee hij twee jaren zo innig had omgegaan.",
		"En hij kon niet eten, lange tijd, want zijn keel was te nauw als hij slikte.",
		"Men bedenke dat Saïdjah een kind was.",
	],
];

const JOHANNES_H1_PARAGRAPHS: readonly (readonly string[])[] = [
	[
		"Ik zal u iets van de kleine Johannes vertellen.",
		"Het heeft veel van een sprookje, mijn verhaal, maar het is toch alles werkelijk zo gebeurd.",
		"Zodra gij het niet meer gelooft, moet ge niet verder lezen, want dan schrijf ik niet voor u. Ook moogt ge er de kleine Johannes nooit over spreken, als ge hem soms ontmoet, want dat zou hem verdriet doen en het zou mij spijten, u dit alles verteld te hebben.",
	],
	[
		"Johannes woonde in een oud huis met een grote tuin.",
		"Het was er moeilijk de weg te vinden, want in het huis waren veel donkere portaaltjes, trappen, kamertjes en ruime rommelzolders, en in de tuin waren overal schuttingen en broeikasten.",
		"Het was een hele wereld voor Johannes.",
		"Hij kon er verre tochten in maken en hij gaf namen aan alles wat hij ontdekte.",
		"Voor het huis had hij namen uit het dierenrijk: de rupsenzolder, omdat hij er rupsen grootbracht; het kippenkamertje, omdat hij daar eens een kip gevonden had.",
		"Die was er niet vanzelf gekomen, maar daar door Johannes’ moeder te broeien gezet.",
	],
	[
		"In de tuin koos hij namen uit het plantenrijk, en lette daarbij vooral op de voortbrengselen, die voor hem van belang waren.",
		"Zo onderscheidde hij een frambozenberg, een dirkjesbos en een aardbeiendal.",
		"Heel achter was een plekje, dat hij het paradijs noemde en daar was het natuurlijk erg heerlijk.",
		"Daar was een groot water, een vijver, waar witte waterleliën dreven en het riet lange fluisterende gesprekken hield met de wind.",
		"Aan de overzijde lagen de duinen.",
		"Het paradijs zelf was een klein grasveldje aan deze oever, omringd door kreupelhout, waartussen het nachtegaalskruid hoog opschoot.",
	],
	[
		"Daar lag Johannes dikwijls in het dichte gras en tuurde tussen de schuifelende rietbladen door, naar de duintoppen over het water.",
		"Op warme zomeravonden was hij daar altijd en lag uren te staren, zonder zich ooit te vervelen.",
		"Hij dacht aan de diepte van het stille, heldere water voor zich, hoe gezellig het daar moest zijn, tussen die waterplanten, in dat vreemde schemerlicht, en dan weer aan de verre, prachtig gekleurde wolken die boven de duinen zweefden, wat daar wel achter zou zijn en of het heerlijk zou zijn daarheen te kunnen vliegen.",
		"Als de zon juist was ondergegaan, stapelden de wolken zich daar zo opeen, dat ze de ingang van een grot schenen te vormen en in de diepte van die grot schitterde het dan van zachtrood licht.",
		"Maar hoe dikwijls hij dat wenste, telkens viel de grot in vale, donkere wolkjes uiteen, zonder dat hij er dichter bij kon komen.",
		"Dan werd het koud en vochtig aan de vijver en hij moest weer zijn donker slaapkamertje in het oude huis gaan opzoeken.",
	],
	[
		"Hij woonde daar niet geheel alleen; hij had een vader, die hem goed verzorgde, een hond die Presto en een kat die Simon heette.",
		"Natuurlijk hield hij van zijn vader het meest, maar Presto en Simon achtte hij volstrekt niet zoveel beneden hem, als een groot mens dat zou doen.",
	],
];

const JOHANNES_H2_PARAGRAPHS: readonly (readonly string[])[] = [
	[
		"Het was warm aan de vijver en doodstil.",
		"De zon, rood en afgemat van haar dagelijks werk, scheen een ogenblik op de verre duinrand uit te rusten, voor ze onderdook.",
		"Bijna volkomen spiegelde het gladde water haar gloeiend aangezicht weer.",
		"De over de vijver hangende bladen van de beuk maakten van de stilte gebruik, om zich eens aandachtig in de spiegel te bekijken.",
		"De eenzame reiger, die tussen de brede bladen van de waterlelie op één poot stond, vergat dat hij uitgegaan was om kikkers te vangen en tuurde in gedachten verzonken langs zijn neus.",
	],
	[
		"Daar kwam Johannes op het grasveldje, om de wolkengrot te zien.",
		"Plomp! plomp! sprongen de kikvorsen van de kant.",
		"De spiegel trok rimpels, het zonnebeeld brak in brede strepen en de beukenbladen ritselden verstoord, want zij waren nog niet klaar met hun beschouwing.",
	],
	[
		"Vastgebonden aan de naakte wortels van de beuk lag een oude kleine boot.",
		"Het was Johannes streng verboden daarin te gaan.",
		"O, wat was deze avond de verzoeking sterk!",
		"Reeds vormden zich de wolken tot een ontzaglijke poort, waarachter de zon ter ruste zou gaan.",
		"Schitterende reien wolkjes schaarden zich ter zijde als een goudgeharnaste lijfwacht.",
		"Het watervlak gloeide mede, en rode vonken vlogen als pijlen door het oeverriet.",
	],
	[
		"Langzaam maakte Johannes het touw der boot van die beukenwortels los.",
		"Daar te drijven, midden in die pracht!",
		"Presto was reeds in de boot gesprongen en eer zijn meester het zelf wilde, schoven de riethalmen vaneen en dreven zij beiden weg in de richting van de avondzon.",
	],
];

export const STARTER_SHELF_ITEMS: readonly StarterShelfItem[] = [
	{
		submissionKey: `${STARTER_SHELF_KEY_PREFIX}de-kafka-vor-dem-gesetz`,
		language: "de",
		title: "Vor dem Gesetz",
		author: "Franz Kafka",
		scrolls: [{ paragraphs: KAFKA_PARAGRAPHS }],
	},
	{
		submissionKey: `${STARTER_SHELF_KEY_PREFIX}de-grimm-bremer-stadtmusikanten`,
		language: "de",
		title: "Die Bremer Stadtmusikanten (Auswahl)",
		author: "Brüder Grimm",
		scrolls: [{ paragraphs: GRIMM_PARAGRAPHS }],
	},
	{
		submissionKey: `${STARTER_SHELF_KEY_PREFIX}nl-multatuli-saidjah-en-adinda`,
		language: "nl",
		title: "Saïdjah en Adinda (Fragment)",
		author: "Multatuli",
		scrolls: [{ paragraphs: MULTATULI_PARAGRAPHS }],
	},
	{
		submissionKey: `${STARTER_SHELF_KEY_PREFIX}nl-van-eeden-de-kleine-johannes`,
		language: "nl",
		title: "De kleine Johannes (Fragment)",
		author: "Frederik van Eeden",
		scrolls: [
			{ heading: "Hoofdstuk 1", paragraphs: JOHANNES_H1_PARAGRAPHS },
			{ heading: "Hoofdstuk 2", paragraphs: JOHANNES_H2_PARAGRAPHS },
		],
	},
];
